'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {mkdtempSync,writeFileSync,readFileSync,rmSync,mkdirSync,truncateSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {spawnSync}=require('node:child_process');
const J=require('../dist/journal-core.js');
const cli=join(__dirname,'../scripts/kompas.cjs');
const sentinel='SYNTHETIC_PRIVATE_SENTINEL';
const secretQuery='SYNTHETIC_SECRET_QUERY';
const ged='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @C@ INDI\n1 NAME '+sentinel+' /Child/\n0 @P@ INDI\n1 NAME Synthetic /Parent/\n0 TRLR\n';
const gedAfter=ged.replace('0 TRLR','0 @F@ FAM\n1 HUSB @P@\n1 CHIL @C@\n0 TRLR');
function run(args){
 const result=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',timeout:10000,maxBuffer:8*1024*1024});
 assert.ifError(result.error);return result;
}
function expectOk(args){const result=run(args);assert.equal(result.status,0,result.stderr);assert.equal(result.stderr,'');return result.stdout;}
function noSecrets(text){for(const value of [sentinel,secretQuery,'SYNTHETIC_FILE','@C@','@P@','synthetic-person-id','synthetic-parent-id','synthetic-link-id','synthetic-checkpoint-secret','example.invalid/synthetic-private','1901-04-03'])assert.ok(!text.includes(value),`unexpected private marker ${value}`);}
function expectInvalid(args){const result=run(args);assert.equal(result.status,2);noSecrets(result.stdout+result.stderr);assert.equal(result.stdout,'');return result;}
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'kompas-api-test-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'SYNTHETIC_FILE-journal.json');
 const before=join(dir,'SYNTHETIC_FILE-before.ged');
 const after=join(dir,'SYNTHETIC_FILE-after.ged');
 const legacy=join(dir,'SYNTHETIC_FILE-legacy.json');
 const state=J.empty();
 const c=J.addPerson(state,{id:'synthetic-person-id',name:sentinel,birthDate:'1901-04-03',notes:secretQuery});
 const p=J.addPerson(state,{id:'synthetic-parent-id',name:'Synthetic parent',birthDate:'1920'});
 const l=J.addLink(state,{id:'synthetic-link-id',childId:c,parentId:p,status:'hypothesis'});
 J.addEntry(state,{personId:c,linkId:l,url:'https://example.invalid/synthetic-private',sourceName:'Synthetic register',checkedDate:'2026-11-01',outcome:'negative'});
 J.createRevision(state,{title:'synthetic-checkpoint-secret'});
 const raw=J.toJSON(state);
 writeFileSync(file,raw);writeFileSync(before,ged);writeFileSync(after,gedAfter);
 const old={version:1,rootId:c,people:state.people,links:state.links,entries:state.entries,importWarnings:[]};
 writeFileSync(legacy,JSON.stringify(old));
 return {file,before,after,legacy,dir,state,raw};
}
test('public API requires locally without mutation or browser globals; module versions and API are stable',()=>{
 const api=require('../index.cjs'),pkg=require('../package.json');
 assert.equal(api.version,'1.0.0');assert.equal(api.version,pkg.version);
 assert.deepEqual(Object.keys(api).sort(),['version','audit','match','journal','researchTime','search','privacy'].sort());
 assert.ok(Object.isFrozen(api));
 assert.equal(api.audit,require('../dist/core.js'));assert.equal(api.match,require('../dist/match-core.js'));
 assert.equal(api.journal,J);assert.equal(api.researchTime,require('../dist/research-time.js'));
 assert.equal(api.search,require('../dist/search-core.js'));assert.equal(api.privacy,require('../dist/privacy-core.js'));
 assert.equal(require('..'),api,'package root resolves to public API');
 assert.equal(pkg.private,true);
 const s=api.journal.demo(),raw=api.journal.toJSON(s);
 assert.ok(api.privacy.summary(s).counts.people>0);
 api.search.search(s,'Fictional');api.researchTime.analyze(s);
 assert.equal(api.journal.toJSON(s),raw);
});
test('unified CLI help and version, invalid command/option are strict',()=>{
 assert.match(expectOk(['--help']),/audit|journal/);assert.equal(expectOk(['--version']).trim(),'1.0.0');
 for(const args of [['audit','--help'],['match','-h'],['journal','--help'],['journal','search','--help']])assert.ok(expectOk(args).length>0);
 expectInvalid(['SYNTHETIC_FILE-invalid-command']);expectInvalid(['--SYNTHETIC_FILE-invalid-option']);
});
test('unified audit maintains explicit stable-ID flag and aggregate/private detail split',t=>{
 const {before,after}=fixture(t);
 expectInvalid(['audit',before,after]);
 const summary=expectOk(['audit',before,after,'--stable-ids']);noSecrets(summary);
 assert.equal(JSON.parse(summary).summary.added,1);
 assert.match(expectOk(['audit',before,after,'--stable-ids','--details']),new RegExp(sentinel));
 assert.equal(run(['audit',before,after,'--stable-ids','--check']).status,1);
 assert.equal(run(['audit',before,before,'--stable-ids','--check']).status,0);
});
test('unified independent matching never discloses an identity candidate without explicit details',t=>{
 const {before,after}=fixture(t);
 const summary=expectOk(['match',before,after]);noSecrets(summary);assert.ok(JSON.parse(summary).summary);
 assert.match(expectOk(['match',before,after,'--details']),new RegExp(sentinel));
 assert.equal(run(['match',before,after,'--check']).status,1);
 expectInvalid(['match',before,after,'--mapping',join(__dirname,'SYNTHETIC_FILE-none.json')]);
});
test('journal validate and aggregate summary are schema-aware, non-disclosing and read-only',t=>{
 const {file,legacy,raw}=fixture(t);
 for(const source of [file,legacy]){
  const validated=expectOk(['journal','validate',source]);noSecrets(validated);assert.equal(JSON.parse(validated).schemaVersion,3);assert.equal(JSON.parse(validated).valid,true);assert.equal(JSON.parse(validated).counts.people,2);
  const summary=expectOk(['journal','summary',source]);noSecrets(summary);assert.equal(JSON.parse(summary).counts.people,2);
 }
 assert.equal(readFileSync(file,'utf8'),raw);
});
test('journal search defaults to counts only; explicit details reveal matches and bounded pages',t=>{
 const {file,raw}=fixture(t);
 const args=['journal','search',file,'--query',secretQuery,'--type','people','--limit','1','--offset','0'];
 const summary=expectOk(args);noSecrets(summary);const result=JSON.parse(summary);assert.equal(result.total,1);assert.equal(result.returned,1);assert.equal(result.limit,1);assert.equal(result.offset,0);assert.ok(!('results' in result));
 const detailed=expectOk([...args,'--details']);assert.match(detailed,new RegExp(sentinel));
 assert.equal(JSON.parse(detailed).results.length,1);
 assert.equal(readFileSync(file,'utf8'),raw);
});
test('CSV and migration gate private output behind --details, preserve data including checkpoints and statuses',t=>{
 const {file,legacy,raw,state}=fixture(t);
 expectInvalid(['journal','csv',file,'--type','people']);
 expectInvalid(['journal','migrate',file]);
 const csv=expectOk(['journal','csv',file,'--type','people','--details']);
 assert.match(csv,new RegExp(sentinel));assert.doesNotMatch(csv,/synthetic-checkpoint-secret/);
 const migratedText=expectOk(['journal','migrate',file,'--details']);
 // Do not add a trailing separator: a journal at the 16M-code-unit cap must remain re-readable.
 assert.equal(migratedText,J.toJSON(state));
 const migrated=J.fromJSON(migratedText);assert.deepEqual(migrated,J.normalize(state));
 const old=J.fromJSON(expectOk(['journal','migrate',legacy,'--details']));assert.equal(old.version,3);assert.equal(old.links[0].status,'hypothesis');
 assert.equal(readFileSync(file,'utf8'),raw);
});
test('timeline is aggregate by default, details expose dated assertions and warnings only on opt-in',t=>{
 const {file,raw,state}=fixture(t);const agg=expectOk(['journal','timeline',file]);noSecrets(agg);
 assert.deepEqual(Object.keys(JSON.parse(agg)).sort(),['note','summary']);
 assert.deepEqual(JSON.parse(agg).summary,require('../dist/research-time.js').analyze(state).summary);
 const fixed=JSON.parse(agg).summary;assert.deepEqual(Object.keys(fixed).sort(),['historicalEvents','researchChecks','unknownDateEvents','issues','tasks','outcomes'].sort());
 assert.ok(Object.values(fixed.tasks).every(Number.isInteger));assert.ok(Object.values(fixed.outcomes).every(Number.isInteger));
 const detail=expectOk(['journal','timeline',file,'--details']);assert.match(detail,new RegExp(sentinel));assert.match(detail,/1901-04-03/);
 assert.equal(readFileSync(file,'utf8'),raw);
});
test('strict journal options and invalid UTF-8/schema never echo input, query or path',t=>{
 const {file,dir}=fixture(t);
 for(const args of [
 ['journal','validate',file,'--details'],['journal','summary',file,'--query',secretQuery],['journal','search',file],
 ['journal','search',file,'--query',secretQuery,'--type','__proto__'],['journal','search',file,'--query',secretQuery,'--limit','NaN'],
 ['journal','search',file,'--query',secretQuery,'--offset','-1'],['journal','search',file,'--query',secretQuery,'--offset','110001'],['journal','search',file,'--query',secretQuery,'--limit','101'],['journal','csv',file,'--type','revisions','--details'],
 ['journal','validate',file,file],['journal','search',file,'--query',secretQuery,'--query','another'],['journal','search',file,'--query',secretQuery,'--details','--details'],['journal','SYNTHETIC_FILE-invalid',file]
 ])expectInvalid(args);
 const wrong=join(dir,'SYNTHETIC_FILE-invalid.json');
 writeFileSync(wrong,Buffer.from([0xff,0xfe,0x80]));expectInvalid(['journal','validate',wrong]);
 writeFileSync(wrong,'{"version":99,"secret":"'+sentinel+'"}');expectInvalid(['journal','validate',wrong]);
 writeFileSync(wrong,'{'+sentinel);expectInvalid(['journal','summary',wrong]);
 mkdirSync(join(dir,'SYNTHETIC_FILE-directory'));expectInvalid(['journal','validate',join(dir,'SYNTHETIC_FILE-directory')]);
 expectInvalid(['journal','validate',join(dir,'SYNTHETIC_FILE-missing')]);
 const oversize=join(dir,'SYNTHETIC_FILE-oversize');writeFileSync(oversize,'{}');truncateSync(oversize,64*1024*1024+1);expectInvalid(['journal','validate',oversize]);
 truncateSync(oversize,20*1024*1024+1);expectInvalid(['journal','import-gedcom',oversize,'--details']);
});

test('GEDCOM import is explicit, preserves recorded hypothesis and never changes source bytes',t=>{
 const {after}=fixture(t),raw=readFileSync(after,'utf8');
 expectInvalid(['journal','import-gedcom',after]);
 const imported=J.fromJSON(expectOk(['journal','import-gedcom',after,'--details']));
 assert.equal(imported.version,3);assert.equal(imported.people.length,2);assert.equal(imported.links.length,1);
 assert.equal(imported.links[0].status,'hypothesis');assert.equal(readFileSync(after,'utf8'),raw);
});
