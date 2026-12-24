'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const J = require('../dist/journal-core.js');
const fixture = (records) => '0 HEAD\n1 GEDC\n2 VERS 7.0\n' + records.trim() + '\n0 TRLR\n';
function basic() {
  const s = J.empty();
  const c = J.addPerson(s, {name:'Fictional Child',birthDate:'1900',birthPlace:'Fictional Place'});
  const p = J.addPerson(s, {name:'Fictional Parent',birthDate:'1870'});
  J.setRoot(s,c);
  return {s,c,p};
}
function treeWalk(n,visit) { if(!n)return;visit(n);for(const p of n.parents||[])treeWalk(p.node,visit); }
const find = (xs,id) => xs.find(x=>x.id===id);

test('empty journal and synthetic demo have valid schema and root',()=>{
  const s=J.empty();
  assert.deepEqual(s.people,[]);
  assert.deepEqual(s.links,[]);
  assert.deepEqual(s.entries,[]);
  assert.equal(s.rootId,null);
  assert.equal(J.tree(s),null);
  const demo=J.demo();
  assert.ok(demo.people.length>=3);
  assert.ok(demo.links.length>=2);
  assert.ok(demo.entries.length>=1);
  assert.ok(find(demo.people,demo.rootId));
  assert.deepEqual(J.fromJSON(J.toJSON(demo)),J.normalize(demo));
});

test('create, edit, choose root, and retain source journal metadata',()=>{
  const {s,c,p}=basic();
  const l=J.addLink(s,{childId:c,parentId:p,role:'parent role',kind:'unknown',status:'hypothesis',notes:'initial'});
  J.updatePerson(s,c,{name:'Edited Fictional Child',deathDate:'1980',notes:'local notes'});
  J.updateLink(s,l,{status:'probable',kind:'adoptive',notes:'known distinction'});
  const e=J.addEntry(s,{personId:c,linkId:l,sourceName:'Fictional register',url:'https://example.org/register',
    archive:'Archive X',fund:'F11',inventory:'I22',case:'C33',folio:'44',
    frames:'5–10',coverage:'Births 1900–1901',unchecked:'Unreadable line 5',
    checkedDate:'2026-12-24',outcome:'negative',quotation:'No result',
    notes:'No assertion of absence',argumentsFor:'Name nearby',argumentsAgainst:'Other county',nextTask:'Check copy',query:'variant X'});
  const item=find(s.entries,e);
  for(const [key,value] of Object.entries({frames:'5–10',coverage:'Births 1900–1901',unchecked:'Unreadable line 5',outcome:'negative',checkedDate:'2026-12-24',argumentsFor:'Name nearby',argumentsAgainst:'Other county',nextTask:'Check copy',query:'variant X'}))
    assert.equal(item[key],value,key);
  J.updateEntry(s,e,{outcome:'conflict',notes:'Conflicting transcriptions'});
  assert.equal(find(s.entries,e).outcome,'conflict');
  assert.equal(find(s.people,c).name,'Edited Fictional Child');
  assert.equal(find(s.links,l).status,'probable');
  assert.equal(find(s.links,l).kind,'adoptive');
  // Normalize and serialization do not alter user-assigned values.
  assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
  const t=J.tree(s);
  assert.equal(t.person.id,c);
  assert.equal(t.parents[0].node.person.id,p);
  assert.equal(t.parents[0].link.id,l);
});

test('root selection validates ID and supports clearing',()=>{
  const {s,c,p}=basic();
  J.setRoot(s,p);
  assert.equal(J.tree(s).person.id,p);
  assert.equal(J.tree(s,c).person.id,c);
  assert.throws(()=>J.setRoot(s,'not-a-person'));
  assert.equal(s.rootId,p);
  J.setRoot(s,null);
  assert.equal(s.rootId,null);
  assert.equal(J.tree(s),null);
});

test('link rejects dangling persons, self-link, and new cycles without mutation',()=>{
  const {s,c,p}=basic();
  const g=J.addPerson(s,{name:'Fictional Grandparent'});
  J.addLink(s,{childId:c,parentId:p});
  J.addLink(s,{childId:p,parentId:g});
  const old=J.toJSON(s);
  assert.throws(()=>J.addLink(s,{childId:c,parentId:'unknown-id'}));
  assert.throws(()=>J.addLink(s,{childId:c,parentId:c}));
  assert.throws(()=>J.addLink(s,{childId:g,parentId:c}));
  assert.equal(J.toJSON(s),old);
});

