/* Kompas Evidence: deliberately conservative, offline GEDCOM relationship audit.
 * This does not prove parentage, authenticity, or historical facts. */
(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KompasCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SIGNALS = Object.freeze([
    "family_scoped_event_citation",
    "family_citation_only",
    "unscoped_event_citation",
    "no_resolved_citation"
  ]);
  const EVENT_TAGS = new Set(["BIRT", "CHR", "ADOP"]);
  const RECORD_TAGS = new Set(["INDI", "FAM", "SOUR"]);
  const POINTER = /^@[^@\s]+@$/u;
  const LINE = /^(\d+)[ \t]+(?:(@[^@\s]+@)[ \t]+)?([A-Za-z0-9_]+)(?:[ \t](.*))?$/u;
  const MAX_CHARS = 16_000_000;
  const MAX_LINES = 400_000;
  const MAX_NODES = 400_000;
  const MAX_DEPTH = 256;
  const MAX_EDGES = 120_000;
  const MAX_WORK = 2_000_000;
  const MAX_DETAIL_CHARS = 16_000_000;
  const VOID = "@VOID@";

  const messages = Object.freeze({
    stable_ids_required: "Confirm that both files refer to the same records with stable IDs.",
    invalid_input: "Expected a GEDCOM text file.",
    input_too_large: "This file is too large for this local audit.",
    invalid_encoding: "The file contains invalid or unsupported text encoding.",
    invalid_syntax: "Invalid GEDCOM syntax.",
    invalid_nesting: "Invalid GEDCOM hierarchy.",
    duplicate_record_id: "Duplicate record ID.",
    invalid_envelope: "Expected exactly one opening HEAD record and one closing TRLR record.",
    missing_record_id: "A relationship or source record is missing its ID.",
    unsupported_encoding: "Only UTF-8 or ASCII GEDCOM input is supported.",
    unsupported_version: "This declared GEDCOM version is not supported.",
    conflicting_record_type: "The same ID points to different record types between files.",
    conflicting_uid: "A shared individual ID has conflicting persistent UIDs.",
    moved_uid: "A persistent UID has moved to a different individual ID between files.",
    duplicate_uid: "Multiple individuals share the same persistent UID.",
    too_many_edges: "Too many asserted parent-child associations for one audit.",
    audit_too_complex: "This audit would produce too much relationship or citation detail for safe local processing."
  });

  class AuditError extends Error {
    constructor(code, context = {}) {
      super(messages[code] || "Cannot audit the input.");
      this.name = "AuditError";
      this.code = code;
      if (context.file) this.file = context.file;
      if (Number.isInteger(context.line)) {
        this.line = context.line;
        this.message += " Line " + context.line + ".";
      }
    }
  }

  const children = (node, tag) => node.children.filter(n => n.tag === tag);
  const valueSets = new WeakMap();
  const values = (node, tag) => children(node, tag).map(n => n.value.trim());
  function hasValue(node,tag,value) {
    if (!valueSets.has(node)) valueSets.set(node,new Map());
    const tags=valueSets.get(node);
    if (!tags.has(tag)) tags.set(tag,new Set(values(node,tag)));
    return tags.get(tag).has(value);
  }
  function spend(budget,work=0,chars=0) {
    budget.work-=work;budget.chars-=chars;
    if (budget.work<0||budget.chars<0) throw new AuditError("audit_too_complex");
  }
  const sort = a => a.slice().sort();
  const unique = a => [...new Set(a)];
  const pairKey = (childId, parentId) => JSON.stringify([childId, parentId]);
  const pointer = v => v !== VOID && POINTER.test(v);
  const recordIs = (records, id, tag) => records.get(id)?.tag === tag;
  const first = (node, tag) => children(node, tag)[0];
  const cleanText = v => v.replaceAll("@@", "@");
  const textValue = node => {
    if (!node) return "";
    const parts=[node.value];
    for (const part of node.children) {
      if (part.tag === "CONT") parts.push("\n"+part.value);
      if (part.tag === "CONC") parts.push(part.value);
    }
    return cleanText(parts.join(""));
  };

  function parseGedcom(text, file) {
    if (typeof text !== "string") throw new AuditError("invalid_input", {file});
    if (text.length > MAX_CHARS) throw new AuditError("input_too_large", {file});
    // UTF-16 NUL patterns and failed lossy UTF-8 decoding are not reliably parseable.
    if (text.includes("\0") || text.includes("\uFFFD")) throw new AuditError("invalid_encoding", {file});
    const lines = text.replace(/^\uFEFF/u, "").split(/\r\n|\n|\r/u);
    if (lines.length > MAX_LINES) throw new AuditError("input_too_large", {file});
    const roots = [], stack = [], records = new Map();
    let nodeCount = 0;
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index], context = {file, line:index+1};
      if (!line.trim()) continue;
      const match = LINE.exec(line);
      if (!match) throw new AuditError("invalid_syntax", context);
      const level = Number(match[1]), id = match[2] || null, tag = match[3].toUpperCase();
      if (!Number.isSafeInteger(level) || level > stack.length || level > MAX_DEPTH)
        throw new AuditError("invalid_nesting", context);
      if (++nodeCount > MAX_NODES) throw new AuditError("input_too_large", {file});
      if (id && (level !== 0 || id === VOID)) throw new AuditError("invalid_syntax", context);
      if (id && records.has(id)) throw new AuditError("duplicate_record_id", context);
      if (level === 0 && RECORD_TAGS.has(tag) && !id) throw new AuditError("missing_record_id", context);
      const node = {tag, id, value:match[4] || "", children:[], line:index+1};
      stack.length = level;
      if (level === 0) {
        roots.push(node);
        if (id) records.set(id,node);
      } else {
        stack[level-1].children.push(node);
      }
      stack.push(node);
    }
    if (roots.length < 2 || roots[0].tag !== "HEAD" || roots.at(-1).tag !== "TRLR" ||
        roots[0].id || roots.at(-1).id || roots.at(-1).children.length ||
        roots.filter(n=>n.tag==="HEAD").length!==1 || roots.filter(n=>n.tag==="TRLR").length!==1)
      throw new AuditError("invalid_envelope",{file});
    const header = roots[0];
    const version = first(header,"GEDC") ? values(first(header,"GEDC"),"VERS")[0] || null : null;
    const encoding = values(header,"CHAR")[0]?.toUpperCase();
    if (encoding && encoding !== "UTF-8" && encoding !== "UTF8" && encoding !== "ASCII")
      throw new AuditError("unsupported_encoding",{file});
    if (version && !/^(5\.5(?:\.1)?|7(?:\.\d+){0,2})$/u.test(version))
      throw new AuditError("unsupported_version",{file});
    return {records, version, encoding:encoding||null};
  }

  function uidIndex(records, file) {
    const index=new Map();
    for (const [id,node] of records) {
      if (node.tag!=="INDI") continue;
      for (const uid of unique(values(node,"UID").filter(Boolean))) {
        if (index.has(uid) && index.get(uid)!==id) throw new AuditError("duplicate_uid",{file});
        index.set(uid,id);
      }
    }
    return index;
  }
  function verifyStable(before,after) {
    const bi=uidIndex(before,"before"), ai=uidIndex(after,"after");
    for (const [id,b] of before) {
      if (!after.has(id)) continue;
      const a=after.get(id);
      if (a.tag!==b.tag) throw new AuditError("conflicting_record_type");
      if (b.tag!=="INDI") continue;
      const bu=values(b,"UID").filter(Boolean), au=new Set(values(a,"UID").filter(Boolean));
      if (bu.length && au.size && !bu.some(x=>au.has(x))) throw new AuditError("conflicting_uid");
    }
    for (const [uid,id] of bi) {
      if (ai.has(uid) && ai.get(uid)!==id) throw new AuditError("moved_uid");
    }
  }

  // Only plain Gregorian year, month+year, or valid D MONTH YEAR. No CAL/ABT/ranges,
  // calendar escapes, BCE, or ambiguous multi-year records.
  const MONTHS="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
  function exactYears(node) {
    const found = new Set();
    for (const event of children(node,"BIRT")) {
      for (const value of values(event,"DATE")) {
        const match=/^(?:(?:(\d{1,2}) )?([A-Z]{3}) )?(\d{4})$/u.exec(value);
        if (!match) continue;
        const year=Number(match[3]); if (year===0) continue;
        if (match[2]) {
          const month=MONTHS.indexOf(match[2]);
          if (month<0) continue;
          if (match[1]) {
            const day=Number(match[1]);
            const leap=year%4===0&&(year%100!==0||year%400===0);
            const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
            if (day<1||day>days[month]) continue;
          }
        }
        found.add(year);
      }
    }
    return found;
  }
  const displayName=node=>textValue(first(node,"NAME"));
  function qualifiers(records,childId,fid,parentId) {
    const c=records.get(childId), family=records.get(fid);
    const result=[];
    for (const f of children(c,"FAMC")) {
      if (f.value.trim()!==fid) continue;
      for (const v of values(f,"PEDI")) result.push("PEDI:"+v.toUpperCase());
      for (const v of values(f,"STAT")) result.push("STAT:"+v.toUpperCase());
    }
    for (const e of children(c,"ADOP")) for (const f of children(e,"FAMC")) {
      if (f.value.trim()!==fid) continue;
      const roles=values(f,"ADOP").map(v=>v.toUpperCase());
      if (!roles.length || roles.includes("BOTH") ||
          (roles.includes("HUSB") && hasValue(family,"HUSB",parentId)) ||
          (roles.includes("WIFE") && hasValue(family,"WIFE",parentId)))
        result.push("ADOP");
    }
    return sort(unique(result));
  }

  function indexGraph(parsed,snapshot) {
    const records=parsed.records, edges=new Map(), issues=[], issueKeys=new Set(), years=new Map();
    let danglingCount=0, people=0, privacyMarkers=0, associations=0;
    const addIssue=(code, recordId, targetId, dangling=false)=>{
      const key=JSON.stringify([code,recordId,targetId]);
      if (issueKeys.has(key)) return;
      issueKeys.add(key);
      const issue={code,snapshot};
      if (recordId!==undefined) issue.recordId=recordId;
      if (targetId!==undefined) issue.targetId=targetId;
      issues.push(issue);
      if (dangling) danglingCount++;
    };
    if (!parsed.version) addIssue("missing_gedcom_version");
    const checkRef=(recordId,ref,tag,code)=>{
      if (ref===VOID) return false;
      if (!pointer(ref)||!recordIs(records,ref,tag)) {
        // Raw malformed pointer values may contain private/large free text; omit them.
        addIssue(code,recordId,pointer(ref)?ref:undefined,true);
        return false;
      }
      return true;
    };
    // Check SOUR pointers under all records, not inline descriptions used in 5.5.1.
    const checkSources=(node,id)=>{
      const work=[node];
      while(work.length) {
        const n=work.pop();
        if (n.tag==="RESN" && ["CONFIDENTIAL","PRIVACY","LOCKED"].some(x=>n.value.toUpperCase().split(/[, ]+/).includes(x))) privacyMarkers++;
        if (n.tag==="SOUR" && n!==node && pointer(n.value.trim()))
          checkRef(id,n.value.trim(),"SOUR","dangling_source_pointer");
        for(const c of n.children) work.push(c);
      }
    };
    for(const [id,node] of records) {
      checkSources(node,id);
      if(node.tag==="INDI") {
        people++;
        const ys=exactYears(node);
        years.set(id,ys.size===1?[...ys][0]:null);
        if(ys.size>1) addIssue("conflicting_birth_years",id);
        for(const [tag,back] of [["FAMC",["CHIL"]],["FAMS",["HUSB","WIFE"]]]) {
          const seen=new Set();
          for(const link of children(node,tag)) {
            const ref=link.value.trim();
            if (ref===VOID) continue;
            if (seen.has(ref)) addIssue("duplicate_family_link",id,pointer(ref)?ref:undefined);
            seen.add(ref);
            if(!checkRef(id,ref,"FAM","dangling_individual_family_pointer")) continue;
            if(!back.some(t=>hasValue(records.get(ref),t,id))) {
              const disputed=tag==="FAMC"&&values(link,"STAT").some(v=>["DISPROVEN","CHALLENGED"].includes(v.toUpperCase()));
              addIssue(disputed?"disputed_family_membership":"missing_family_reciprocal_link",id,ref);
            }
          }
        }
        // An event's FAMC can legally point to a family without a reciprocal CHIL.
        for(const e of node.children.filter(n=>EVENT_TAGS.has(n.tag))) {
          for(const ref of values(e,"FAMC"))
            checkRef(id,ref,"FAM","dangling_event_family_pointer");
        }
        continue;
      }
      if(node.tag!=="FAM") continue;
      const pRefs=values(node,"HUSB").concat(values(node,"WIFE"));
      const cRefs=values(node,"CHIL");
      const filterRefs=(refs,back)=>{
        const out=new Set();
        for(const ref of refs) {
          if(ref===VOID) continue;
          if(out.has(ref)) addIssue("duplicate_family_member",id,pointer(ref)?ref:undefined);
          if(!checkRef(id,ref,"INDI","dangling_family_pointer")) continue;
          out.add(ref);
          if(!hasValue(records.get(ref),back,id))
            addIssue("missing_individual_reciprocal_link",id,ref);
        }
        return out;
      };
      const parents=filterRefs(pRefs,"FAMS"), kids=filterRefs(cRefs,"FAMC");
      if(parents.size>2) addIssue("more_than_two_family_parents",id);
      associations+=parents.size*kids.size;
      if(associations>MAX_EDGES) throw new AuditError("too_many_edges",{file:snapshot});
      for(const childId of kids) for(const parentId of parents) {
        const k=pairKey(childId,parentId);
        if(!edges.has(k)) {
          if(edges.size>=MAX_EDGES) throw new AuditError("too_many_edges",{file:snapshot});
          edges.set(k,{childId,parentId,familyIds:new Set()});
        }
        edges.get(k).familyIds.add(id);
      }
    }
    return {edges,issues,danglingCount,years,people,records,privacyMarkers};
  }

  function citationEntries(node, records, scope, familyId, eventTag, budget) {
    const out=[];
    spend(budget,node.children.length);
    for(const s of children(node,"SOUR")) {
      const sourceId=s.value.trim();
      if(!recordIs(records,sourceId,"SOUR")) continue;
      const title=textValue(first(records.get(sourceId),"TITL")),page=textValue(first(s,"PAGE"));
      spend(budget,1,sourceId.length+title.length+(familyId?.length||0)+page.length+80);
      out.push({sourceId,title,scope,familyId,eventTag:eventTag||null,page});
    }
    return out;
  }
  const entrySignature=c=>JSON.stringify([c.scope,c.familyId,c.eventTag,c.sourceId,c.title,c.page]);
  function collectCitations(edge, records, budget) {
    const child=records.get(edge.childId), out=[];
    spend(budget,child.children.length);
    for(const e of child.children) {
      if (!EVENT_TAGS.has(e.tag)) continue;
      spend(budget,e.children.length);
      const fs=children(e,"FAMC");
      if (!fs.length) {
        for(const x of citationEntries(e,records,SIGNALS[2],null,e.tag,budget)) out.push(x);
        continue;
      }
      // An explicitly other-family event is not unscoped evidence for this edge.
      for(const f of fs) {
        const fid=f.value.trim();
        if(!edge.familyIds.has(fid)) continue;
        if(e.tag==="ADOP") {
          const adoptionRoles=values(f,"ADOP").map(v=>v.toUpperCase());
          const family=records.get(fid);
          if(adoptionRoles.length&&!adoptionRoles.includes("BOTH")&&
             !(adoptionRoles.includes("HUSB")&&hasValue(family,"HUSB",edge.parentId))&&
             !(adoptionRoles.includes("WIFE")&&hasValue(family,"WIFE",edge.parentId)))
            continue;
        }
        for(const x of citationEntries(e,records,SIGNALS[0],fid,e.tag,budget)) out.push(x);
      }
    }
    for(const fid of edge.familyIds)
      for(const x of citationEntries(records.get(fid),records,SIGNALS[1],fid,null,budget)) out.push(x);
    const entries=new Map(out.map(c=>[entrySignature(c),c]));
    return sort([...entries.keys()]).map(k=>entries.get(k));
  }

  function analyzeEdge(edge,graph,kind,budget) {
    const {records,years}=graph;
    const {childId,parentId}=edge, familyIds=sort([...edge.familyIds]);
    const c=records.get(childId);
    spend(budget,1+(1+familyIds.length)*(c.children.length+c.children.reduce((total,node)=>total+node.children.length,0)));
    const childName=displayName(c),parentName=displayName(records.get(parentId));
    spend(budget,0,childId.length+parentId.length+childName.length+parentName.length+familyIds.reduce((n,id)=>n+id.length,0)+100);
    const citations=collectCitations(edge,records,budget);
    const citationSignal=SIGNALS.find(s=>citations.some(c=>c.scope===s))||SIGNALS[3];
    const warnings=[], relationshipQualifiers=[];
    for(const fid of familyIds) {
      const list=qualifiers(records,childId,fid,parentId);
      if(list.length) relationshipQualifiers.push({familyId:fid,values:list});
    }
    if(childId===parentId) warnings.push("self_parent_link");
    const cy=years.get(childId), py=years.get(parentId);
    if(cy!=null&&py!=null&&py>cy) warnings.push("parent_birth_year_after_child");
    if(relationshipQualifiers.some(q=>q.values.some(v=>v==="ADOP"||(v.startsWith("PEDI:")&&v!=="PEDI:BIRTH"))))
      warnings.push("non_biological_or_qualified_link");
    if(relationshipQualifiers.some(q=>q.values.some(v=>v==="STAT:DISPROVEN"||v==="STAT:CHALLENGED")))
      warnings.push("disputed_relationship");
    if(familyIds.length>1) warnings.push("multiple_families_for_pair");
    return {kind,childId,parentId,childName,parentName,familyIds,citationSignal,warnings,citations,
      relationshipQualifiers,childBirthYear:cy??null,parentBirthYear:py??null};
  }

  function hasCycle(edges) {
    const out=new Map(), incoming=new Map();
    for(const e of edges.values()) {
      const {childId,parentId}=e;
      if(!out.has(parentId)) out.set(parentId,new Set());
      out.get(parentId).add(childId);
      incoming.set(childId,(incoming.get(childId)||0)+1);
      if(!incoming.has(parentId)) incoming.set(parentId,0);
    }
    const queue=[...incoming.keys()].filter(id=>incoming.get(id)===0);
    let seen=0;
    while(queue.length) {
      const id=queue.pop();seen++;
      for(const next of out.get(id)||[]) {
        const rest=incoming.get(next)-1;incoming.set(next,rest);
        if(rest===0)queue.push(next);
      }
    }
    return seen<incoming.size;
  }
  const equalJSON=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function audit(beforeText, afterText, options={}) {
    if(options?.stableIds!==true) throw new AuditError("stable_ids_required");
    const beforeParsed=parseGedcom(beforeText,"before"), afterParsed=parseGedcom(afterText,"after");
    verifyStable(beforeParsed.records,afterParsed.records);
    const before=indexGraph(beforeParsed,"before"), after=indexGraph(afterParsed,"after");
    const issues=before.issues.concat(after.issues);
    const sharedPeople=[...before.records.keys()].filter(id=>recordIs(before.records,id,"INDI")&&recordIs(after.records,id,"INDI"));
    if(before.people&&after.people&&!sharedPeople.length)
      issues.push({code:"no_common_individual_ids",snapshot:"comparison"});
    for(const id of sharedPeople) {
      const b=before.records.get(id),a=after.records.get(id);
      const bu=values(b,"UID").filter(Boolean),au=new Set(values(a,"UID").filter(Boolean));
      if(bu.some(x=>au.has(x))) continue;
      const bn=displayName(b),an=displayName(a),by=before.years.get(id),ay=after.years.get(id);
      // Name edits are common: require a changed comparable name AND known birth year,
      // without a corroborating shared UID. This is strictly a review signal.
      if(bn&&an&&bn!==an&&by!=null&&ay!=null&&by!==ay)
        issues.push({code:"possible_identity_edit",recordId:id,snapshot:"comparison"});
    }
    const rows=[], citationCounts=Object.fromEntries(SIGNALS.map(s=>[s,0]));
    let added=0,removed=0,unchanged=0,chronologyWarnings=0,changedUnchangedRows=0;
    const budget={work:MAX_WORK,chars:MAX_DETAIL_CHARS};
    for(const k of sort(unique([...before.edges.keys(),...after.edges.keys()]))) {
      const b=before.edges.get(k),a=after.edges.get(k);
      let row;
      if(a&&!b) {
        added++;
        row=analyzeEdge(a,after,"added",budget);
        citationCounts[row.citationSignal]++;
      } else if(b&&!a) {
        removed++;
        row=analyzeEdge(b,before,"removed",budget);
      } else {
        unchanged++;
        row=analyzeEdge(a,after,"unchanged",budget);
        const old=analyzeEdge(b,before,"unchanged",budget), n=row.warnings.length;
        row.previousCitationSignal=old.citationSignal;
        if(!equalJSON(old.familyIds,row.familyIds)) row.warnings.push("family_membership_changed");
        if(old.citationSignal!==row.citationSignal) row.warnings.push("citation_signal_changed");
        else if(!equalJSON(old.citations.map(entrySignature),row.citations.map(entrySignature)))
          row.warnings.push("citation_details_changed");
        if(!equalJSON(old.relationshipQualifiers,row.relationshipQualifiers))
          row.warnings.push("relationship_qualifier_changed");
        if(row.warnings.length!==n) changedUnchangedRows++;
      }
      if(row.kind!=="removed"&&row.warnings.includes("parent_birth_year_after_child")) chronologyWarnings++;
      rows.push(row);
    }
    const cycle=hasCycle(after.edges),beforeCycle=hasCycle(before.edges);
    const reviewRequired=!!(added||removed||cycle||issues.some(i=>i.snapshot!=="before")||
      rows.some(r=>r.kind!=="removed"&&r.warnings.length));
    return {
      summary:{added,removed,unchanged,citationCounts,chronologyWarnings,
        danglingPointers:after.danglingCount,cycle,reviewRequired,changedUnchangedRows,
        issueCount:issues.length},
      rows,issues,
      metadata:{beforePeople:before.people,afterPeople:after.people,sharedPeople:sharedPeople.length,
        beforeVersion:beforeParsed.version,afterVersion:afterParsed.version,beforeCycle,
        beforePrivacyMarkers:before.privacyMarkers,afterPrivacyMarkers:after.privacyMarkers,
        stableIdsAssumed:true,citationCountsScope:"added",chronologyScope:"after",
        danglingPointersScope:"after",relationshipSemantics:"family_assertions_not_proven_parentage"}
    };
  }
  return Object.freeze({audit,parseGedcom,AuditError,SIGNALS});
});
