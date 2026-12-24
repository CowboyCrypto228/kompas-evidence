'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../dist/match-core.js');
function make(persons,families=[]){
 const lines=['0 HEAD','1 GEDC','2 VERS 7.0'];
 for(const p of persons){
   lines.push('0 '+p.id+' INDI');
   if(p.name)lines.push('1 NAME '+p.name);
   if(p.uid)lines.push('1 UID '+p.uid);
   if(p.date||p.place){lines.push('1 BIRT');if(p.date)lines.push('2 DATE '+p.date);if(p.place)lines.push('2 PLAC '+p.place);}
   for(const f of families){if(f.kids.includes(p.id))lines.push('1 FAMC '+f.id);if(f.parents.includes(p.id))lines.push('1 FAMS '+f.id);}
 }
 for(const f of families){lines.push('0 '+f.id+' FAM');f.parents.forEach((p,i)=>lines.push('1 '+(i===0?'HUSB':'WIFE')+' '+p));for(const id of f.kids)lines.push('1 CHIL '+id);}
 lines.push('0 TRLR');return lines.join('\n')+'\n';
}
const mapping=(b,a)=>({beforeId:b,afterId:a});
const row=(r,id)=>r.suggestions.find(x=>x.beforeId===id);
const candidates=(r,id)=>row(r,id)?.candidates||[];
const candidate=(r,id,afterId)=>candidates(r,id).find(x=>x.afterId===afterId);
function fixture(){
 const bp=[{id:'@C@',name:'Fictional /Child/',date:'12 JAN 1900',place:'Example Place'},{id:'@P@',name:'Fictional /Parent/',date:'1870',place:'Example Place'},{id:'@Q@',name:'Fictional /Other/',date:'1874'},{id:'@U@',name:'Unmatched /Before/',date:'1840'}];
 const ap=[{...bp[0],id:'@A10@'},{...bp[1],id:'@A20@'},{...bp[2],id:'@A30@'},{id:'@N@',name:'Unmatched /After/',date:'1842'}];
 const bf=[{id:'@F1@',parents:['@P@','@Q@'],kids:['@C@']},{id:'@F2@',parents:['@U@'],kids:['@P@']}];
 const af=[{id:'@XF@',parents:['@A20@'],kids:['@A10@']},{id:'@YF@',parents:['@A30@','@N@'],kids:['@A20@']}];
 const before=make(bp,bf),after=make(ap,af),result=M.analyze(before,after),pairs=[mapping('@C@','@A10@'),mapping('@P@','@A20@'),mapping('@Q@','@A30@')];
 return {before,after,result,pairs};
}
test('independent xref renumbering yields explained candidates, not automatic identity mapping',()=>{
 const {result}=fixture();
 assert.equal(result.beforePeople.length,4);assert.equal(result.afterPeople.length,4);
 assert.ok(candidate(result,'@C@','@A10@'),'same synthetic person suggested despite renamed ID');
 const c=candidate(result,'@C@','@A10@');
 assert.equal(typeof c.score,'number');assert.ok(Number.isFinite(c.score));
 assert.ok(c.factors.length>0,'score is explainable, not a black box');
 for(const f of c.factors){assert.equal(typeof f.code,'string');assert.equal(typeof f.weight,'number');}
 assert.equal(result.beforeEdges.length,3);assert.equal(result.afterEdges.length,3);
 const report=M.auditConfirmed(result,[]);
 assert.equal(report.summary.confirmed,0);
 assert.equal(report.summary.added,0);assert.equal(report.summary.removed,0);assert.equal(report.summary.retained,0);
 assert.equal(report.summary.excludedBefore,3);assert.equal(report.summary.excludedAfter,3);
 assert.equal(report.rows.length,0);
});
test('matched subset reports retained, added, removed and exclusions without inventing unmatched edges',()=>{
 const {result,pairs}=fixture(),report=M.auditConfirmed(result,pairs),s=report.summary;
 assert.equal(s.confirmed,3);assert.equal(s.added,1);assert.equal(s.removed,1);assert.equal(s.retained,1);
 assert.equal(s.excludedBefore,1);assert.equal(s.excludedAfter,1);
 assert.equal(report.rows.length,3);
 const pick=k=>report.rows.find(x=>x.kind===k);
 assert.equal(pick('retained').childBeforeId,'@C@');
 assert.equal(pick('retained').parentAfterId,'@A20@');
 assert.equal(pick('removed').parentBeforeId,'@Q@');
 assert.equal(pick('added').childAfterId,'@A20@');
 assert.equal(pick('added').parentAfterId,'@A30@');
});
test('a matching file-local identifier alone does not settle correspondence',()=>{
 const before=make([{id:'@SAME@',name:'Person /One/',date:'1900'}]);
 const after=make([{id:'@SAME@',name:'Different /Two/',date:'1940'}]);
 const result=M.analyze(before,after);
 const report=M.auditConfirmed(result,[]);
 assert.equal(report.summary.confirmed,0);
 const c=candidate(result,'@SAME@','@SAME@');
 if(c)assert.ok(c.conflicts.length||c.score<=0,'same xref should not override contradictory data');
});
test('same names and dates remain ambiguous, and confirmation is explicit',()=>{
 const before=make([{id:'@I@',name:'Alex /Example/',date:'1900'}]);
 const after=make([{id:'@A@',name:'Alex /Example/',date:'1900'},{id:'@B@',name:'Alex /Example/',date:'1900'}]);
 const result=M.analyze(before,after),cs=candidates(result,'@I@');
 assert.equal(cs.length,2);assert.equal(cs[0].score,cs[1].score);
 assert.equal(M.auditConfirmed(result,[]).summary.confirmed,0);
 assert.equal(M.auditConfirmed(result,[mapping('@I@','@B@')]).summary.confirmed,1);
});
test('known incompatible UID and birth years are rejected as candidates or carry explicit conflicts',()=>{
 const before=make([{id:'@I@',name:'Fictional /Smith/',uid:'example-uid-b',date:'1900'}]);
 const after=make([{id:'@C@',name:'Fictional /Smith/',uid:'other-uid-a',date:'1940'},{id:'@A@',name:'Fictional /Smith/',uid:'example-uid-b',date:'1900'}]);
 const result=M.analyze(before,after),good=candidate(result,'@I@','@A@'),bad=candidate(result,'@I@','@C@');
 assert.ok(good,'compatible unique identifier is a candidate');
 if(bad){assert.ok(bad.conflicts.length,'contradictions must be exposed');assert.ok(good.score>bad.score,'conflicting match should not outrank compatible UID and date');}
});
test('accent and case variants yield meaningful candidates; unrelated scripts do not silently merge',()=>{
 const before=make([{id:'@I@',name:'MÁRÍA /EXAMPLE/',date:'1900'},{id:'@C@',name:'Іван /Приклад/',date:'1890'}]);
 const after=make([{id:'@A@',name:'maria /example/',date:'1900'},{id:'@D@',name:'Ivan /Pryklad/',date:'1890'}]);
 const r=M.analyze(before,after);
 assert.ok(candidate(r,'@I@','@A@'),'case and accents normalized');
 assert.equal(M.auditConfirmed(r,[]).summary.confirmed,0);
 // Cross-script spelling variants can be considered with other signals without claiming identity.
 for(const c of candidates(r,'@C@'))assert.ok(c.factors.length||c.conflicts.length);
});
test('mapping is strictly one-to-one, rejects unknown IDs, and permits explicit manual choices',()=>{
 const {result,pairs}=fixture();
 const canonical=M.validateMapping(result,pairs);assert.equal(canonical.length,3);
 for(const invalid of [[mapping('@C@','@A10@'),mapping('@C@','@A20@')],[mapping('@C@','@A10@'),mapping('@P@','@A10@')],[mapping('@UNKNOWN@','@A10@')],[mapping('@C@','@UNKNOWN@')],[{}],null,{}]){
   assert.throws(()=>M.validateMapping(result,invalid));
 }
 assert.equal(M.validateMapping(result,[mapping('@C@','@N@')]).length,1,'manual selection is explicit, not automatically judged by score');
});
test('mapping export/import roundtrip checks exact file signatures and rejects stale independent inputs',()=>{
 const {before,after,result,pairs}=fixture();
 const serialized=M.exportMapping(result,pairs);
 assert.equal(typeof serialized,'string');
 assert.deepEqual(M.importMapping(result,serialized),M.validateMapping(result,pairs));
 const other=M.analyze(before,after.replace('Example Place','Changed example place'));
 assert.throws(()=>M.importMapping(other,serialized));
 assert.throws(()=>M.importMapping(result,'not json'));
});
test('same inputs produce deterministic results, and changed inputs change corresponding signature',()=>{
 const {before,after,result}=fixture(),again=M.analyze(before,after);
 assert.equal(result.metadata.beforeSignature,again.metadata.beforeSignature);
 assert.equal(result.metadata.afterSignature,again.metadata.afterSignature);
 assert.deepEqual(result.suggestions,again.suggestions);
 const altered=M.analyze(before+'\n',after);
 assert.notEqual(result.metadata.beforeSignature,altered.metadata.beforeSignature);
 assert.equal(result.metadata.afterSignature,altered.metadata.afterSignature);
});
test('malformed GEDCOM and oversized input are rejected',()=>{
 const {before,after}=fixture();
 assert.throws(()=>M.analyze('0 HEAD\n2 NAME bad\n0 TRLR\n',after));
 assert.throws(()=>M.analyze(before,after.replace('0 TRLR','')));
 assert.throws(()=>M.analyze('x'.repeat(16_000_001),after));
});
test('hostile markup remains plain source text and cannot become a confirmed relationship automatically',()=>{
 const name='<img src=x onerror=alert(1)> /Example/';
 const result=M.analyze(make([{id:'@I@',name,date:'1900'}]),make([{id:'@A@',name,date:'1900'}]));
 assert.equal(result.beforePeople[0].name,name);
 assert.equal(M.auditConfirmed(result,[]).summary.confirmed,0);
});
test('candidate lists are bounded for ambiguous records and mapping does not mutate inputs or results',()=>{
 const before=make([{id:'@I@',name:'Shared /Example/',date:'1900'}]);
 const after=make(Array.from({length:100},(_,i)=>({id:'@A'+i+'@',name:'Shared /Example/',date:'1900'})));
 const result=M.analyze(before,after),snapshot=JSON.stringify(result);
 assert.ok(candidates(result,'@I@').length<=5);
 M.auditConfirmed(result,[mapping('@I@','@A99@')]);
 assert.equal(JSON.stringify(result),snapshot);
});
test('match CLI defaults to aggregate-only, requires reviewed mapping, and rejects invalid files privately',()=>{
 const {mkdtempSync,writeFileSync,rmSync}=require('node:fs');
 const {tmpdir}=require('node:os');
 const path=require('node:path');
 const {spawnSync}=require('node:child_process');
 const {before,after,result,pairs}=fixture(),dir=mkdtempSync(path.join(tmpdir(),'kompas-match-fiction-'));
 try {
   const b=path.join(dir,'before.ged'),a=path.join(dir,'after.ged'),m=path.join(dir,'mapping.json');
   writeFileSync(b,before);writeFileSync(a,after);writeFileSync(m,M.exportMapping(result,pairs));
   const run=(...args)=>spawnSync(process.execPath,[path.resolve(__dirname,'../scripts/match-cli.cjs'),...args],{encoding:'utf8'});
   let r=run(b,a);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).summary.confirmed,0);assert.doesNotMatch(r.stdout,/Fictional|@A10@|@C@/);
   r=run(b,a,'--mapping',m);assert.equal(r.status,0,r.stderr);assert.equal(JSON.parse(r.stdout).summary.confirmed,3);assert.doesNotMatch(r.stdout,/Fictional|@A10@|@C@/);
   r=run(b,a,'--mapping',m,'--details');assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/Fictional/);
   assert.equal(run(b,a,'--check').status,1);assert.equal(run(b,a,'--mapping',m,'--check').status,1);
   writeFileSync(a,Buffer.from([0xff,0xff]));r=run(b,a);assert.equal(r.status,2);assert.doesNotMatch(r.stderr,/kompas-match-fiction/);
 } finally {rmSync(dir,{recursive:true,force:true});}
});
test('published fictional demo has deliberately ambiguous and excluded claims, matching documented subset',()=>{
 const {readFileSync}=require('node:fs'),path=require('node:path');
 const read=n=>readFileSync(path.resolve(__dirname,'../examples',n),'utf8');
 const r=M.analyze(read('match-before.ged'),read('match-after.ged'));
 const pairs=Array.from({length:5},(_,i)=>mapping('@A'+(i+1)+'@','@B70'+(i+1)+'@'));
 const s=M.auditConfirmed(r,pairs).summary;
 assert.equal(s.confirmed,5);assert.equal(s.retained,2);assert.equal(s.added,1);assert.equal(s.removed,1);
 assert.equal(s.excludedBefore,1);assert.equal(s.excludedAfter,2);
 const a=candidate(r,'@A6@','@B706@'),b=candidate(r,'@A6@','@B707@');
 assert.ok(a&&b,'ambiguous fictional names both visible');assert.equal(a.score,b.score);
 const conflict=candidate(r,'@A7@','@B708@');if(conflict)assert.ok(conflict.conflicts.length);
});
test('pathological multi-variant and token-place index expansion is bounded before candidate scoring',()=>{
 const simple=make([{id:'@I@',name:'Example /Person/'}]);
 const manyNames='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @I@ INDI\n'+Array.from({length:200},(_,i)=>'1 NAME Fictional /Variant'+i+'/').join('\n')+'\n0 TRLR\n';
 assert.throws(()=>M.analyze(manyNames,simple),e=>e.code==='match_too_complex');
 const name=Array.from({length:45},(_,i)=>'SyntheticToken'+i).join(' ');
 const manyPlaces='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @I@ INDI\n1 NAME '+name+'\n1 BIRT\n'+Array.from({length:45},(_,i)=>'2 PLAC Synthetic place '+i).join('\n')+'\n0 TRLR\n';
 assert.throws(()=>M.analyze(simple,manyPlaces),e=>e.code==='match_too_complex');
});
test('alternate fields used in scoring are retained for manual evidence review',()=>{
 const b='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @I@ INDI\n1 NAME Alias /First/\n1 NAME Other /Second/\n1 UID uid-fiction-a\n1 UID uid-fiction-b\n1 BIRT\n2 DATE 1900\n2 PLAC Example Place\n0 TRLR\n';
 const a=make([{id:'@A@',name:'Other /Second/',uid:'uid-fiction-b',date:'1900',place:'Example Place'}]);
 const r=M.analyze(b,a),p=r.beforePeople[0];
 assert.ok(candidate(r,'@I@','@A@'));
 assert.ok(p.nameVariants.includes('Other /Second/'));
 assert.ok(p.uids.includes('uid-fiction-b'));
 assert.ok(p.birthDates.includes('1900'));assert.ok(p.birthPlaces.includes('Example Place'));
});
