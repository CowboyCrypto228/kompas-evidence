/* Kompas Evidence: local, explicit current-record exports and privacy inventory.
 * Aggregate counts do not contain record fields but are not guaranteed anonymous. */
(function(root,factory){
  "use strict";
  const api=factory(typeof module==="object"&&module.exports?require("./journal-core.js"):root.KompasJournal);
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.KompasPrivacy=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(journal){
  "use strict";
  const TYPES=Object.freeze(["people","links","entries","documents","evidence","tasks","hypotheses"]);
  const FIELDS=Object.freeze({
    people:Object.freeze(["id","name","birthDate","birthPlace","deathDate","notes"]),
    links:Object.freeze(["id","childId","parentId","role","kind","status","statusReason","notes"]),
    entries:Object.freeze(["id","personId","linkId","sourceName","url","archive","fund","inventory","case","folio","frames","coverage","unchecked","checkedDate","outcome","quotation","notes","argumentsFor","argumentsAgainst","nextTask","query"]),
    documents:Object.freeze(["id","title","recordType","sourceName","url","archive","fund","inventory","case","folio","originalStatus","checkedDate","transcription","translation","notes"]),
    evidence:Object.freeze(["id","documentId","personId","linkId","fragment","quotation","argumentsFor","argumentsAgainst","frames","coverage","unchecked","notes"]),
    tasks:Object.freeze(["id","title","personId","linkId","hypothesisId","status","priority","modernPlace","historicalPlace","jurisdiction","parish","period","sourceName","coverage","unchecked","blockedReason","notes"]),
    hypotheses:Object.freeze(["id","title","personId","linkId","status","claim","argumentsFor","argumentsAgainst","nextStep","notes"])
  });
  const LIMITS=Object.freeze({csvChars:16_000_000});
  const fail=(code,message)=>{const error=new Error(message);error.code=code;throw error;};
  const CAVEAT="Aggregate counts omit record fields but may still reveal information or identify a small or distinctive dataset. They are not guaranteed anonymous.";
  function checked(state){
    if(typeof journal?.normalize!=="function")fail("privacy_engine_missing","Journal validation is unavailable.");
    return journal.normalize(state);
  }
  function counts(s){
    const out={};
    for(const t of TYPES)out[t]=s[t].length;
    out.checkpoints=s.revisions.length;
    out.importWarnings=s.importWarnings.length;
    return out;
  }
  function grouped(records,key,allowed){
    const out=Object.fromEntries(allowed.map(v=>[v,0]));
    for(const r of records)if(Object.prototype.hasOwnProperty.call(out,r[key]))out[r[key]]++;
    return out;
  }
  function summary(state){
    const s=checked(state);
    // Fixed output keys and enums only. No user-supplied fields or strings.
    return {
      format:"kompas-aggregate",version:1,counts:counts(s),
      linkStatuses:grouped(s.links,"status",journal.STATUSES),
      relationshipKinds:grouped(s.links,"kind",journal.KINDS),
      entryOutcomes:grouped(s.entries,"outcome",journal.OUTCOMES),
      documentStatuses:grouped(s.documents,"originalStatus",journal.ORIGINAL_STATUSES),
      taskStatuses:grouped(s.tasks,"status",journal.TASK_STATUSES),
      taskPriorities:grouped(s.tasks,"priority",journal.TASK_PRIORITIES),
      hypothesisStatuses:grouped(s.hypotheses,"status",journal.HYPOTHESIS_STATUSES),
      caveat:CAVEAT
    };
  }
  function inventory(state){
    const s=checked(state),c=counts(s),warningCodes=["aggregate_not_anonymous","full_json_private","csv_private"];
    if(c.checkpoints)warningCodes.push("checkpoints_retain_deleted_data");
    let archivedPeople=0,archivedRecords=0;
    for(const r of s.revisions){
      archivedPeople+=r.snapshot.people.length;
      for(const t of TYPES)archivedRecords+=r.snapshot[t].length;
    }
    return {
      counts:c,checkpoints:c.checkpoints,archivedPeople,archivedRecords,
      fullJsonIncludesCheckpoints:true,countsOnlyNoPersonalFields:true,
      warningCodes
    };
  }
  // Quote every cell; formulas remain dangerous inside quoted CSV. Prefix an
  // apostrophe before the entire field when a formula trigger follows leading
  // whitespace, control or format characters. Also guard leading TAB/CR/LF.
  function cell(value){
    const raw=String(value);
    const risky=/^[\s\p{Cc}\p{Cf}]*[=+\-@]/u.test(raw)||/^[\t\r\n]/.test(raw);
    const safe=(risky?"'":"")+raw;
    return '"'+safe.replace(/"/g,'""')+'"';
  }
  function csv(state,type){
    if(typeof type!=="string"||!TYPES.includes(type))fail("invalid_export_type","Choose a supported current-record CSV category.");
    const s=checked(state),fields=FIELDS[type],chunks=[];
    let total=0;
    function append(line){
      total+=line.length+2;
      if(total>LIMITS.csvChars)fail("export_too_large","CSV export exceeds the size limit; use the private JSON backup instead.");
      chunks.push(line);
    }
    append(fields.map(cell).join(","));
    for(const r of s[type])append(fields.map(key=>cell(r[key]??"")).join(","));
    return chunks.join("\r\n")+"\r\n";
  }
  return Object.freeze({summary,inventory,csv,TYPES,FIELDS,LIMITS});
});
