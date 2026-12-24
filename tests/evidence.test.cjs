'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const J=require('../dist/journal-core.js');
const find=(list,id)=>list.find(x=>x.id===id);
function basic(){
 const s=J.empty(),c=J.addPerson(s,{id:'c',name:'Fictional Child'}),p=J.addPerson(s,{id:'p',name:'Fictional Parent'}),q=J.addPerson(s,{id:'q',name:'Fictional Other'});
 const l=J.addLink(s,{id:'l',childId:c,parentId:p,role:'parent role',kind:'unknown',notes:'Legacy claim'});
 return {s,c,p,q,l};
}
function doc(s,patch={}){return J.addDocument(s,{title:'Fictional parish record',archive:'Example Archive',fund:'A',inventory:'1',case:'2',folio:'3',sourceName:'Synthetic catalog',url:'https://example.org/records/3',...patch})}
function legacy(){
 return {version:1,rootId:'c',people:[{id:'c',name:'Fiction Child',birthDate:'1900',birthPlace:'Fictional Place',deathDate:'',notes:'Old notes'},{id:'p',name:'Fiction Parent',birthDate:'1870',birthPlace:'',deathDate:'',notes:''}],
 links:[{id:'l',childId:'c',parentId:'p',role:'parent',kind:'unknown',status:'confirmed',notes:'Old confirmation'}],
 entries:[{id:'e',personId:'c',linkId:'l',sourceName:'Old source',url:'https://example.org/old',archive:'Archive',fund:'F',inventory:'I',case:'C',folio:'9',frames:'5–9',coverage:'Index checked',unchecked:'Other files',checkedDate:'2026-12-24',outcome:'negative',quotation:'No match',notes:'Old entry',argumentsFor:'',argumentsAgainst:'No result',nextTask:'Review register',query:'Fiction variant'}],importWarnings:[{code:'warning',recordId:'c',targetId:'p'}]};
}
test('v1 migration preserves legacy people, statuses, notes, evidence log and warnings exactly',()=>{
 const old=legacy(),frozen=JSON.stringify(old),s=J.fromJSON(frozen);
 assert.equal(JSON.stringify(old),frozen);
 assert.equal(s.version,3);assert.equal(s.rootId,old.rootId);
 assert.deepEqual(s.people,old.people);assert.deepEqual(s.entries,old.entries);assert.deepEqual(s.importWarnings,old.importWarnings);
 assert.deepEqual(s.links,[{...old.links[0],statusReason:''}]);assert.deepEqual(s.documents,[]);assert.deepEqual(s.evidence,[]);
 assert.ok(J.basisWarnings(s,'l').length,'legacy confirmation needs transparent manual review');
 assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
});
test('document library CRUD stores full archival metadata, original review status and transcription',()=>{
 const {s}=basic();
 const fields={title:'Synthetic record',recordType:'birth',sourceName:'Fictional catalog',url:'https://example.org/record',archive:'Example Archive',fund:'F',inventory:'I',case:'C',folio:'9',originalStatus:'original_reviewed',checkedDate:'2026-12-24',transcription:'Original fictional text',translation:'Translated fictional text',notes:'Manual notes'};
 const id=J.addDocument(s,fields),item=find(s.documents,id);
 for(const [k,v] of Object.entries(fields))assert.equal(item[k],v,k);
 J.updateDocument(s,id,{notes:'Edited notes'});
 assert.equal(find(s.documents,id).notes,'Edited notes');
 assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
 J.removeDocument(s,id);assert.equal(s.documents.length,0);
});
test('document dedup recognizes an exact archival reference or URL plus title, without overwriting',()=>{
 const {s}=basic();const id=doc(s);
 const before=J.toJSON(s),a={title:'Fictional parish record',archive:'Example Archive',fund:'A',inventory:'1',case:'2',folio:'3',notes:'Do not overwrite'};
 const b={title:'Fictional parish record',url:'https://example.org/records/3'};
 for(const input of [a,b]){
   assert.equal(J.findDuplicateDocument(s,input)?.id,id);
   assert.throws(()=>J.addDocument(s,input),e=>e.code==='duplicate_document');
   assert.equal(J.toJSON(s),before);
 }
 assert.equal(J.findDuplicateDocument(s,{title:'Fictional parish record'}),null,'mere title is not reliable identity');
 const other=J.addDocument(s,{title:'Fictional parish record'});
 assert.notEqual(other,id);
});
test('one document may support multiple separate contexts without confusing distinct fragments',()=>{
 const {s,c,p,q,l}=basic(),d=doc(s);
 const fields={fragment:'Line 2',quotation:'Fictional parent named',argumentsFor:'Matching age',argumentsAgainst:'Unreadable place',frames:'5–6',coverage:'First paragraph',unchecked:'Last page',notes:'No automatic interpretation'};
 const a=J.addEvidence(s,{documentId:d,personId:c,linkId:l,...fields});
 const b=J.addEvidence(s,{documentId:d,personId:q,fragment:'Line 8',quotation:'Different fictional person'});
 assert.equal(s.documents.length,1);assert.equal(s.evidence.length,2);
 for(const [k,v] of Object.entries(fields))assert.equal(find(s.evidence,a)[k],v,k);
 assert.equal(find(s.evidence,b).quotation,'Different fictional person');
 J.updateEvidence(s,a,{quotation:'Re-read line'});assert.equal(find(s.evidence,b).quotation,'Different fictional person');
 assert.equal(find(s.links,l).status,'hypothesis','attaching source is not proof');
 assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
});
test('invalid attachment references and unrelated contexts reject atomically',()=>{
 const {s,c,q,l}=basic(),d=doc(s);
 const old=J.toJSON(s);
 for(const input of [{documentId:'notfound',personId:c},{documentId:d},{documentId:d,personId:'missing'},{documentId:d,linkId:'missing'},{documentId:d,personId:q,linkId:l}])
   {assert.throws(()=>J.addEvidence(s,input));assert.equal(J.toJSON(s),old);}
 const e=J.addEvidence(s,{documentId:d,linkId:l});
 const valid=J.toJSON(s);assert.throws(()=>J.updateEvidence(s,e,{personId:q}));assert.equal(J.toJSON(s),valid);
 const bad=JSON.parse(valid);bad.evidence[0].documentId='missing';assert.throws(()=>J.normalize(bad));
});
test('deleting a document removes its attachments only, never relationships, people or legacy logs',()=>{
 const {s,c,p,l}=basic();const d=doc(s),d2=doc(s,{title:'Other file',url:'https://example.org/other',folio:'8'});
 J.addEvidence(s,{documentId:d,linkId:l});J.addEvidence(s,{documentId:d,personId:p});const keep=J.addEvidence(s,{documentId:d2,personId:c});
 const entry=J.addEntry(s,{linkId:l,sourceName:'Original research log'});
 J.removeDocument(s,d);
 assert.equal(s.people.length,3);assert.ok(find(s.links,l));assert.ok(find(s.entries,entry));assert.ok(find(s.documents,d2));assert.ok(find(s.evidence,keep));
 assert.equal(s.evidence.length,1);
});
test('removing person or link detaches evidence but retains all documents',()=>{
 const {s,c,p,q,l}=basic(),d=doc(s);
 J.addEvidence(s,{documentId:d,linkId:l});const keep=J.addEvidence(s,{documentId:d,personId:q});
 J.addEvidence(s,{documentId:d,personId:p});
 J.removeLink(s,l);
 assert.equal(s.evidence.length,2);assert.ok(find(s.documents,d));J.removePerson(s,p);
 assert.equal(s.evidence.length,1);assert.ok(find(s.evidence,keep));assert.ok(find(s.documents,d));
});
test('relation endpoint edits with attached document evidence cannot silently relocate the proof',()=>{
 const {s,l,q}=basic(),d=doc(s);J.addEvidence(s,{documentId:d,linkId:l,quotation:'Original pair'});
 const before=J.toJSON(s);assert.throws(()=>J.updateLink(s,l,{parentId:q}));assert.equal(J.toJSON(s),before);
});
test('new manually confirmed claims require explicit reasoning but old confirmation is preserved',()=>{
 const {s,c,q,l}=basic(),before=J.toJSON(s);
 assert.throws(()=>J.updateLink(s,l,{status:'confirmed'}),e=>e.code==='status_reason_required');
 assert.equal(J.toJSON(s),before);
 assert.throws(()=>J.addLink(s,{childId:c,parentId:q,status:'confirmed',statusReason:'  '}),e=>e.code==='status_reason_required');
 J.updateLink(s,l,{status:'confirmed',statusReason:'Manually reviewed fictional record'});
 assert.equal(find(s.links,l).status,'confirmed');assert.ok(J.basisWarnings(s,l).length,'no attached original must remain visible');
 const migrated=J.normalize(legacy());J.updateLink(migrated,'l',{notes:'Additional legacy note'});
 assert.equal(migrated.links[0].status,'confirmed');assert.equal(migrated.links[0].statusReason,'');
});
test('presence of reviewed original and specific excerpt is a basis warning, not automated proof',()=>{
 const {s,l,c}=basic(),d=doc(s,{originalStatus:'index_only'});
 J.updateLink(s,l,{status:'confirmed',statusReason:'User interpretation of document'});J.addEvidence(s,{documentId:d,linkId:l,personId:c,quotation:'Synthetic excerpt'});
 const earlier=J.basisWarnings(s,l);assert.ok(earlier.length);
 J.updateDocument(s,d,{originalStatus:'original_reviewed'});
 const later=J.basisWarnings(s,l);assert.ok(later.length<=earlier.length,'reviewed original should not add warning');
 assert.equal(find(s.links,l).status,'confirmed');
 J.updateLink(s,l,{status:'probable'});assert.equal(find(s.links,l).status,'probable','review status does not override user decision');
});
test('untrusted metadata is stored as plain text, unsafe URL cannot be opened, oversized values fail',()=>{
 const {s,c}=basic();
 const hostile='<img src=x onerror=alert(1)> & </script>';
 const d=doc(s,{title:hostile,url:'javascript:alert(1)',notes:hostile});
 const eid=J.addEvidence(s,{documentId:d,personId:c,quotation:hostile});
 const restored=J.fromJSON(J.toJSON(s));assert.equal(find(restored.documents,d).title,hostile);assert.equal(J.safeURL(find(restored.documents,d).url),null);assert.equal(find(restored.evidence,eid).quotation,hostile);
 assert.throws(()=>J.addDocument(s,{title:'x'.repeat(9000)}));
 assert.throws(()=>J.addDocument(s,{title:'Fictional wrong enum',originalStatus:'AI_PROVED'}));
});
test('updating or importing duplicate documents is rejected without silently merging attachments',()=>{
 const {s,c}=basic(),d=doc(s),other=doc(s,{title:'Another fictional item',folio:'8',url:'https://example.org/8'});
 J.addEvidence(s,{documentId:other,personId:c,quotation:'Separate item'});
 const old=J.toJSON(s);
 assert.throws(()=>J.updateDocument(s,other,{title:'Fictional parish record',folio:'3',url:'https://example.org/records/3'}),e=>e.code==='duplicate_document');
 assert.equal(J.toJSON(s),old);
 const duplicate=JSON.parse(old);duplicate.documents.push({...find(s.documents,d),id:'dupe'});
 assert.throws(()=>J.normalize(duplicate),e=>e.code==='duplicate_document');
});
test('confirmation missing a specific excerpt remains a warning; mere document review is not sufficient',()=>{
 const {s,l}=basic(),d=doc(s,{originalStatus:'original_reviewed'});
 J.updateLink(s,l,{status:'confirmed',statusReason:'Manual conclusion'});
 const e=J.addEvidence(s,{documentId:d,linkId:l,notes:'Review commentary, but no citation'});
 assert.ok(J.basisWarnings(s,l).includes('missing_specific_excerpt'));
 J.updateEvidence(s,e,{quotation:'A specific fictional record fragment'});
 assert.ok(!J.basisWarnings(s,l).includes('missing_specific_excerpt'));
 J.removeEvidence(s,e);assert.ok(J.basisWarnings(s,l).includes('missing_linked_document'));
 assert.equal(find(s.links,l).status,'confirmed');
});
test('version 2 and 3 missing evidence arrays or dangling document attachments are rejected',()=>{
 const s=J.empty();assert.equal(s.version,3);
 for(const version of [2,3])for(const field of ['documents','evidence']){
   const bad=JSON.parse(J.toJSON(s));bad.version=version;if(version===2){delete bad.tasks;delete bad.hypotheses;delete bad.revisions;}delete bad[field];assert.throws(()=>J.normalize(bad));
 }
 const bad=JSON.parse(J.toJSON(s));bad.documents.push({id:'d',title:'Fictional record'});bad.evidence.push({id:'ev',documentId:'d',personId:'nonexistent'});assert.throws(()=>J.normalize(bad));
});
