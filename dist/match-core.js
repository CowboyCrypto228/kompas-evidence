/* Kompas Evidence: explicit identity review between independent GEDCOM exports.
 * Scores are explainable ranking signals, never probabilities or proof. */
(function(root,factory){
  "use strict";
  const api=factory(typeof module==="object"&&module.exports?require("./core.js"):root.KompasCore);
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.KompasMatch=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(core){
  "use strict";
  const LIMITS=Object.freeze({people:10000,associations:120000,candidates:200,suggestions:5,block:200,field:8000,features:128,profileChars:32768,keys:1024,keyLength:2048,relatives:512,indexKeys:200000,indexChars:16_000_000,work:5_000_000,mappingText:4_000_000});
  const FACTORS=Object.freeze({shared_uid:100,exact_name:40,normalized_name:35,same_name_tokens:30,shared_name_token:10,exact_birth_date:30,same_birth_year:14,near_birth_year:3,same_birth_place:12,shared_relative_name:8,conflicting_uid:-100,conflicting_birth_year:-25,conflicting_birth_date:-12,different_birth_place:-4});
  const fail=(code,message)=>{const e=new Error(message);e.code=code;throw e;};
  const kids=(n,t)=>n?.children?.filter(c=>c.tag===t)||[];
  const first=(n,t)=>kids(n,t)[0];
  const val=(n,t)=>first(n,t)?.value?.trim()||"";
  const vals=(n,t)=>kids(n,t).map(x=>x.value.trim());
  const text=n=>{if(!n)return "";let s=n.value||"";for(const c of n.children){if(c.tag==="CONT")s+="\n"+c.value;else if(c.tag==="CONC")s+=c.value;}return s.replaceAll("@@","@");};
  const clean=s=>s.replace(/\//g," ").trim().replace(/\s+/gu," ");
  const fold=s=>clean(String(s)).toLowerCase();
  // Remove marks/punctuation, preserve script; never imply transliteration.
  const norm=s=>fold(s).normalize("NFKD").replace(/\p{M}/gu,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const tokens=s=>[...new Set(norm(s).split(" ").filter(x=>x.length>=2))].sort();
  const sorted=a=>a.slice().sort((a,b)=>a<b?-1:a>b?1:0);
  const MONTHS="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
  function birthInfo(raw){
    const d=String(raw||"").trim().toUpperCase().replace(/\s+/g," ");
    const m=/^(?:(?:(\d{1,2}) )?([A-Z]{3}) )?(\d{4})$/.exec(d);
    if(!m||m[3]==="0000")return {year:null,exact:""};
    const yr=Number(m[3]);
    if(m[2]){
      const mo=MONTHS.indexOf(m[2]);if(mo<0)return {year:null,exact:""};
      if(m[1]){
        const day=Number(m[1]),leap=yr%4===0&&(yr%100!==0||yr%400===0),days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31];
        if(day<1||day>days[mo])return {year:null,exact:""};
        return {year:yr,exact:yr+"-"+String(mo+1).padStart(2,"0")+"-"+String(day).padStart(2,"0")};
      }
    }
    return {year:yr,exact:""};
  }
  function signature(t){
    // Accidental stale-file detection only; not a cryptographic hash or anonymization.
    let a=2166136261,b=0x85ebca6b;
    for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,0x9e3779b1);b^=b>>>13;}
    return t.length.toString(16)+"-"+(a>>>0).toString(16).padStart(8,"0")+"-"+(b>>>0).toString(16).padStart(8,"0");
  }
  const pairKey=(c,p)=>JSON.stringify([c,p]);
  const pointer=v=>v!=="@VOID@"&&/^@[^@\s]+@$/.test(v);
  function snapshot(raw,which){
    if(typeof raw!=="string")fail("invalid_input","Expected GEDCOM text.");
    if(!core?.parseGedcom)fail("engine_missing","GEDCOM parser is unavailable.");
    const {records,version}=core.parseGedcom(raw,which),people=[],byId=new Map(),issues=[],issueKeys=new Set(),edges=new Map(),uidOwners=new Map();let associations=0;
    function issue(code,id="",targetId=""){
      const key=JSON.stringify([code,id,targetId]);if(issueKeys.has(key))return;
      if(issues.length>=LIMITS.associations)fail("match_too_complex","Too many structural issues to review.");
      issueKeys.add(key);issues.push({code,snapshot:which,recordId:id,targetId});
    }
    for(const [id,n] of records){
      if(n.tag!=="INDI")continue;
      if(people.length>=LIMITS.people)fail("match_too_many_people","This matching workflow supports up to 10,000 people per file.");
      const names=kids(n,"NAME").map(text),births=kids(n,"BIRT"),dates=births.flatMap(x=>vals(x,"DATE")),places=births.flatMap(x=>kids(x,"PLAC").map(text)),uids=[...new Set(vals(n,"UID").filter(Boolean))];
      if([...names,...dates,...places,...uids,id].some(x=>x.length>LIMITS.field))fail("match_field_too_large","A person field is too large for this matching workflow.");
      const birthDate=dates[0]||"",birthPlace=places[0]||"",di=dates.map(birthInfo),ys=new Set(di.filter(x=>x.year!==null).map(x=>x.year)),xs=new Set(di.filter(x=>x.exact).map(x=>x.exact));
      if(ys.size>1||xs.size>1)issue("conflicting_birth_records",id);
      const birthYear=ys.size===1?[...ys][0]:null,exact=xs.size===1&&ys.size===1?[...xs][0]:"";
      if(names.length+dates.length+places.length+uids.length>LIMITS.features||[...names,...dates,...places,...uids].reduce((n,x)=>n+x.length,0)>LIMITS.profileChars)fail("match_too_complex","A person contains too many matching fields.");
      const publicRecord={id,name:names[0]||"",birthDate,birthYear,birthPlace,uid:uids[0]||"",nameVariants:names,birthDates:dates,birthPlaces:places,uids};
      const p={record:publicRecord,names:[...new Set(names.map(clean).filter(Boolean))],nameNorm:[...new Set(names.map(norm).filter(Boolean))],tokenSet:new Set(names.flatMap(tokens)),tokenKeys:[...new Set(names.map(x=>tokens(x).join(" ")).filter(Boolean))],year:birthYear,exact,places:[...new Set(places.map(norm).filter(Boolean))],uids,relative:new Set()};
      if(p.tokenSet.size>LIMITS.features||p.tokenKeys.length>LIMITS.features)fail("match_too_complex","A person contains too many name tokens.");
      people.push(publicRecord);byId.set(id,p);
      for(const u of uids){if(!uidOwners.has(u))uidOwners.set(u,[]);uidOwners.get(u).push(id);}
    }
    for(const owners of uidOwners.values())if(owners.length>1)for(const id of owners)issue("duplicate_uid",id);
    function validFamilyPointer(fid,id){
      if(id==="@VOID@")return false;
      if(!byId.has(id)){issue("dangling_family_pointer",fid,pointer(id)?id:"");return false;}return true;
    }
    function relate(a,b){if(a===b)return;const ap=byId.get(a),bp=byId.get(b);for(const name of bp.nameNorm){ap.relative.add(name);if(ap.relative.size>LIMITS.relatives)fail("match_too_complex","A person contains too many relative-name signals.");}for(const name of ap.nameNorm){bp.relative.add(name);if(bp.relative.size>LIMITS.relatives)fail("match_too_complex","A person contains too many relative-name signals.");}}
    for(const [fid,f] of records){
      if(f.tag!=="FAM")continue;
      const parents=[...new Set(vals(f,"HUSB").concat(vals(f,"WIFE")))].filter(id=>validFamilyPointer(fid,id)),children=[...new Set(vals(f,"CHIL"))].filter(id=>validFamilyPointer(fid,id));
      associations+=parents.length*children.length;
      if(associations>LIMITS.associations)fail("match_too_complex","Too many parent-role assertions for one matching workflow.");
      if(parents.length===2)relate(parents[0],parents[1]);
      for(const c of children)for(const p of parents){
        const k=pairKey(c,p);if(edges.has(k))continue;edges.set(k,{childId:c,parentId:p});relate(c,p);
        if(c===p)issue("self_parent_link",c,p);
      }
    }
    people.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    return {people,byId,edges:[...edges.values()],issues,uidOwners,version,signature:signature(raw)};
  }
  function keys(p){
    const out=new Set();
    function add(k,v){if(v!==null&&v!==""){if(v.length>LIMITS.keyLength)fail("match_too_complex","A candidate index key is too large.");out.add(k+":"+v);if(out.size>LIMITS.keys)fail("match_too_complex","A person contains too many candidate index keys.");}}
    for(const u of p.uids)add("uid",u);
    for(const n of p.nameNorm){if(p.year!==null)add("ny",n+"|"+p.year);add("name",n);}
    for(const token of p.tokenSet){if(p.year!==null)add("ty",token+"|"+p.year);for(const place of p.places)add("tp",token+"|"+place);}
    for(const k of p.tokenKeys)add("tokenSet",k);
    if(p.exact)add("date",p.exact);
    for(const token of p.tokenSet)add("token",token);
    if(p.year!==null)for(const place of p.places)add("yp",p.year+"|"+place);
    return [...out];
  }
  const overlap=(a,b)=>{const small=a.length<=b.length?a:b,large=new Set(a.length<=b.length?b:a);return small.filter(x=>large.has(x));};
  function score(a,b,before,after){
    let n=0,positive=0;const factors=[],conflicts=[];
    function add(code,weight=FACTORS[code]){n+=weight;if(weight>0)positive++;factors.push({code,weight});if(["conflicting_uid","conflicting_birth_year","conflicting_birth_date"].includes(code))conflicts.push(code);}
    const u=overlap(a.uids,b.uids);
    if(u.length)add("shared_uid",u.some(x=>before.uidOwners.get(x)?.length>1||after.uidOwners.get(x)?.length>1)?60:100);
    else if(a.uids.length&&b.uids.length)add("conflicting_uid");
    if(overlap(a.names.map(fold),b.names.map(fold)).length)add("exact_name");
    else if(overlap(a.nameNorm,b.nameNorm).length)add("normalized_name");
    else if(overlap(a.tokenKeys,b.tokenKeys).length)add("same_name_tokens");
    else if([...a.tokenSet].some(x=>b.tokenSet.has(x)))add("shared_name_token");
    if(a.exact&&b.exact&&a.exact===b.exact)add("exact_birth_date");
    else if(a.year!==null&&b.year!==null){
      if(a.year===b.year){add("same_birth_year");if(a.exact&&b.exact&&a.exact!==b.exact)add("conflicting_birth_date");}
      else if(Math.abs(a.year-b.year)===1){add("near_birth_year");add("conflicting_birth_year",-10);}
      else add("conflicting_birth_year");
    }
    if(overlap(a.places,b.places).length)add("same_birth_place");
    else if(a.places.length&&b.places.length)add("different_birth_place");
    if([...a.relative].some(x=>b.relative.has(x)))add("shared_relative_name");
    return positive?{afterId:b.record.id,score:n,factors,conflicts}:null;
  }
  function analyze(beforeText,afterText){
    const before=snapshot(beforeText,"before"),after=snapshot(afterText,"after"),index=new Map(),saturated=new Set();
    let work=0,indexChars=0;
    function spend(cost=1){work+=cost;if(work>LIMITS.work)fail("match_too_complex","This match has too many candidate index operations.");}
    for(const record of after.people)for(const k of keys(after.byId.get(record.id))){
      spend(1+Math.ceil(k.length/16));if(saturated.has(k))continue;
      if(!index.has(k)){indexChars+=k.length;if(index.size+saturated.size>=LIMITS.indexKeys||indexChars>LIMITS.indexChars)fail("match_too_complex","This match has too many candidate index keys.");index.set(k,[]);}
      const bucket=index.get(k);bucket.push(record.id);
      if(bucket.length>LIMITS.block){index.delete(k);saturated.add(k);}
    }
    const suggestions=[];let truncatedBefore=0,skippedBlocks=0,scored=0,peopleWithCandidates=0;
    for(const record of before.people){
      const p=before.byId.get(record.id),found=new Set();let truncated=false;
      for(const k of keys(p)){
        spend(1+Math.ceil(k.length/16));
        if(saturated.has(k)){skippedBlocks++;truncated=true;continue;}
        for(const id of index.get(k)||[]){
          spend();if(found.has(id))continue;
          if(found.size>=LIMITS.candidates){truncated=true;continue;}
          found.add(id);
        }
      }
      const ranked=[];
      for(const id of found){const q=after.byId.get(id);spend(1+p.uids.length+q.uids.length+p.names.length+q.names.length+p.nameNorm.length+q.nameNorm.length+p.tokenKeys.length+q.tokenKeys.length+p.tokenSet.size+q.tokenSet.size+p.places.length+q.places.length+p.relative.size+q.relative.size);scored++;const row=score(p,q,before,after);if(row)ranked.push(row);}
      ranked.sort((a,b)=>b.score-a.score||a.conflicts.length-b.conflicts.length||(a.afterId<b.afterId?-1:a.afterId>b.afterId?1:0));
      if(truncated)truncatedBefore++;
      if(ranked.length)peopleWithCandidates++;
      suggestions.push({beforeId:record.id,candidates:ranked.slice(0,LIMITS.suggestions),truncated});
    }
    return {metadata:{beforeSignature:before.signature,afterSignature:after.signature,beforePeople:before.people.length,afterPeople:after.people.length,beforeVersion:before.version,afterVersion:after.version,suggestionLimit:LIMITS.suggestions,candidateLimit:LIMITS.candidates,truncatedBefore,skippedBlocks,scoredCandidates:scored,peopleWithCandidates,scoreSemantics:"heuristic_ranking_not_probability",signatureSemantics:"noncryptographic_accidental_mismatch_check"},beforePeople:before.people,afterPeople:after.people,suggestions,beforeEdges:before.edges,afterEdges:after.edges,issues:[...before.issues,...after.issues]};
  }
  function validateMapping(result,mapping){
    if(!Array.isArray(mapping)||mapping.length>LIMITS.people)fail("invalid_mapping","Invalid mapping list.");
    if(!result||!Array.isArray(result.beforePeople)||!Array.isArray(result.afterPeople))fail("invalid_result","Analyze both files first.");
    const bs=new Set(result.beforePeople.map(p=>p.id)),as=new Set(result.afterPeople.map(p=>p.id)),usedB=new Set(),usedA=new Set(),out=[];
    for(const m of mapping){
      if(!m||typeof m.beforeId!=="string"||typeof m.afterId!=="string"||!bs.has(m.beforeId)||!as.has(m.afterId))fail("invalid_mapping","A mapping refers to a missing person.");
      if(usedB.has(m.beforeId)||usedA.has(m.afterId))fail("duplicate_mapping","Each person may be mapped only once.");
      usedB.add(m.beforeId);usedA.add(m.afterId);out.push({beforeId:m.beforeId,afterId:m.afterId});
    }
    return out.sort((a,b)=>a.beforeId<b.beforeId?-1:a.beforeId>b.beforeId?1:0);
  }
  function auditConfirmed(result,mapping){
    const valid=validateMapping(result,mapping),bToA=new Map(valid.map(m=>[m.beforeId,m.afterId])),aToB=new Map(valid.map(m=>[m.afterId,m.beforeId])),bPeople=new Map(result.beforePeople.map(p=>[p.id,p])),aPeople=new Map(result.afterPeople.map(p=>[p.id,p]));
    const bEdges=new Map(),aEdges=new Map();let excludedBefore=0,excludedAfter=0;
    for(const e of result.beforeEdges){if(!bToA.has(e.childId)||!bToA.has(e.parentId)){excludedBefore++;continue;}bEdges.set(pairKey(e.childId,e.parentId),e);}
    for(const e of result.afterEdges){if(!aToB.has(e.childId)||!aToB.has(e.parentId)){excludedAfter++;continue;}aEdges.set(pairKey(aToB.get(e.childId),aToB.get(e.parentId)),e);}
    const rows=[];let added=0,removed=0,retained=0;
    for(const k of sorted([...new Set([...bEdges.keys(),...aEdges.keys()])])){
      const be=bEdges.get(k),ae=aEdges.get(k);let kind;
      if(be&&ae){kind="retained";retained++;}else if(ae){kind="added";added++;}else{kind="removed";removed++;}
      const cb=be?.childId||aToB.get(ae.childId),pb=be?.parentId||aToB.get(ae.parentId),ca=bToA.get(cb),pa=bToA.get(pb);
      const pp=ae?aPeople:bPeople;
      rows.push({kind,childBeforeId:cb,parentBeforeId:pb,childAfterId:ca,parentAfterId:pa,childName:pp.get(ae?ca:cb)?.name||"",parentName:pp.get(ae?pa:pb)?.name||""});
    }
    return {summary:{confirmed:valid.length,added,removed,retained,excludedBefore,excludedAfter},rows,note:"Only parent-role assertions with both people explicitly mapped are compared. This is not proof of identity, parentage, or biological relationships."};
  }
  function exportMapping(result,mapping){return JSON.stringify({version:1,beforeSignature:result.metadata.beforeSignature,afterSignature:result.metadata.afterSignature,mapping:validateMapping(result,mapping)},null,2);}
  function importMapping(result,text){
    if(typeof text!=="string"||text.length>LIMITS.mappingText)fail("invalid_mapping","Invalid or oversized mapping text.");
    let obj;try{obj=JSON.parse(text.replace(/^\uFEFF/,""));}catch(_){fail("invalid_mapping","Invalid mapping JSON.");}
    if(!obj||obj.version!==1||obj.beforeSignature!==result?.metadata?.beforeSignature||obj.afterSignature!==result?.metadata?.afterSignature)fail("mapping_file_mismatch","This mapping does not match the two selected file snapshots.");
    return validateMapping(result,obj.mapping);
  }
  return Object.freeze({analyze,validateMapping,auditConfirmed,exportMapping,importMapping,LIMITS,FACTORS});
});