test('updating a link cannot create an ancestor cycle',()=>{
  const {s,c,p}=basic();
  const g=J.addPerson(s,{name:'Fictional Grandparent'});
  const l=J.addLink(s,{childId:c,parentId:p});
  J.addLink(s,{childId:p,parentId:g});
  const old=J.toJSON(s);
  assert.throws(()=>J.updateLink(s,l,{childId:g,parentId:p}));
  assert.equal(J.toJSON(s),old);
});

test('entry requires valid associated person or link',()=>{
  const {s,c,p}=basic();
  const l=J.addLink(s,{childId:c,parentId:p});
  assert.throws(()=>J.addEntry(s,{sourceName:'No association'}));
  assert.throws(()=>J.addEntry(s,{personId:'not-found',sourceName:'Unknown person'}));
  assert.throws(()=>J.addEntry(s,{linkId:'not-found',sourceName:'Unknown link'}));
  const onlyPerson=J.addEntry(s,{personId:c,sourceName:'Person entry'});
  const onlyLink=J.addEntry(s,{linkId:l,sourceName:'Link entry'});
  assert.ok(find(s.entries,onlyPerson));
  assert.ok(find(s.entries,onlyLink));
  const old=J.toJSON(s);
  assert.throws(()=>J.updateEntry(s,onlyPerson,{personId:'not-found'}));
  assert.equal(J.toJSON(s),old);
});

test('delete link, person, and entry update references without dangling records',()=>{
  const {s,c,p}=basic();
  const l=J.addLink(s,{childId:c,parentId:p});
  const e=J.addEntry(s,{linkId:l,sourceName:'Link-only source'});
  const f=J.addEntry(s,{personId:p,sourceName:'Parent source'});
  const k=J.addEntry(s,{personId:c,sourceName:'Retain child source'});
  J.removeLink(s,l);
  assert.ok(!find(s.links,l));
  assert.ok(!find(s.entries,e));
  J.removePerson(s,p);
  assert.ok(!find(s.people,p));
  assert.ok(!find(s.entries,f));
  assert.ok(find(s.entries,k));
  J.removeEntry(s,k);
  assert.equal(s.entries.length,0);
  J.removePerson(s,c);
  assert.equal(s.rootId,null);
  assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
});

test('JSON normalization is a detached copy, rejects duplicate/dangling IDs and unsupported versions',()=>{
  const {s,c,p}=basic();
  const l=J.addLink(s,{childId:c,parentId:p});
  const copy=J.normalize(s);
  copy.people[0].name='Only copy';
  assert.notEqual(s.people[0].name,'Only copy');
  for(const make of [
    x=>{x.version=999},
    x=>{x.people.push({...x.people[0]})},
    x=>{x.links[0].parentId='missing'},
    x=>{x.rootId='missing'},
    x=>{x.entries.push({id:'orphan',personId:'missing',sourceName:'Orphan'})}
  ]) {
    const x=JSON.parse(JSON.stringify(s));make(x);
    assert.throws(()=>J.normalize(x),'invalid references or schema must be rejected');
  }
  assert.throws(()=>J.fromJSON('{bad JSON'));
  assert.ok(find(s.links,l));
});

test('invalid enums rejected and previous data not changed',()=>{
  const {s,c,p}=basic();
  const l=J.addLink(s,{childId:c,parentId:p});
  const e=J.addEntry(s,{personId:c,sourceName:'Local note'});
  const old=J.toJSON(s);
  assert.throws(()=>J.updateLink(s,l,{status:'verified-by-AI'}));
  assert.throws(()=>J.updateLink(s,l,{kind:'not-a-kind'}));
  assert.throws(()=>J.updateEntry(s,e,{outcome:'not-an-outcome'}));
  assert.equal(J.toJSON(s),old);
});

test('hostile markup is plain data; unsafe navigation URLs are rejected',()=>{
  const {s,c}=basic();
  const hostile='<img src=x onerror=alert(1)> & </script>';
  J.updatePerson(s,c,{name:hostile,notes:hostile});
  const x=J.fromJSON(J.toJSON(s));
  assert.equal(x.people[0].name,hostile);
  assert.equal(x.people[0].notes,hostile);
  for(const url of ['javascript:alert(1)','data:text/html,<script>alert(1)</script>','file:///etc/passwd','//example.org','https://user:secret@example.org/']){
    assert.equal(J.safeURL(url),null,url);
  }
  assert.ok(J.safeURL('https://example.org/page?q=fictional'));
  assert.ok(J.safeURL('http://example.org/'));
});

