/* Kompas Evidence: local research journal, not a claim of historical truth. */
(function(root,factory){
  "use strict";
  const api=factory(typeof module==="object"&&module.exports?require("./core.js"):root.KompasCore);
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.KompasJournal=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(core){
  "use strict";
  const LIMITS=Object.freeze({people:10000,links:20000,entries:20000,documents:10000,evidence:20000,tasks:10000,hypotheses:10000,revisions:5,warnings:20000,text:8000,id:160,json:16_000_000});
  const KINDS=Object.freeze(["unknown","biological","adoptive","foster","social","step","disputed"]);
  const STATUSES=Object.freeze(["confirmed","probable","hypothesis"]);
  const OUTCOMES=Object.freeze(["positive","negative","conflict","blocked","planned"]);
  const TASK_STATUSES=Object.freeze(["todo","in_progress","blocked","done"]);
  const TASK_PRIORITIES=Object.freeze(["low","normal","high"]);
  const HYPOTHESIS_STATUSES=Object.freeze(["open","supported","contradicted","dismissed","resolved"]);
  const TASK_FIELDS=["title","modernPlace","historicalPlace","jurisdiction","parish","period","sourceName","coverage","unchecked","blockedReason","notes"];
  const HYPOTHESIS_FIELDS=["title","claim","argumentsFor","argumentsAgainst","nextStep","notes"];
  const PERSON_FIELDS=["name","birthDate","birthPlace","deathDate","notes"];
  const LINK_FIELDS=["role","notes","statusReason"];
  const ORIGINAL_STATUSES=Object.freeze(["not_reviewed","index_only","original_reviewed","unavailable"]);
  const DOCUMENT_FIELDS=["title","recordType","sourceName","url","archive","fund","inventory","case","folio","checkedDate","transcription","translation","notes"];
  const EVIDENCE_FIELDS=["fragment","quotation","argumentsFor","argumentsAgainst","frames","coverage","unchecked","notes"];
  const ENTRY_FIELDS=["sourceName","url","archive","fund","inventory","case","folio","frames","coverage","unchecked","checkedDate","quotation","notes","argumentsFor","argumentsAgainst","nextTask","query"];
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const fail=(code,message)=>{const e=new Error(message);e.code=code;throw e;};
  const plain=(o)=>!!o&&typeof o==="object"&&!Array.isArray(o);
  function str(o,key,max=LIMITS.text,def=""){
    const v=own(o,key)?o[key]:def;
    if(typeof v!=="string"||v.length>max||v.includes("\0"))fail("invalid_field","Invalid or oversized journal field: "+key+".");
    return v;
  }
  function identifier(o,key,optional=false){
    const v=str(o,key,LIMITS.id);
    if(!optional&&!v.trim())fail("invalid_id","A journal record is missing its identifier.");
    return v;
  }
  function option(o,key,options,def){
    const v=str(o,key,100,def);
    if(!options.includes(v))fail("invalid_option","Invalid journal option: "+key+".");
    return v;
  }
  function fields(o,names){
    return Object.fromEntries(names.map(k=>[k,str(o,k)]));
  }
  function record(input,kind){
    if(!plain(input))fail("invalid_record","Invalid journal record.");
    const id=identifier(input,"id");
    if(kind==="person")return {id,...fields(input,PERSON_FIELDS)};
    if(kind==="link")return {id,childId:identifier(input,"childId"),parentId:identifier(input,"parentId"),...fields(input,LINK_FIELDS),kind:option(input,"kind",KINDS,"unknown"),status:option(input,"status",STATUSES,"hypothesis")};
    if(kind==="document"){
      const doc={id,...fields(input,DOCUMENT_FIELDS),originalStatus:option(input,"originalStatus",ORIGINAL_STATUSES,"not_reviewed")};
      if(!doc.title.trim())fail("missing_document_title","Enter a document title.");
      return doc;
    }
    if(kind==="task"||kind==="hypothesis"){
      const r={id,personId:identifier(input,"personId",true),linkId:identifier(input,"linkId",true),...fields(input,kind==="task"?TASK_FIELDS:HYPOTHESIS_FIELDS)};
      if(!r.title.trim())fail("missing_title","Enter a research title.");
      if(kind==="task")return {...r,hypothesisId:identifier(input,"hypothesisId",true),status:option(input,"status",TASK_STATUSES,"todo"),priority:option(input,"priority",TASK_PRIORITIES,"normal")};
      return {...r,status:option(input,"status",HYPOTHESIS_STATUSES,"open")};
    }
    if(kind==="evidence")return {id,documentId:identifier(input,"documentId"),personId:identifier(input,"personId",true),linkId:identifier(input,"linkId",true),...fields(input,EVIDENCE_FIELDS)};
    return {id,personId:identifier(input,"personId",true),linkId:identifier(input,"linkId",true),...fields(input,ENTRY_FIELDS),outcome:option(input,"outcome",OUTCOMES,"planned")};
  }
  function empty(){return {version:3,rootId:null,people:[],links:[],entries:[],documents:[],evidence:[],tasks:[],hypotheses:[],revisions:[],importWarnings:[]};}
  function capacity(list,key){if(list.length>=LIMITS[key])fail("journal_limit","Journal has reached the "+key+" limit.");}
  function checkArray(value,key){
    if(!Array.isArray(value)||value.length>LIMITS[key])fail("invalid_array","Invalid or oversized journal list: "+key+".");
    return value;
  }
  function checkUnique(list){
    const ids=new Set();
    for(const r of list){if(ids.has(r.id))fail("duplicate_id","Duplicate journal identifier.");ids.add(r.id);}
    return ids;
  }
  function normalizeState(input,allowRevisions){
    if(!plain(input)||![1,2,3].includes(input.version))fail("invalid_version","Unsupported journal format.");
    const state=empty();
    state.people=checkArray(input.people,"people").map(x=>record(x,"person"));
    state.links=checkArray(input.links,"links").map(x=>record(x,"link"));
    state.entries=checkArray(input.entries,"entries").map(x=>record(x,"entry"));
    // Version 1 journals contain neither array; migration does not manufacture evidence.
    state.documents=checkArray(own(input,"documents")?input.documents:(input.version===1?[]:undefined),"documents").map(x=>record(x,"document"));
    state.evidence=checkArray(own(input,"evidence")?input.evidence:(input.version===1?[]:undefined),"evidence").map(x=>record(x,"evidence"));
    // Version 1/2 journals migrate without manufacturing research assertions or history.
    state.tasks=checkArray(own(input,"tasks")?input.tasks:(input.version<3?[]:undefined),"tasks").map(x=>record(x,"task"));
    state.hypotheses=checkArray(own(input,"hypotheses")?input.hypotheses:(input.version<3?[]:undefined),"hypotheses").map(x=>record(x,"hypothesis"));
    const people=checkUnique(state.people),links=checkUnique(state.links),documents=checkUnique(state.documents),hypotheses=checkUnique(state.hypotheses);checkUnique(state.entries);checkUnique(state.evidence);checkUnique(state.tasks);
    const docSignatures=new Set();
    for(const doc of state.documents)for(const signature of documentSignatures(doc)){
      if(docSignatures.has(signature))fail("duplicate_document","Duplicate document reference.");
      docSignatures.add(signature);
    }
    const pairs=new Set();
    for(const l of state.links){const key=JSON.stringify([l.childId,l.parentId]);if(pairs.has(key))fail("duplicate_link","Duplicate parent-role assertion.");pairs.add(key);}
    const root=input.rootId;
    if(root!==null&&(typeof root!=="string"||!people.has(root)))fail("invalid_root","The journal root does not exist.");
    state.rootId=root;
    for(const l of state.links)if(!people.has(l.childId)||!people.has(l.parentId))fail("invalid_reference","A link refers to a missing person.");
    const linkById=new Map(state.links.map(l=>[l.id,l]));
    for(const e of state.entries){
      if((!e.personId&&!e.linkId)||(e.personId&&!people.has(e.personId))||(e.linkId&&!links.has(e.linkId)))fail("invalid_reference","A journal entry has a missing or invalid context.");
      // If both contexts are supplied they must describe the same relationship.
      if(e.personId&&e.linkId){const l=linkById.get(e.linkId);if(e.personId!==l.childId&&e.personId!==l.parentId)fail("invalid_reference","Entry person is not part of its relationship.");}
    }
    for(const e of state.evidence){
      if(!documents.has(e.documentId)||(!e.personId&&!e.linkId)||(e.personId&&!people.has(e.personId))||(e.linkId&&!links.has(e.linkId)))fail("invalid_reference","An evidence attachment has a missing document or context.");
      if(e.personId&&e.linkId){const l=linkById.get(e.linkId);if(e.personId!==l.childId&&e.personId!==l.parentId)fail("invalid_reference","Evidence person is not part of its relationship.");}
    }
    for(const r of [...state.tasks,...state.hypotheses]){
      if((r.personId&&!people.has(r.personId))||(r.linkId&&!links.has(r.linkId))||(r.hypothesisId&&!hypotheses.has(r.hypothesisId)))
        fail("invalid_reference","A research record has a missing context.");
      if(r.personId&&r.linkId){const l=linkById.get(r.linkId);if(r.personId!==l.childId&&r.personId!==l.parentId)fail("invalid_reference","Research person is not part of its relationship.");}
    }
    const warnings=own(input,"importWarnings")?input.importWarnings:[];
    if(!Array.isArray(warnings)||warnings.length>LIMITS.warnings)fail("invalid_array","Invalid import warnings.");
    state.importWarnings=warnings.map(w=>{
      if(!plain(w))fail("invalid_record","Invalid import warning.");
      return {code:str(w,"code",100),recordId:str(w,"recordId",LIMITS.id),targetId:str(w,"targetId",LIMITS.id)};
    });
    // A checkpoint is a complete v3 journal WITHOUT nested checkpoints.
    // Validate each one independently and account for cumulative serialized size
    // as it is added; do not recurse into an imported revision tree.
    const revisions=checkArray(own(input,"revisions")?input.revisions:(input.version<3?[]:undefined),"revisions");
    if(!allowRevisions&&revisions.length)fail("nested_revisions","A checkpoint cannot contain other checkpoints.");
    if(JSON.stringify(state).length>LIMITS.json)fail("journal_limit","Journal is too large.");
    if(allowRevisions)for(const r of revisions){
      if(!plain(r)||!plain(r.snapshot)||r.snapshot.version!==3||!Array.isArray(r.snapshot.revisions)||r.snapshot.revisions.length)
        fail("invalid_revision","A checkpoint needs a version 3 snapshot without nested revisions.");
      const title=str(r,"title"),createdAt=str(r,"createdAt",100);
      if(!title.trim()||!createdAt.trim())fail("invalid_revision","A checkpoint needs a title and date.");
      state.revisions.push({id:identifier(r,"id"),title,createdAt,notes:str(r,"notes"),snapshot:normalizeState(r.snapshot,false)});
      if(JSON.stringify(state).length>LIMITS.json)fail("journal_limit","Journal and checkpoints are too large.");
    }
    checkUnique(state.revisions);
    return state;
  }
  function normalize(input){return normalizeState(input,true);}
  function fromJSON(text){
    if(typeof text!=="string"||text.length>LIMITS.json)fail("invalid_input","Invalid or oversized journal JSON.");
    let decoded;try{decoded=JSON.parse(text.replace(/^\uFEFF/,""));}catch(_){fail("invalid_json","Invalid journal JSON.");}
    return normalize(decoded);
  }
  function toJSON(state){
    const checked=normalize(state),pretty=JSON.stringify(checked,null,2);
    return pretty.length<=LIMITS.json?pretty:JSON.stringify(checked);
  }
  let counter=0;
  function makeId(list,prefix,input){
    if(plain(input)&&own(input,"id")){
      const id=identifier(input,"id");
      if(list.some(x=>x.id===id))fail("duplicate_id","Duplicate journal identifier.");
      return id;
    }
    const exists=new Set(list.map(x=>x.id));
    let id;
    do{id=prefix+"-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+(++counter).toString(36));}while(exists.has(id));
    return id;
  }
  function lookup(list,id){const i=list.findIndex(x=>x.id===id);if(i<0)fail("missing_record","Journal record was not found.");return i;}
  function checkInput(input){if(!plain(input))fail("invalid_record","Invalid journal input.");}
  function merged(previous,patch){checkInput(patch);return {...previous,...patch,id:previous.id};}
  function addPerson(state,input={}){
    checkInput(input);capacity(state.people,"people");
    const p=record({...input,id:makeId(state.people,"person",input)},"person");
    const rootId=state.rootId===null?p.id:state.rootId;boundedMutation({...state,rootId},"people",[...state.people,p]);state.people.push(p);state.rootId=rootId;return p.id;
  }
  function updatePerson(state,id,patch){const i=lookup(state.people,id),p=record(merged(state.people[i],patch),"person");const replacement=state.people.slice();replacement[i]=p;boundedMutation(state,"people",replacement);state.people[i]=p;return state;}
  function removePerson(state,id){
    lookup(state.people,id);
    const removed=new Set(state.links.filter(l=>l.childId===id||l.parentId===id).map(l=>l.id));
    state.people=state.people.filter(p=>p.id!==id);
    state.links=state.links.filter(l=>!removed.has(l.id));
    state.entries=state.entries.filter(e=>e.personId!==id&&!removed.has(e.linkId));
    state.evidence=state.evidence.filter(e=>e.personId!==id&&!removed.has(e.linkId));
    for(const r of [...state.tasks,...state.hypotheses]){
      if(r.personId===id)r.personId="";
      if(removed.has(r.linkId))r.linkId="";
    }
    if(state.rootId===id)state.rootId=state.people[0]?.id??null;
    return state;
  }
  function setRoot(state,id){
    if(id!==null)lookup(state.people,id);
    boundedMutation(state,"rootId",id);state.rootId=id;return state;
  }
  function adjacency(links,omit=null){
    const map=new Map();
    for(const l of links){
      if(l.id===omit)continue;
      if(!map.has(l.childId))map.set(l.childId,[]);
      map.get(l.childId).push(l);
    }
    return map;
  }
  function checkLink(state,l,omit=null){
    lookup(state.people,l.childId);lookup(state.people,l.parentId);
    if(l.childId===l.parentId)fail("cycle","A person cannot be their own parent.");
    if(state.links.some(x=>x.id!==omit&&x.childId===l.childId&&x.parentId===l.parentId))fail("duplicate_link","This person pair already has a parent-role assertion.");
    const next=adjacency(state.links,omit),seen=new Set(),stack=[l.parentId];
    while(stack.length){
      const id=stack.pop();
      if(id===l.childId)fail("cycle","This assertion would create a cycle.");
      if(seen.has(id))continue;seen.add(id);
      for(const edge of next.get(id)||[])stack.push(edge.parentId);
    }
  }
  function addLink(state,input){
    checkInput(input);capacity(state.links,"links");
    const l=record({...input,id:makeId(state.links,"link",input)},"link");
    if(l.status==="confirmed"&&!l.statusReason.trim())fail("status_reason_required","Explain the manual confirmation before saving.");
    checkLink(state,l);boundedMutation(state,"links",[...state.links,l]);state.links.push(l);return l.id;
  }
  function updateLink(state,id,patch){
    const i=lookup(state.links,id),old=state.links[i],l=record(merged(old,patch),"link");
    if(l.status==="confirmed"&&old.status!=="confirmed"&&!l.statusReason.trim())fail("status_reason_required","Explain the manual confirmation before saving.");
    // Existing imported cycles may be annotated, but further changes cannot add a cycle.
    if(l.childId!==old.childId||l.parentId!==old.parentId){
      checkLink(state,l,id);
      if(state.entries.some(e=>e.linkId===id)||state.evidence.some(e=>e.linkId===id)||state.tasks.some(e=>e.linkId===id)||state.hypotheses.some(e=>e.linkId===id))
        fail("invalid_reference","Move or detach research records tied to the previous people before changing this link.");
      if(l.status==="confirmed"&&(!own(patch,"statusReason")||!l.statusReason.trim()||l.statusReason===old.statusReason))
        fail("status_reason_required","Explain the confirmation for the new relationship.");
    }
    const replacement=state.links.slice();replacement[i]=l;boundedMutation(state,"links",replacement);state.links[i]=l;return state;
  }
  function removeLink(state,id){lookup(state.links,id);state.links=state.links.filter(l=>l.id!==id);state.entries=state.entries.filter(e=>e.linkId!==id);state.evidence=state.evidence.filter(e=>e.linkId!==id);
    for(const r of [...state.tasks,...state.hypotheses])if(r.linkId===id)r.linkId="";
    return state;
  }
  function checkEntry(state,e){
    if(!e.personId&&!e.linkId)fail("invalid_reference","Choose a journal person or relationship.");
    if(e.personId)lookup(state.people,e.personId);
    if(e.linkId){const link=state.links[lookup(state.links,e.linkId)];if(e.personId&&e.personId!==link.childId&&e.personId!==link.parentId)fail("invalid_reference","Entry person is not part of its relationship.");}
  }
  function addEntry(state,input){
    checkInput(input);capacity(state.entries,"entries");
    const e=record({...input,id:makeId(state.entries,"entry",input)},"entry");checkEntry(state,e);boundedMutation(state,"entries",[...state.entries,e]);state.entries.push(e);return e.id;
  }
  function updateEntry(state,id,patch){const i=lookup(state.entries,id),e=record(merged(state.entries[i],patch),"entry");checkEntry(state,e);const replacement=state.entries.slice();replacement[i]=e;boundedMutation(state,"entries",replacement);state.entries[i]=e;return state;}
  function removeEntry(state,id){lookup(state.entries,id);state.entries=state.entries.filter(e=>e.id!==id);return state;}
  // Comparison is intentionally exact and conservative. A title alone is never an identifier;
  // an archival page can contain several independent documents, so use title alongside a full locator.
  function documentSignatures(input){
    const t=k=>typeof input?.[k]==="string"?input[k].trim():"";
    const title=t("title"), signatures=[];
    if(!title)return signatures;
    const ref=["archive","fund","inventory","case","folio"].map(t);
    if(ref.every(Boolean))signatures.push(JSON.stringify(["archive",...ref,title]));
    const url=safeURL(t("url"));
    if(url)signatures.push(JSON.stringify(["url",url,title]));
    return signatures;
  }
  function findDuplicateDocument(state,input,omitId=null){
    const signatures=new Set(documentSignatures(input));
    if(!signatures.size)return null;
    return state.documents.find(d=>d.id!==omitId&&documentSignatures(d).some(s=>signatures.has(s)))||null;
  }
  function boundedMutation(state,key,replacement){
    if(JSON.stringify({...state,[key]:replacement}).length>LIMITS.json)fail("journal_limit","Journal is too large.");
  }
  function addDocument(state,input){
    checkInput(input);capacity(state.documents,"documents");
    const d=record({...input,id:makeId(state.documents,"document",input)},"document");
    if(findDuplicateDocument(state,d))fail("duplicate_document","This document reference already exists; use the existing document.");
    boundedMutation(state,"documents",[...state.documents,d]);state.documents.push(d);return d.id;
  }
  function updateDocument(state,id,patch){
    const i=lookup(state.documents,id),d=record(merged(state.documents[i],patch),"document");
    if(findDuplicateDocument(state,d,id))fail("duplicate_document","This document reference already exists; use the existing document.");
    const replacement=state.documents.slice();replacement[i]=d;boundedMutation(state,"documents",replacement);
    state.documents[i]=d;return state;
  }
  function removeDocument(state,id){
    lookup(state.documents,id);state.documents=state.documents.filter(d=>d.id!==id);
    state.evidence=state.evidence.filter(e=>e.documentId!==id);return state;
  }
  function checkEvidence(state,e){
    lookup(state.documents,e.documentId);
    if(!e.personId&&!e.linkId)fail("invalid_reference","Choose an evidence person or relationship.");
    if(e.personId)lookup(state.people,e.personId);
    if(e.linkId){
      const link=state.links[lookup(state.links,e.linkId)];
      if(e.personId&&e.personId!==link.childId&&e.personId!==link.parentId)fail("invalid_reference","Evidence person is not part of its relationship.");
    }
  }
  function addEvidence(state,input){
    checkInput(input);capacity(state.evidence,"evidence");
    const e=record({...input,id:makeId(state.evidence,"evidence",input)},"evidence");checkEvidence(state,e);
    boundedMutation(state,"evidence",[...state.evidence,e]);state.evidence.push(e);return e.id;
  }
  function updateEvidence(state,id,patch){
    const i=lookup(state.evidence,id),e=record(merged(state.evidence[i],patch),"evidence");checkEvidence(state,e);
    const replacement=state.evidence.slice();replacement[i]=e;boundedMutation(state,"evidence",replacement);
    state.evidence[i]=e;return state;
  }
  function removeEvidence(state,id){lookup(state.evidence,id);state.evidence=state.evidence.filter(e=>e.id!==id);return state;}
  // Research records are planning notes, not relationship assertions. Never
  // update a link's status automatically or turn a hypothesis into a tree edge.
  function checkResearch(state,r){
    if(r.personId)lookup(state.people,r.personId);
    if(r.linkId){
      const l=state.links[lookup(state.links,r.linkId)];
      if(r.personId&&r.personId!==l.childId&&r.personId!==l.parentId)fail("invalid_reference","Research person is not part of its relationship.");
    }
    if(r.hypothesisId)lookup(state.hypotheses,r.hypothesisId);
  }
  function addResearch(state,input,key,kind){
    checkInput(input);capacity(state[key],key);
    const r=record({...input,id:makeId(state[key],kind,input)},kind);checkResearch(state,r);
    boundedMutation(state,key,[...state[key],r]);state[key].push(r);return r.id;
  }
  function updateResearch(state,id,patch,key,kind){
    const i=lookup(state[key],id),r=record(merged(state[key][i],patch),kind);checkResearch(state,r);
    const replacement=state[key].slice();replacement[i]=r;boundedMutation(state,key,replacement);
    state[key][i]=r;return state;
  }
  function addTask(state,input){return addResearch(state,input,"tasks","task");}
  function updateTask(state,id,patch){return updateResearch(state,id,patch,"tasks","task");}
  function removeTask(state,id){lookup(state.tasks,id);state.tasks=state.tasks.filter(r=>r.id!==id);return state;}
  function addHypothesis(state,input){return addResearch(state,input,"hypotheses","hypothesis");}
  function updateHypothesis(state,id,patch){return updateResearch(state,id,patch,"hypotheses","hypothesis");}
  function removeHypothesis(state,id){
    lookup(state.hypotheses,id);state.hypotheses=state.hypotheses.filter(r=>r.id!==id);
    for(const r of state.tasks)if(r.hypothesisId===id)r.hypothesisId="";
    return state;
  }
  function createRevision(state,input){
    checkInput(input);capacity(state.revisions,"revisions");
    const title=str(input,"title"),notes=str(input,"notes");
    if(!title.trim())fail("missing_title","Enter a checkpoint title.");
    // Remove existing history before cloning: each revision is a single level.
    const snapshot=normalizeState({...state,revisions:[]},false);
    const r={id:makeId(state.revisions,"revision",input),title,createdAt:new Date().toISOString(),notes,snapshot};
    boundedMutation(state,"revisions",[...state.revisions,r]);state.revisions.push(r);return r.id;
  }
  function deleteRevision(state,id){lookup(state.revisions,id);state.revisions=state.revisions.filter(r=>r.id!==id);return state;}
  function restoreRevision(state,id){
    // Validate both the selected checkpoint and final total size before any
    // write to the current state. Preserve the revision list so it remains
    // available after restoration; current unsaved edits are not included.
    const checked=normalize(state),r=checked.revisions[lookup(checked.revisions,id)];
    const restored=normalize({...r.snapshot,revisions:checked.revisions});
    Object.assign(state,restored);return state;
  }
  // These are missing-provenance reminders only: neither presence nor absence proves a claim.
  function basisWarnings(state,linkId){
    const l=state.links[lookup(state.links,linkId)];
    if(l.status!=="confirmed")return [];
    const warnings=[];
    if(!l.statusReason.trim())warnings.push("missing_status_reason");
    const docs=new Map(state.documents.map(d=>[d.id,d]));
    const linked=state.evidence.filter(e=>e.linkId===linkId&&docs.has(e.documentId));
    if(!linked.length)warnings.push("missing_linked_document");
    else {
      const reviewed=linked.filter(e=>docs.get(e.documentId).originalStatus==="original_reviewed");
      if(!reviewed.length)warnings.push("missing_reviewed_original");
      const candidates=reviewed.length?reviewed:linked;
      if(!candidates.some(e=>e.fragment.trim()||e.quotation.trim()))warnings.push("missing_specific_excerpt");
    }
    return warnings;
  }
  function safeURL(value){
    if(typeof value!=="string"||!value.trim()||value.length>LIMITS.text)return null;
    try{const u=new URL(value);return (u.protocol==="https:"||u.protocol==="http:")&&!u.username&&!u.password?u.href:null;}catch(_){return null;}
  }
  function tree(state,rootId=state.rootId,options={}){
    if(rootId===null||rootId===undefined)return null;
    const people=new Map(state.people.map(p=>[p.id,p])),next=adjacency(state.links),seen=new Set();
    if(!people.has(rootId))return null;
    const depth=Math.min(40,Math.max(0,Number.isFinite(options.maxDepth)?Math.floor(options.maxDepth):8));
    const max=Math.min(2000,Math.max(1,Number.isFinite(options.maxNodes)?Math.floor(options.maxNodes):500));
    let count=0;
    function visit(id,d,path){
      count++;
      const node={person:people.get(id),parents:[]};
      if(path.has(id)){node.cycle=true;return node;}
      if(seen.has(id)){node.repeated=true;return node;}
      seen.add(id);
      const edges=next.get(id)||[];
      if(d>=depth){if(edges.length)node.truncated=true;return node;}
      const trail=new Set(path);trail.add(id);
      for(const l of edges){
        if(count>=max){node.truncated=true;break;}
        node.parents.push({link:l,node:visit(l.parentId,d+1,trail)});
      }
      return node;
    }
    return visit(rootId,0,new Set());
  }
  const kids=(n,t)=>n?.children?.filter(x=>x.tag===t)||[];
  const first=(n,t)=>kids(n,t)[0];
  const val=(n,t)=>first(n,t)?.value?.trim()||"";
  const vals=(n,t)=>kids(n,t).map(x=>x.value.trim());
  const text=n=>{if(!n)return "";let v=n.value||"";for(const x of n.children){if(x.tag==="CONT")v+="\n"+x.value;else if(x.tag==="CONC")v+=x.value;}return v.replaceAll("@@","@");};
  function importGedcom(raw){
    if(typeof raw!=="string"||raw.length>LIMITS.json)fail("invalid_input","Invalid or oversized GEDCOM text.");
    if(!core?.parseGedcom)fail("engine_missing","GEDCOM parser is unavailable.");
    const {records}=core.parseGedcom(raw,"journal"),state=empty(),people=new Map(),warnKeys=new Set();
    let budget=LIMITS.json-1000;
    function spend(value){budget-=JSON.stringify(value).length+2;if(budget<0)fail("journal_limit","Imported journal is too large.");}
    const issue=(code,recordId="",targetId="")=>{const key=JSON.stringify([code,recordId,targetId]);if(warnKeys.has(key))return;warnKeys.add(key);capacity(state.importWarnings,"warnings");const w={code,recordId,targetId};spend(w);state.importWarnings.push(w);};
    for(const [id,n] of records)if(n.tag==="INDI"){
      capacity(state.people,"people");
      const b=first(n,"BIRT"),d=first(n,"DEAT");
      const p=record({id,name:text(first(n,"NAME")),birthDate:val(b,"DATE"),birthPlace:text(first(b,"PLAC")),deathDate:val(d,"DATE"),notes:""},"person");
      spend(p);state.people.push(p);people.set(id,n);
    }
    state.rootId=state.people[0]?.id??null;
    const famcIndex=new Map(),eventIndex=new Map(),famsIndex=new Map(),familyMembership=new Map();
    for(const [fid,f] of records)if(f.tag==="FAM")familyMembership.set(fid,{children:new Set(vals(f,"CHIL")),parents:new Set([...vals(f,"HUSB"),...vals(f,"WIFE")])});
    // Source citations are import leads only. They never change a link's hypothesis status.
    let seq=0;
    function citation(owner,src,context){
      const id=src.value.trim(),s=records.get(id),inline=!/^@[^@\s]+@$/.test(id);
      if(id==="@VOID@")return;
      if(!inline&&s?.tag!=="SOUR"){issue("dangling_source_pointer",owner,id);return;}
      const sourceName=inline?text(src):text(first(s,"TITL"))||id;
      const page=text(first(src,"PAGE"));
      const details=["Imported GEDCOM citation; not independently reviewed.",page?"GEDCOM PAGE: "+page:"",!inline?"SOUR: "+id:""].filter(Boolean).join("\n");
      capacity(state.entries,"entries");
      const e=record({id:"ged-entry-"+(++seq),...context,sourceName,url:text(first(s,"WWW")),outcome:"planned",notes:details},"entry");
      spend(e);state.entries.push(e);
    }
    for(const [id,n] of people){
      for(const src of kids(n,"SOUR"))citation(id,src,{personId:id});
      for(const ev of n.children)if(["BIRT","CHR","ADOP","DEAT","BURI","MARR","RESI","CENS"].includes(ev.tag))
        for(const src of kids(ev,"SOUR"))citation(id,src,{personId:id,quotation:"",query:"GEDCOM "+ev.tag});
      const childFamilies=new Map(),parentFamilies=new Set(),eventFamilies=new Map();
      for(const node of kids(n,"FAMC")){
        const f=node.value.trim();if(f==="@VOID@")continue;
        if(!childFamilies.has(f))childFamilies.set(f,[]);childFamilies.get(f).push(node);
        const family=records.get(f);
        if(family?.tag!=="FAM")issue("dangling_individual_family_pointer",id,f);
        else if(!familyMembership.get(f).children.has(id)){
          const disputed=vals(node,"STAT").some(v=>v.toUpperCase()==="DISPROVEN");
          issue(disputed?"disputed_family_membership":"missing_family_reciprocal_link",id,f);
        }
      }
      for(const f of vals(n,"FAMS")){
        if(f==="@VOID@")continue;parentFamilies.add(f);
        const family=records.get(f);
        if(family?.tag!=="FAM")issue("dangling_individual_family_pointer",id,f);
        else if(!familyMembership.get(f).parents.has(id))issue("missing_family_reciprocal_link",id,f);
      }
      for(const ev of n.children)if(["BIRT","CHR","ADOP"].includes(ev.tag))for(const f of new Set(vals(ev,"FAMC"))){
        if(f==="@VOID@")continue;
        if(records.get(f)?.tag!=="FAM")issue("dangling_event_family_pointer",id,f);
        else {if(!eventFamilies.has(f))eventFamilies.set(f,[]);eventFamilies.get(f).push(ev);}
      }
      famcIndex.set(id,childFamilies);famsIndex.set(id,parentFamilies);eventIndex.set(id,eventFamilies);
    }
    const pairs=new Map();let associations=0;
    for(const [fid,f] of records)if(f.tag==="FAM"){
      const childRefs=[...new Set(vals(f,"CHIL"))];
      const parents=[];
      for(const role of ["HUSB","WIFE"])for(const id of new Set(vals(f,role)))if(id!=="@VOID@"){
        if(!people.has(id))issue("dangling_family_pointer",fid,id);
        else parents.push({id,role});
      }
      for(const cid of childRefs){
        if(cid==="@VOID@")continue;
        if(!people.has(cid)){issue("dangling_family_pointer",fid,cid);continue;}
        const child=people.get(cid),famc=famcIndex.get(cid).get(fid)||[];
        if(!famc.length)issue("missing_individual_reciprocal_link",fid,cid);
        const qual=famc.flatMap(x=>[...vals(x,"PEDI").map(v=>"PEDI: "+v),...vals(x,"STAT").map(v=>"STAT: "+v)]);
        const pedi=famc.flatMap(x=>vals(x,"PEDI").map(v=>v.toUpperCase()));
        const stat=famc.flatMap(x=>vals(x,"STAT").map(v=>v.toUpperCase()));
        let kind="unknown";
        if(stat.some(x=>["DISPROVEN","CHALLENGED"].includes(x)))kind="disputed";
        else if(pedi.length&&pedi.every(x=>x==="ADOPTED"||x==="ADOPTIVE"))kind="adoptive";
        else if(pedi.length&&pedi.every(x=>x==="FOSTER"))kind="foster";
        for(const {id:pid,role} of parents){
          if(!famsIndex.get(pid).has(fid))issue("missing_individual_reciprocal_link",fid,pid);
          if(++associations>LIMITS.links)fail("journal_limit","Too many imported relationship assertions.");
          const key=JSON.stringify([cid,pid]),note="GEDCOM "+fid+" · "+role+(qual.length?" · "+qual.join(", "):"");
          let link=pairs.get(key);
          if(!link){
            capacity(state.links,"links");
            link=record({id:"ged-link-"+(state.links.length+1),childId:cid,parentId:pid,role,kind,status:"hypothesis",notes:note},"link");
            spend(link);state.links.push(link);pairs.set(key,link);
          }else{
            spend(note);link.notes=str({notes:link.notes+"\n"+note},"notes");if(link.kind!==kind)link.kind="unknown";if(link.role!==role)link.role="mixed";
          }
          for(const src of kids(f,"SOUR"))citation(fid,src,{personId:cid,linkId:link.id});
          // A child event citation explicitly associated with this family is linked as a research lead.
          for(const ev of eventIndex.get(cid).get(fid)||[]){
            if(ev.tag==="ADOP"){
              const roles=kids(ev,"FAMC").filter(x=>x.value.trim()===fid).flatMap(x=>vals(x,"ADOP"));
              if(roles.length&&!roles.includes("BOTH")&&!roles.includes(role))continue;
            }
            for(const src of kids(ev,"SOUR"))citation(cid,src,{personId:cid,linkId:link.id,query:"GEDCOM "+ev.tag});
          }
        }
      }
    }
    // Detect cycles in O(V+E) with Kahn's algorithm, including cycles disconnected from the root.
    const next=adjacency(state.links),degree=new Map(state.people.map(p=>[p.id,0]));
    for(const l of state.links)degree.set(l.parentId,degree.get(l.parentId)+1);
    const stack=[...degree].filter(([,n])=>n===0).map(([id])=>id);let visited=0;
    while(stack.length){const id=stack.pop();visited++;for(const l of next.get(id)||[]){const n=degree.get(l.parentId)-1;degree.set(l.parentId,n);if(n===0)stack.push(l.parentId);}}
    if(visited!==state.people.length)issue("ancestry_cycle");
    return normalize(state);
  }
  function demo(){
    const s=empty();
    addPerson(s,{id:"demo-root",name:"Alex Example",birthDate:"1905",notes:"Fictional demonstration, no actual people."});
    addPerson(s,{id:"demo-parent-a",name:"Jordan Example",birthDate:"1875"});
    addPerson(s,{id:"demo-parent-b",name:"Morgan Example",birthDate:"1880"});
    addPerson(s,{id:"demo-ancestor",name:"Riley Example",birthDate:"1840"});
    addLink(s,{id:"demo-link-a",childId:"demo-root",parentId:"demo-parent-a",role:"parent 1",status:"confirmed",kind:"unknown",statusReason:"Fictional demonstration: original entry transcribed and identity checked in this made-up example."});
    addLink(s,{id:"demo-link-b",childId:"demo-root",parentId:"demo-parent-b",role:"parent 2",status:"probable",kind:"unknown"});
    addLink(s,{id:"demo-link-c",childId:"demo-parent-a",parentId:"demo-ancestor",status:"hypothesis",kind:"unknown"});
    addEntry(s,{id:"demo-entry-a",personId:"demo-root",linkId:"demo-link-a",sourceName:"Fictional birth register",archive:"Example archive",fund:"Fictional A",inventory:"1",case:"2",folio:"3",frames:"2–3",coverage:"Birth entries; fictional data",checkedDate:"2026-12-01",outcome:"positive",quotation:"Fictional record names a parent."});
    addEntry(s,{id:"demo-entry-b",personId:"demo-ancestor",sourceName:"Fictional archive catalogue",outcome:"negative",coverage:"Fictional index 1839–1842",unchecked:"Neighbouring fictional places",argumentsAgainst:"No matching index entry",nextTask:"Review the other fictional register"});
    addDocument(s,{id:"demo-doc-a",title:"Fictional birth register entry",recordType:"Birth register",sourceName:"Fictional book",archive:"Example archive",fund:"Fictional A",inventory:"1",case:"2",folio:"3",checkedDate:"2026-12-01",originalStatus:"original_reviewed",transcription:"Alex Example, parent Jordan Example (entirely invented sample).",translation:"Fictional demonstration: Alex and Jordan are named.",notes:"No actual person or archive."});
    addEvidence(s,{id:"demo-evidence-a",documentId:"demo-doc-a",personId:"demo-root",linkId:"demo-link-a",fragment:"Fictional page 3, line 2",quotation:"Alex Example, parent Jordan Example.",argumentsFor:"Fictional record names a parent.",argumentsAgainst:"Synthetic fixture, not real evidence."});
    addEvidence(s,{id:"demo-evidence-b",documentId:"demo-doc-a",personId:"demo-parent-a",fragment:"Fictional page 3, line 2",quotation:"Jordan Example"});
    const h=addHypothesis(s,{id:"demo-hypothesis-a",title:"Fictional place-name variant",personId:"demo-ancestor",claim:"Two invented place names may refer to the same fictional locality.",argumentsFor:"Similar name in the example index",argumentsAgainst:"Original map not reviewed",nextStep:"Compare the fictional parish boundary"});
    addTask(s,{id:"demo-task-a",title:"Review a fictional parish register",personId:"demo-ancestor",hypothesisId:h,priority:"normal",historicalPlace:"Example parish",period:"1839–1842",sourceName:"Fictional register",coverage:"Index pages checked",unchecked:"Original pages not checked"});
    return s;
  }
  return Object.freeze({empty,demo,normalize,fromJSON,toJSON,importGedcom,addPerson,updatePerson,removePerson,addLink,updateLink,removeLink,setRoot,addEntry,updateEntry,removeEntry,addDocument,updateDocument,removeDocument,findDuplicateDocument,addEvidence,updateEvidence,removeEvidence,basisWarnings,addTask,updateTask,removeTask,addHypothesis,updateHypothesis,removeHypothesis,createRevision,deleteRevision,restoreRevision,tree,safeURL,LIMITS,KINDS,STATUSES,OUTCOMES,ORIGINAL_STATUSES,TASK_STATUSES,TASK_PRIORITIES,HYPOTHESIS_STATUSES});
});
