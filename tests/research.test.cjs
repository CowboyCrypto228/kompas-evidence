'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const J=require('../dist/journal-core.js'),T=require('../dist/research-time.js');
const get=(a,id)=>a.find(x=>x.id===id);
function fixture(){
 const s=J.empty();
 const c=J.addPerson(s,{id:'c',name:'Fictional Child',birthDate:'12 JAN 1900',deathDate:'1980',birthPlace:'Fictional parish'});
 const p=J.addPerson(s,{id:'p',name:'Fictional Parent',birthDate:'1870',deathDate:'1945'});
 const q=J.addPerson(s,{id:'q',name:'Unrelated Fiction'});
 const l=J.addLink(s,{id:'l',childId:c,parentId:p,kind:'biological'});
 return {s,c,p,q,l};
}
const task=(s,x={})=>J.addTask(s,{title:'Review fictional church book',...x});
const hyp=(s,x={})=>J.addHypothesis(s,{title:'Check possible fictional identity',...x});
const atomic=(s,fn)=>{const before=J.toJSON(s);assert.throws(fn);assert.equal(J.toJSON(s),before);};
test('v1/v2 migration preserves every original record, with new research arrays empty',()=>{
 const {s,l}=fixture();J.addEntry(s,{linkId:l,sourceName:'Fictional entry',outcome:'negative',coverage:'Images 1–4'});J.addDocument(s,{title:'Fictional document',archive:'Archive'});
 const legacy=J.normalize(s);
 for(const version of [1,2]){
  const d=JSON.parse(JSON.stringify(legacy));d.version=version;delete d.tasks;delete d.hypotheses;delete d.revisions;
  if(version===1){delete d.documents;delete d.evidence;delete d.links[0].statusReason}
  const before=JSON.stringify(d),out=J.fromJSON(before);
  assert.equal(out.version,3);assert.deepEqual(out.people,d.people);assert.deepEqual(out.entries,d.entries);assert.deepEqual(out.importWarnings,d.importWarnings);
  assert.deepEqual(out.links,legacy.links);assert.deepEqual(out.documents,version===2?d.documents:[]);assert.deepEqual(out.evidence,[]);
  for(const k of ['tasks','hypotheses','revisions'])assert.deepEqual(out[k],[]);
  assert.equal(JSON.stringify(d),before);assert.deepEqual(J.fromJSON(J.toJSON(out)),out);
 }
});
test('task accepts unassigned planning and records exact coverage and historical location',()=>{
 const {s,c,l}=fixture();const free=task(s),h=hyp(s,{personId:c,linkId:l});
 const data={title:'Unexamined register',personId:c,linkId:l,hypothesisId:h,status:'blocked',priority:'high',modernPlace:'Fiction',historicalPlace:'Old Fiction',jurisdiction:'Old District',parish:'Example Parish',period:'1890–1910',sourceName:'Archive catalogue',coverage:'Pages 1–8',unchecked:'Pages 9–20',blockedReason:'Access unavailable',notes:'No record claim'};
 const id=J.addTask(s,data);
 assert.ok(get(s.tasks,free));for(const [k,v] of Object.entries(data))assert.equal(get(s.tasks,id)[k],v,k);
 J.updateTask(s,id,{status:'done',notes:'Reviewed only stated pages'});assert.equal(get(s.tasks,id).status,'done');
 assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
 J.removeTask(s,id);assert.equal(s.tasks.length,1);assert.ok(get(s.hypotheses,h));
});
test('hypothesis stays separate and status changes never modify people or relationship assertions',()=>{
 const {s,c,l}=fixture(),edges=JSON.stringify(s.links),people=JSON.stringify(s.people);
 const fields={title:'Possible identification',personId:c,linkId:l,claim:'Fictional possibility',status:'open',argumentsFor:'Name resembles',argumentsAgainst:'Birth years differ',nextStep:'Read the original document',notes:'No proof'};
 const h=J.addHypothesis(s,fields);for(const [k,v] of Object.entries(fields))assert.equal(get(s.hypotheses,h)[k],v,k);
 J.updateHypothesis(s,h,{status:'supported'});assert.equal(get(s.hypotheses,h).status,'supported');
 J.updateHypothesis(s,h,{status:'resolved'});assert.equal(JSON.stringify(s.links),edges);assert.equal(JSON.stringify(s.people),people);
 assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
});
test('invalid task/hypothesis references, status, priority or empty titles reject atomically',()=>{
 const {s,c,q,l}=fixture();for(const fields of [{title:' '},{personId:'missing'},{linkId:'missing'},{personId:q,linkId:l},{hypothesisId:'missing'},{priority:'urgent'},{status:'fake'}])atomic(s,()=>task(s,fields));
 for(const fields of [{title:' '},{personId:'missing'},{linkId:'missing'},{personId:q,linkId:l},{status:'confirmed'}])atomic(s,()=>hyp(s,fields));
 const h=hyp(s,{personId:c,linkId:l}),t=task(s,{personId:c,linkId:l,hypothesisId:h});
 atomic(s,()=>J.updateTask(s,t,{personId:q}));atomic(s,()=>J.updateHypothesis(s,h,{linkId:'fake'}));
});
test('deleting a link/person detaches research references without discarding planning or findings',()=>{
 const {s,c,p,l}=fixture(),h=hyp(s,{personId:c,linkId:l,claim:'Unfinished investigation'}),t=task(s,{personId:p,linkId:l,hypothesisId:h,notes:'Keep me',coverage:'Checked some pages'});
 J.removeLink(s,l);assert.ok(get(s.tasks,t));assert.ok(get(s.hypotheses,h));assert.equal(get(s.tasks,t).linkId,'');assert.equal(get(s.hypotheses,h).linkId,'');assert.equal(get(s.tasks,t).notes,'Keep me');
 J.removePerson(s,p);assert.equal(get(s.tasks,t).personId,'');assert.equal(get(s.tasks,t).coverage,'Checked some pages');
 J.removePerson(s,c);assert.equal(get(s.hypotheses,h).personId,'');assert.equal(get(s.hypotheses,h).claim,'Unfinished investigation');
 J.removeHypothesis(s,h);assert.equal(get(s.tasks,t).hypothesisId,'');assert.ok(get(s.tasks,t));assert.doesNotThrow(()=>J.normalize(s));
});
test('manual revision captures isolated snapshot, restores all research content and preserves checkpoints',()=>{
 const {s,c,l}=fixture(),t=task(s,{personId:c,linkId:l,notes:'Checkpoint note'});const h=hyp(s,{personId:c});const d=J.addDocument(s,{title:'Fiction document'});J.addEvidence(s,{documentId:d,linkId:l});
 const first=J.createRevision(s,{title:'Before edit',notes:'Explicit checkpoint'}),stored=get(s.revisions,first);
 assert.equal(stored.title,'Before edit');assert.equal(stored.notes,'Explicit checkpoint');assert.ok(stored.createdAt);assert.deepEqual(stored.snapshot.revisions??[],[]);assert.equal(stored.snapshot.tasks[0].notes,'Checkpoint note');
 J.updatePerson(s,c,{name:'Changed fictional name'});J.removeTask(s,t);J.removeHypothesis(s,h);J.removeDocument(s,d);
 const second=J.createRevision(s,{title:'After edit'});assert.equal(s.revisions.length,2);assert.deepEqual(get(s.revisions,second).snapshot.revisions??[],[]);
 const out=J.restoreRevision(s,first)||s;
 assert.equal(out.people[0].name,'Fictional Child');assert.ok(get(out.tasks,t));assert.ok(get(out.hypotheses,h));assert.ok(get(out.documents,d));assert.equal(out.revisions.length,2);
 assert.equal(out.revisions[0].snapshot.tasks[0].notes,'Checkpoint note');J.updateTask(out,t,{notes:'Current edit'});assert.equal(get(out.revisions,first).snapshot.tasks[0].notes,'Checkpoint note');
 J.deleteRevision(out,first);assert.equal(out.revisions.length,1);assert.ok(get(out.revisions,second));assert.deepEqual(J.fromJSON(J.toJSON(out)),J.normalize(out));
});
test('revision limit, missing id, recursive snapshots and duplicate IDs fail safely',()=>{
 const {s}=fixture();for(let i=0;i<5;i++)J.createRevision(s,{title:'Revision '+i});assert.equal(s.revisions.length,5);atomic(s,()=>J.createRevision(s,{title:'Overflow'}));atomic(s,()=>J.restoreRevision(s,'missing'));atomic(s,()=>J.deleteRevision(s,'missing'));
 const d=JSON.parse(J.toJSON(s));d.revisions[0].snapshot.revisions=[d.revisions[1]];assert.throws(()=>J.normalize(d));
 const duplicate=JSON.parse(J.toJSON(s));duplicate.revisions[1].id=duplicate.revisions[0].id;assert.throws(()=>J.normalize(duplicate));
});
test('stored checkpoint retains previously deleted private record until checkpoint explicitly deleted',()=>{
 const {s,c}=fixture();const id=J.createRevision(s,{title:'Contains old record'});J.removePerson(s,c);assert.ok(get(s.revisions,id).snapshot.people.find(p=>p.id===c));J.deleteRevision(s,id);assert.equal(s.revisions.length,0);assert.ok(!J.toJSON(s).includes('Fictional Child'));
});
test('literal hostile research text survives JSON without becoming code or links',()=>{
 const {s}=fixture();const title='<img src=x onerror=alert(1)>',notes='javascript:alert(2)';const t=task(s,{title,notes});const h=hyp(s,{title,claim:notes});const r=J.fromJSON(J.toJSON(s));assert.equal(get(r.tasks,t).title,title);assert.equal(get(r.hypotheses,h).claim,notes);assert.ok(!J.safeURL(notes));
});
test('chronology separates historical events from later research checks',()=>{
 const {s,c,l}=fixture();J.addEntry(s,{personId:c,linkId:l,checkedDate:'2026-12-24',sourceName:'Fictional index',outcome:'negative'});J.addDocument(s,{title:'Fictional scan',checkedDate:'2026-12-23'});
 const r=T.analyze(s);assert.ok(r.events.some(e=>e.kind==='birth'&&e.personId===c&&e.year===1900));assert.ok(r.events.some(e=>e.kind==='death'));assert.ok(r.events.some(e=>e.kind==='research_check'&&e.year===2026));assert.ok(r.events.some(e=>e.kind==='document_check'));assert.ok(Array.isArray(r.issues));assert.equal(r.issues.length,0);
});
test('chronology never turns ranges, approximate or impossible dates into certain calendar years',()=>{
 const {s}=fixture();for(const [i,date] of ['ABT 1900','BET 1880 AND 1890','CAL 1900','1901-02-29','31 FEB 1900','@#DJULIAN@ 1900','unknown'].entries())J.addPerson(s,{id:'uncertain'+i,name:'Uncertain Fiction'+i,birthDate:date});
 const data=T.analyze(s);for(const ev of data.events.filter(x=>String(x.personId).startsWith('uncertain')))assert.equal(ev.year,null,ev.date);
});
test('chronological contradictions flag review reasons, not status upgrades or proofs',()=>{
 const s=J.empty();const c=J.addPerson(s,{id:'c',name:'Fictional Child',birthDate:'1900',deathDate:'1890'}),p=J.addPerson(s,{id:'p',name:'Fictional Parent',birthDate:'1910'}),q=J.addPerson(s,{id:'q',name:'Fictional Parent 2',birthDate:'1850',deathDate:'1890'});const a=J.addLink(s,{childId:c,parentId:p,kind:'unknown'}),b=J.addLink(s,{childId:c,parentId:q,kind:'biological'});const prior=J.toJSON(s),out=T.analyze(s);
 assert.ok(out.issues.some(x=>x.personId===c&&!x.linkId));assert.ok(out.issues.some(x=>x.linkId===a));assert.ok(out.issues.some(x=>x.linkId===b));assert.equal(J.toJSON(s),prior);
});
test('retargeting a relationship cannot silently move an attached research plan',()=>{
 const {s,c,q,l}=fixture();const t=task(s,{linkId:l,notes:'Original plan'});atomic(s,()=>J.updateLink(s,l,{parentId:q}));J.removeTask(s,t);
 const h=hyp(s,{linkId:l,personId:c,claim:'Original hypothesis'});atomic(s,()=>J.updateLink(s,l,{parentId:q}));J.removeHypothesis(s,h);J.updateLink(s,l,{parentId:q});assert.equal(get(s.links,l).parentId,q);
});
test('partial-date overlap is not a contradiction and valid Gregorian leap day is accepted',()=>{
 const s=J.empty(),p=J.addPerson(s,{name:'Fictional date',birthDate:'1900',deathDate:'1900-01-01'});
 assert.equal(T.parseDate('1900-02-29'),null);assert.deepEqual(T.parseDate('2000-02-29'),{year:2000,month:2,day:29});
 assert.equal(T.analyze(s).issues.length,0);J.updatePerson(s,p,{birthDate:'1900-02'});assert.equal(T.analyze(s).issues[0].code,'death_before_birth');
});
test('timeline selected scope counts recorded task outcomes and deduplicates shared documents',()=>{
 const {s,c,q,l}=fixture();task(s,{personId:c,status:'blocked'});task(s,{personId:q,status:'done'});J.addEntry(s,{personId:c,outcome:'negative',checkedDate:'2026-12-23'});J.addEntry(s,{personId:q,outcome:'positive',checkedDate:'2026-12-24'});const d=J.addDocument(s,{title:'Fictional shared image',checkedDate:'2026-12-24'});J.addEvidence(s,{documentId:d,linkId:l});J.addEvidence(s,{documentId:d,personId:q});
 const r=T.analyze(s,c);assert.equal(r.summary.tasks.blocked,1);assert.equal(r.summary.tasks.done,0);assert.equal(r.summary.outcomes.negative,1);assert.equal(r.summary.outcomes.positive,0);assert.equal(r.events.filter(x=>x.kind==='document_check').length,1);assert.equal(T.analyze(s).events.filter(x=>x.kind==='document_check').length,1);
});
test('old person mutations cannot exceed total JSON budget after a checkpoint exists',()=>{
 const s=J.empty(),first=J.addPerson(s,{id:'first',name:'Fictional record'});J.createRevision(s,{title:'Small checkpoint'});
 // Construct an intentionally near-limit valid fixture without repeated expensive mutations.
 const blank={id:'padding',name:'',birthDate:'',birthPlace:'',deathDate:'',notes:'X'.repeat(J.LIMITS.text)};
 const cap=J.LIMITS.json,base=JSON.stringify(s).length,per=JSON.stringify({...blank,id:'padding-9999'}).length+1;
 const count=Math.floor((cap-base-3000)/per);
 for(let i=0;i<count;i++)s.people.push({...blank,id:'padding-'+i.toString().padStart(4,'0')});
 const length=JSON.stringify(s).length;const remaining=cap-length;
 if(remaining>4000){const extra={...blank,id:'padding-tail',notes:'X'.repeat(Math.min(J.LIMITS.text,remaining-1000))};s.people.push(extra);}
 assert.ok(JSON.stringify(s).length<=cap);
 const before=JSON.stringify(s);assert.throws(()=>J.updatePerson(s,first,{notes:'Y'.repeat(J.LIMITS.text),birthPlace:'Z'.repeat(J.LIMITS.text)}));assert.equal(JSON.stringify(s),before);
});