test('GEDCOM import preserves exact person IDs, names, birth place, and leaves relationship claims unverified',()=>{
  const text=fixture(`
0 @C@ INDI
1 NAME Fictional /Child/
1 BIRT
2 DATE 1900
2 PLAC Fictional Town
2 SOUR @S@
1 FAMC @F@
0 @P@ INDI
1 NAME Fictional /Parent/
1 FAMS @F@
0 @F@ FAM
1 HUSB @P@
1 CHIL @C@
1 SOUR @S@
0 @S@ SOUR
1 TITL Fictional primary source
`);
  const s=J.importGedcom(text);
  assert.equal(s.people.length,2);
  assert.ok(find(s.people,'@C@').name.includes('Fictional'));
  assert.equal(find(s.people,'@C@').birthDate,'1900');
  assert.equal(find(s.people,'@C@').birthPlace,'Fictional Town');
  assert.equal(s.links.length,1);
  const link=s.links[0];
  assert.equal(link.childId,'@C@');
  assert.equal(link.parentId,'@P@');
  assert.equal(link.status,'hypothesis');
  assert.notEqual(link.kind,'biological');
  // Cite source as research material, not automatic proof: the citation should survive as journal data or notes.
  assert.match(JSON.stringify(s),/Fictional primary source/);
  assert.deepEqual(J.fromJSON(J.toJSON(s)),J.normalize(s));
});

test('GEDCOM adoption and multiple parent assertions not mislabeled as biological',()=>{
  const s=J.importGedcom(fixture(`
0 @C@ INDI
1 NAME Fiction /Child/
1 FAMC @F@
2 PEDI ADOPTED
0 @A@ INDI
1 NAME Fiction /Parent 1/
0 @B@ INDI
1 NAME Fiction /Parent 2/
0 @F@ FAM
1 HUSB @A@
1 WIFE @B@
1 CHIL @C@
`));
  assert.equal(s.links.length,2);
  assert.ok(s.links.every(l=>l.kind!=='biological'&&l.status==='hypothesis'));
  assert.ok(s.links.some(l=>l.kind==='adoptive'||/adopt/i.test(l.notes||'')));
});

test('GEDCOM unresolved family references are not fabricated',()=>{
  const s=J.importGedcom(fixture(`
0 @C@ INDI
1 NAME Fiction /Child/
0 @F@ FAM
1 HUSB @MISSING@
1 CHIL @C@
`));
  assert.equal(s.people.length,1);
  assert.equal(s.links.length,0);
  assert.ok(s.importWarnings?.length,'must expose missing parent pointer warning');
});

test('tree is bounded for deep branches, preserves person IDs and supports multiple parent claims',()=>{
  const {s,c,p}=basic();
  J.addLink(s,{childId:c,parentId:p});
  let last=p;
  for(let i=0;i<20;i++){
    const n=J.addPerson(s,{name:'Fictional ancestor '+i});
    J.addLink(s,{childId:last,parentId:n});last=n;
  }
  for(let i=0;i<3;i++){
    const n=J.addPerson(s,{name:'Alternate parent '+i});J.addLink(s,{childId:c,parentId:n});
  }
  const t=J.tree(s,c,{maxDepth:4,maxNodes:100});
  assert.equal(t.parents.length,4);
  let terminal=false;
  treeWalk(t,n=>{if(n.truncated)terminal=true});
  assert.ok(terminal);
  const bounded=J.tree(s,c,{maxDepth:30,maxNodes:3});
  let count=0;treeWalk(bounded,n=>{if(n.person)count++});
  assert.ok(count<=3,'node limit should cap emitted person nodes');
});

test('pedigree collapse produces repeated branch or bounded reference, not silent loss',()=>{
  const {s,c,p}=basic();
  const q=J.addPerson(s,{name:'Fictional Parent 2'});
  const g=J.addPerson(s,{name:'Fictional Common Ancestor'});
  J.addLink(s,{childId:c,parentId:p});
  J.addLink(s,{childId:c,parentId:q});
  J.addLink(s,{childId:p,parentId:g});
  J.addLink(s,{childId:q,parentId:g});
  const t=J.tree(s,c,{maxDepth:8,maxNodes:40});
  const occurrences=[];treeWalk(t,n=>{if(n.person?.id===g)occurrences.push(n)});
  assert.equal(t.parents.length,2);
  assert.equal(occurrences.length,2);
  assert.ok(occurrences.some(n=>n.repeated),'shared ancestor must be labeled as repeated');
});

