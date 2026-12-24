'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const J=require('../dist/journal-core.js'),S=require('../dist/search-core.js'),P=require('../dist/privacy-core.js');
function fixture(){
 const s=J.empty();
 const c=J.addPerson(s,{id:'id-child',name:'Élodie Fiction',birthDate:'1910',birthPlace:'Fictional Église',notes:'ordinary private note'});
 const p=J.addPerson(s,{id:'id-parent',name:'Róbert Synthetic',birthDate:'1883'});
 const l=J.addLink(s,{id:'id-link',childId:c,parentId:p,notes:'Distinct parent assertion',status:'hypothesis'});
 const e=J.addEntry(s,{id:'id-entry',personId:c,linkId:l,sourceName:'Synthetic register',archive:'Archiv Test',fund:'22',folio:'4',quotation:'Unusual inscription',outcome:'negative',query:'separate research'});
 const d=J.addDocument(s,{id:'id-document',title:'Synthetic certificate',archive:'Archive Q',fund:'33',url:'https://example.invalid/private-token',originalStatus:'index_only',transcription:'Unique inscription'});
 const ev=J.addEvidence(s,{id:'id-evidence',documentId:d,linkId:l,quotation:'Separate fragment',argumentsAgainst:'Contradictory date'});
 const h=J.addHypothesis(s,{id:'id-hypothesis',title:'Possible identity',personId:c,claim:'Tentative connection',argumentsAgainst:'Different jurisdiction'});
 const t=J.addTask(s,{id:'id-task',title:'Check parish',hypothesisId:h,personId:c,historicalPlace:'Old synthetic county',coverage:'Pages A–C',unchecked:'Pages D–F',status:'blocked'});
 return {s,c,p,l,e,d,ev,h,t};
}
const ids=r=>r.results.map(x=>x.id);
const find=(s,q,opts)=>S.search(s,q,opts);
test('local search is case/accent insensitive, AND across fields, and unmodified journal',()=>{
 const {s,c}=fixture(),prior=J.toJSON(s);
 assert.ok(ids(find(s,'ELODIE eglise',{type:'people'})).includes(c));
 assert.ok(ids(find(s,'1910 fiction',{type:'people'})).includes(c));
 assert.equal(find(s,'elodie missing-term',{type:'people'}).total,0);
 assert.equal(J.toJSON(s),prior);
});
test('search covers all seven record types and their own fields',()=>{
 const {s,c,l,e,d,ev,h,t}=fixture();
 for(const [type,q,id] of [['people','église',c],['links','distinct assertion',l],['entries','unusual inscription',e],['documents','unique inscription',d],['evidence','contradictory date',ev],['tasks','old county',t],['hypotheses','tentative connection',h]]){
  const out=find(s,q,{type});assert.ok(ids(out).includes(id),type);assert.ok(out.results.every(r=>r.type===type));
 }
});
test('search returns records using associated names and IDs',()=>{
 const {s,c,l,e,ev}=fixture();
 for(const [type,id] of [['links',l],['entries',e],['evidence',ev]]){
  const result=find(s,'Elodie Fiction',{type}).results.find(r=>r.id===id);
  assert.ok(result,type);assert.ok(Array.isArray(result.matchedFields));assert.ok(result.personId===c||result.linkId===l);
 }
});
test('current-only search excludes titles and content of saved checkpoints',()=>{
 const {s,c}=fixture();J.updatePerson(s,c,{notes:'vanished-secret-only'});J.createRevision(s,{title:'checkpoint-private-token'});J.updatePerson(s,c,{notes:'replacement'});
 for(const word of ['vanished-secret-only','checkpoint-private-token']) assert.equal(find(s,word).total,0);
 assert.ok(J.toJSON(s).includes('vanished-secret-only'));
});
test('search pagination bounded, deterministic and blank query returns zero',()=>{
 const s=J.empty();
 for(let i=0;i<109;i++)J.addPerson(s,{id:'p'+i,name:'Common synthetic name '+i});
 const first=find(s,'common',{type:'people',limit:20}),second=find(s,'common',{type:'people',offset:20,limit:20});
 assert.equal(first.total,109);assert.equal(first.results.length,20);assert.equal(second.results.length,20);assert.equal(new Set([...ids(first),...ids(second)]).size,40);
 assert.deepEqual(find(s,'common',{type:'people',limit:20}),first);
 assert.ok(find(s,'common',{limit:1000}).results.length<=100);
 assert.equal(find(s,'   ').total,0);
});
test('search snippets preserve hostile literal as text and limit lengths',()=>{
 const s=J.empty(),payload='<img src=x onerror=alert(1)>';
 const id=J.addPerson(s,{name:payload,notes:'secret-target '+('Y'.repeat(7500))});
 const hit=find(s,'onerror').results[0];assert.equal(hit.id,id);assert.ok(hit.title.includes(payload)||hit.snippet.includes(payload));
 assert.ok(find(s,'secret-target').results[0].snippet.length<=300);
});
test('privacy summary and inventory omit ALL private strings including checkpoint metadata',()=>{
 const {s,c}=fixture();J.updatePerson(s,c,{notes:'vanished-private-note'});J.createRevision(s,{title:'private-checkpoint-title',notes:'private-checkpoint-note'});J.updatePerson(s,c,{notes:'current-private-note'});
 for(const output of [P.summary(s),P.inventory(s)]){
  const json=JSON.stringify(output);
  for(const term of ['Élodie','Róbert','1910','1883','ordinary private note','current-private-note','vanished-private-note','private-checkpoint-title','private-checkpoint-note','id-child','id-link','id-document','example.invalid','Synthetic register','Archive Q','Separate fragment','Tentative connection','Old synthetic county'])assert.ok(!json.includes(term),term);
 }
});
test('privacy aggregate and detailed CSV are read-only and full private JSON retains history',()=>{
 const {s,c}=fixture();J.createRevision(s,{title:'old-state'});J.updatePerson(s,c,{name:'Changed current only'});
 const before=J.toJSON(s); P.summary(s);P.inventory(s);
 for(const type of ['people','links','entries','documents','evidence','tasks','hypotheses']){const csv=P.csv(s,type);assert.equal(typeof csv,'string');assert.ok(csv.includes('\n'));}
 assert.equal(J.toJSON(s),before);assert.ok(before.includes('old-state'));assert.ok(before.includes('Élodie Fiction'));
});
test('CSV includes chosen current record only; no checkpoints or other collection',()=>{
 const {s,c}=fixture();J.createRevision(s,{title:'checkpoint-private-title'});J.updatePerson(s,c,{name:'Changed current only'});
 const csv=P.csv(s,'people');assert.match(csv,/Changed current only/);assert.match(csv,/id-child/);
 for(const privateTerm of ['checkpoint-private-title','Élodie Fiction','id-entry','id-document','Unique inscription','example.invalid'])assert.ok(!csv.includes(privateTerm),privateTerm);
 assert.throws(()=>P.csv(s,'revisions'));assert.throws(()=>P.csv(s,'__proto__'));
});
function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],field='',quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=c;}
  else if(c==='"')quoted=true;
  else if(c===','){row.push(field);field='';}
  else if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field='';}
  else field+=c;
 }
 if(field||row.length){row.push(field);rows.push(row);}return rows;
}
test('CSV quote/line break handling and spreadsheet formula neutralization',()=>{
 const s=J.empty(),danger=['=1+2',' +SUM(1)','\t-2','\n@X','\u200B=1','\uFEFF+2','\u0001@X','  -4','\u2060=1','ordinary "quoted"\nline, next'];
 danger.forEach((name,i)=>J.addPerson(s,{id:'p'+i,name}));
 const rows=parseCSV(P.csv(s,'people')),header=rows.shift(),nameColumn=header.indexOf('name');
 assert.ok(nameColumn>=0);assert.equal(rows.length,danger.length);
 for(let i=0;i<danger.length-1;i++){
  const value=rows[i][nameColumn];assert.ok(value.startsWith("'"),JSON.stringify(danger[i])+' -> '+JSON.stringify(value));assert.equal(value,"'"+danger[i]);
 }
 assert.equal(rows.at(-1)[nameColumn],danger.at(-1));
});
test('privacy aggregate count keys work on normalized v1 and v3 without user-controlled values',()=>{
 const {s,c}=fixture();J.createRevision(s,{title:'Fiction checkpoint'});J.removePerson(s,c);const inv=P.inventory(s),summary=P.summary(s);
 assert.equal(inv.checkpoints,1);assert.equal(inv.archivedPeople,2);assert.equal(inv.archivedRecords,8);assert.equal(inv.counts.people,1);
 assert.equal(summary.counts.checkpoints,1);assert.equal(summary.counts.people,1);
 assert.equal(inv.fullJsonIncludesCheckpoints,true);assert.ok(inv.warningCodes.includes('checkpoints_retain_deleted_data'));
 assert.ok(Object.values(summary.linkStatuses).every(x=>Number.isInteger(x)));
 const legacy={version:1,rootId:'x',people:[{id:'x',name:'Fiction legacy'}],links:[],entries:[],importWarnings:[]};
 assert.equal(P.summary(legacy).counts.people,1);assert.equal(P.summary(legacy).counts.documents,0);assert.equal(legacy.version,1);
});
test('search bounds query terms, rejects invalid selection, and never inspects unrecognized private fields',()=>{
 const {s,c}=fixture();s.secretHidden='not-searchable';
 s.people.find(x=>x.id===c).unrecognized='other-hidden-field';
 assert.equal(find(s,'not-searchable').total,0);assert.equal(find(s,'other-hidden-field').total,0);
 assert.throws(()=>find(s,'x'.repeat(201)));assert.throws(()=>find(s,Array.from({length:21},(_,i)=>'term'+i).join(' ')));
 assert.throws(()=>find(s,'elodie',{type:'revisions'}));assert.throws(()=>find(s,'elodie',{type:'__proto__'}));
});
test('CSV rejects oversized input without returning partial private export',()=>{
 const s=J.empty();
 // An oversized input must fail before a partial export can be returned.
 const blank={id:'p',name:'=fiction',birthDate:'',birthPlace:'',deathDate:'',notes:'X'.repeat(7900)};
 // Validate journal bounds before asserting malformed input cannot get exported.
 for(let i=0;i<2100;i++)s.people.push({...blank,id:'p-'+i});
 s.rootId=s.people[0].id;
 assert.throws(()=>P.csv(s,'people'));
});