test('cyclic GEDCOM is rejected safely or represented as bounded warning',()=>{
  let s;
  try{
    s=J.importGedcom(fixture(`
0 @A@ INDI
1 NAME Fiction /A/
0 @B@ INDI
1 NAME Fiction /B/
0 @F1@ FAM
1 HUSB @B@
1 CHIL @A@
0 @F2@ FAM
1 HUSB @A@
1 CHIL @B@
`));
  }catch(e){assert.ok(e instanceof Error);return;}
  assert.ok(s.importWarnings?.length,'warn on imported cycle');
  let n=0,cycle=false;
  treeWalk(J.tree(s,'@A@',{maxDepth:20,maxNodes:40}),node=>{
    n++; if(node.cycle)cycle=true;
  });
  assert.ok(n<=40);
  assert.ok(cycle,'show cycle terminal');
});

test('oversized imported text is rejected instead of silently truncating',()=>{
  assert.throws(()=>J.fromJSON(' '.repeat(25*1024*1024)));
  assert.throws(()=>J.importGedcom(' '.repeat(25*1024*1024)));
});

test('link and person context must correspond; changing link cannot detach existing evidence',()=>{
  const {s,c,p}=basic();
  const unrelated=J.addPerson(s,{name:'Unrelated fictional person'});
  const link=J.addLink(s,{childId:c,parentId:p});
  assert.throws(()=>J.addEntry(s,{personId:unrelated,linkId:link,sourceName:'Unrelated context'}));
  const id=J.addEntry(s,{personId:p,linkId:link,sourceName:'Relevant source'});
  const before=J.toJSON(s);
  assert.throws(()=>J.updateLink(s,link,{parentId:unrelated}));
  assert.equal(J.toJSON(s),before);
  assert.ok(find(s.entries,id));
});

test('GEDCOM source citation scoped to one family does not attach to another relation',()=>{
  const s=J.importGedcom(fixture(`
0 @C@ INDI
1 NAME Fiction /Child/
1 FAMC @F1@
1 FAMC @F2@
1 BIRT
2 FAMC @F1@
2 SOUR @S@
0 @A@ INDI
1 NAME Fiction /Parent 1/
0 @B@ INDI
1 NAME Fiction /Parent 2/
0 @F1@ FAM
1 HUSB @A@
1 CHIL @C@
0 @F2@ FAM
1 WIFE @B@
1 CHIL @C@
0 @S@ SOUR
1 TITL Family-One-only citation
`));
  const a=s.links.find(x=>x.parentId==='@A@');
  const b=s.links.find(x=>x.parentId==='@B@');
  assert.ok(s.entries.some(e=>e.linkId===a.id&&e.sourceName.includes('Family-One-only')));
  assert.ok(!s.entries.some(e=>e.linkId===b.id&&e.sourceName.includes('Family-One-only')));
  assert.ok(s.links.every(l=>l.status==='hypothesis'));
});

test('link-only evidence prevents silently reassigning a relationship to different people',()=>{
  const {s,c,p}=basic();
  const unrelated=J.addPerson(s,{name:'New fictional person'});
  const l=J.addLink(s,{childId:c,parentId:p});
  const id=J.addEntry(s,{linkId:l,sourceName:'Citation refers to original pair'});
  const before=J.toJSON(s);
  assert.throws(()=>J.updateLink(s,l,{parentId:unrelated}));
  assert.equal(J.toJSON(s),before);
  assert.equal(find(s.entries,id).linkId,l);
});

test('duplicate relationship pair is rejected consistently on imported JSON',()=>{
  const {s,c,p}=basic();
  const id=J.addLink(s,{childId:c,parentId:p});
  const x=JSON.parse(J.toJSON(s));
  x.links.push({...find(x.links,id),id:'another-link-id'});
  assert.throws(()=>J.normalize(x));
});

test('GEDCOM one-way family pointers produce warnings rather than fabricated reciprocal links',()=>{
  const s=J.importGedcom(fixture(`
0 @C@ INDI
1 NAME Fiction /Child/
1 FAMC @F@
0 @P@ INDI
1 NAME Fiction /Parent/
1 FAMS @F@
0 @F@ FAM
1 HUSB @P@
`));
  assert.equal(s.links.length,0,'do not infer a parent edge from incomplete forward graph');
  assert.ok(s.importWarnings.some(w=>/reciprocal/.test(w.code)),JSON.stringify(s.importWarnings));
});
