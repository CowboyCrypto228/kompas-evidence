'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../dist/core.js');

const signals = {
  scoped: 'family_scoped_event_citation',
  family: 'family_citation_only',
  unscoped: 'unscoped_event_citation',
  none: 'no_resolved_citation'
};

function tree(records = '', { version = '7.0', newline = '\n', bom = false } = {}) {
  const text = `0 HEAD
1 GEDC
2 VERS ${version}
${version.startsWith('5') ? '1 CHAR UTF-8\n' : ''}${records.trim()}
0 TRLR
`;
  return (bom ? '\ufeff' : '') + text.replaceAll('\n', newline);
}
function people({ childDate = '1900', parentDate = '1875', extraChild = '', extraParent = '' } = {}) {
  return `0 @C@ INDI
1 NAME Sample /Child/
1 BIRT
2 DATE ${childDate}
${extraChild}
0 @P@ INDI
1 NAME Sample /Parent/
1 BIRT
2 DATE ${parentDate}
${extraParent}`;
}
function pair(family = '@F@', child = '@C@', parent = '@P@', extra = '') {
  return `0 ${family} FAM
1 HUSB ${parent}
1 CHIL ${child}
${extra}`;
}
function source(id = '@S@', title = 'Fictional source') {
  return `0 ${id} SOUR
1 TITL ${title}`;
}
function audit(before, after) {
  return core.audit(before, after, { stableIds: true });
}
function row(result, kind, childId = '@C@', parentId = '@P@') {
  const found = result.rows.find(r => r.kind === kind && r.childId === childId && r.parentId === parentId);
  assert.ok(found, `missing ${kind} row ${childId} ${parentId}`);
  return found;
}

test('reject missing or false stable-ID acknowledgment', () => {
  assert.throws(() => core.audit(tree(people()), tree(people())));
  assert.throws(() => core.audit(tree(people()), tree(people()), { stableIds: false }));
});

test('empty identical trees have no differences and no review', () => {
  const result = audit(tree(), tree());
  assert.equal(result.summary.added, 0);
  assert.equal(result.summary.removed, 0);
  assert.equal(result.summary.unchanged, 0);
  assert.equal(result.summary.reviewRequired, false);
  assert.deepEqual(result.rows, []);
});

test('add, remove, unchanged relationship; exact counts and name fields', () => {
  const a = tree(people());
  const b = tree(`${people()}\n${pair()}`);
  const added = audit(a,b);
  assert.equal(added.summary.added, 1);
  assert.equal(added.summary.removed, 0);
  assert.equal(added.summary.unchanged, 0);
  assert.equal(added.summary.reviewRequired, true);
  const item = row(added,'added');
  assert.equal(typeof item.childName,'string');
  assert.equal(typeof item.parentName,'string');
  assert.ok(item.childName.includes('Sample'));
  assert.equal(item.citationSignal, signals.none);

  const removed = audit(b,a);
  assert.equal(removed.summary.removed, 1);
  assert.equal(removed.summary.added, 0);
  row(removed,'removed');
  const clean = tree(people({extraChild:'1 FAMC @F@',extraParent:'1 FAMS @F@'})+'\n'+pair());
  const unchanged = audit(clean,clean);
  assert.equal(unchanged.summary.unchanged, 1);
  assert.equal(unchanged.summary.reviewRequired, false);
  row(unchanged,'unchanged');
});

test('two parents, two families and duplicate lines do not inflate pair count', () => {
  const a = people() + '\n0 @Q@ INDI\n1 NAME Sample /Other Parent/';
  const b = a + '\n' + pair('@F@','@C@','@P@','1 WIFE @Q@\n1 CHIL @C@\n1 HUSB @P@') + '\n' + pair('@G@');
  const result = audit(tree(a),tree(b));
  assert.equal(result.summary.added,2);
  assert.deepEqual(new Set(row(result,'added').familyIds),new Set(['@F@','@G@']));
  row(result,'added','@C@','@Q@');
});

test('known source under matching BIRT/FAMC has family-scoped signal, not proof', () => {
  const a = people();
  const b = people({extraChild:'2 FAMC @F@\n2 SOUR @S@'}) + '\n' + pair() + '\n' + source();
  const result = audit(tree(a),tree(b));
  const item = row(result,'added');
  assert.equal(item.citationSignal,signals.scoped);
  assert.ok(item.citations.some(c => c.sourceId === '@S@'));
  assert.ok(item.citations.some(c => c.title.includes('Fictional')));
  assert.equal(result.summary.citationCounts[signals.scoped],1);
});

test('family-level citation is weaker than scoped event citation', () => {
  const a = people();
  const b = a + '\n' + pair('@F@','@C@','@P@','1 SOUR @S@') + '\n' + source();
  assert.equal(row(audit(tree(a),tree(b)),'added').citationSignal,signals.family);
});

test('event citation without FAMC stays unscoped', () => {
  const a = people();
  const b = people({extraChild:'2 SOUR @S@'}) + '\n' + pair() + '\n' + source();
  assert.equal(row(audit(tree(a),tree(b)),'added').citationSignal,signals.unscoped);
});

test('citation explicitly scoped to another family must not imply unscoped evidence', () => {
  const a = people() + '\n0 @Q@ INDI';
  const b = people({extraChild:'2 FAMC @G@\n2 SOUR @S@'}) + '\n0 @Q@ INDI\n' + pair() + '\n' + pair('@G@','@C@','@Q@') + '\n' + source();
  const result = audit(tree(a),tree(b));
  assert.equal(row(result,'added','@C@','@P@').citationSignal,signals.none);
  assert.equal(row(result,'added','@C@','@Q@').citationSignal,signals.scoped);
});

test('dangling and wrong-kind source references cannot count as evidence', () => {
  const a = people();
  for (const ref of ['@MISSING@','@P@']) {
    const b = a + '\n' + pair('@F@','@C@','@P@',`1 SOUR ${ref}`);
    assert.equal(row(audit(tree(a),tree(b)),'added').citationSignal,signals.none);
  }
});

test('unsupported direct INDI or unrelated event source does not prove pair', () => {
  const a = people();
  const b = people({extraChild:'1 SOUR @S@\n1 DEAT\n2 DATE 1970\n2 SOUR @S@'}) + '\n' + pair() + '\n' + source();
  assert.equal(row(audit(tree(a),tree(b)),'added').citationSignal,signals.none);
});

test('child born before parent generates warning for clear dates', () => {
  const result = audit(tree(people()), tree(people({childDate:'4 JAN 1900',parentDate:'1 JUN 1920'})+'\n'+pair()));
  assert.ok(row(result,'added').warnings.length > 0);
  assert.ok(result.summary.chronologyWarnings > 0);
});

test('approximate and range dates are not treated as exact chronology', () => {
  for (const parentDate of ['ABT 1920','BET 1920 AND 1929','B.C. 1920','BEF 1920','@#DHEBREW@ 5680']) {
    const a = people();
    const b = people({parentDate}) + '\n'+pair();
    const result = audit(tree(a),tree(b));
    assert.equal(result.summary.chronologyWarnings,0, parentDate);
  }
});

test('dangling person pointer cannot produce a fabricated relationship', () => {
  const a = people();
  const b = a+'\n'+pair('@F@','@MISSING@','@P@');
  const result=audit(tree(a),tree(b));
  assert.equal(result.summary.added,0);
  assert.ok(result.summary.danglingPointers >= 1);
  assert.ok(result.issues.length >= 1);
  assert.equal(result.summary.reviewRequired,true);
});

test('ancestry self-link and multi-node cycle detected; acyclic graph not flagged', () => {
  const a=people();
  const cyclic=a+'\n'+pair()+'\n'+pair('@G@','@P@','@C@');
  assert.equal(audit(tree(a),tree(cyclic)).summary.cycle,true);
  assert.equal(audit(tree(a),tree(a+'\n'+pair('@F@','@C@','@C@'))).summary.cycle,true);
  assert.equal(audit(tree(a),tree(a+'\n'+pair())).summary.cycle,false);
});

test('duplicate IDs, malformed nesting and missing trailer rejected', () => {
  const valid=tree(people());
  for (const bad of [
    tree(people()+'\n0 @C@ INDI'),
    '0 HEAD\n2 NOTE orphan\n0 TRLR\n',
    '0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @A@ INDI',
    '0 HEAD\nNON_GEDCOM\n0 TRLR\n'
  ]) assert.throws(() => audit(valid,bad));
});

test('UID collision and record-kind changes for same ID rejected', () => {
  const a=tree(people({extraChild:'1 UID abc'}));
  const b=tree(people({extraChild:'1 UID def'}));
  assert.throws(() => audit(a,b));
  assert.throws(() => audit(a,tree('0 @C@ SOUR\n1 TITL example\n0 @P@ INDI')));
});

test('UTF-8 BOM, CRLF, non-ASCII names and GEDCOM 5.5.1 headers accepted', () => {
  const a='0 @C@ INDI\n1 NAME Тест /Иванов/\n0 @P@ INDI\n1 NAME Beispiel /Müller/';
  const result=audit(tree(a,{version:'5.5.1',bom:true,newline:'\r\n'}),tree(a+'\n'+pair(),{version:'5.5.1',bom:true,newline:'\r\n'}));
  assert.equal(result.summary.added,1);
  assert.ok(row(result,'added').childName.includes('Тест'));
  assert.ok(row(result,'added').parentName.includes('Müller'));
});

test('removed citation on unchanged relationship is still a review-worthy change', () => {
  const before=tree(people({extraChild:'2 FAMC @F@\n2 SOUR @S@\n1 FAMC @F@',extraParent:'1 FAMS @F@'})+'\n'+pair()+'\n'+source());
  const after=tree(people({extraChild:'1 FAMC @F@',extraParent:'1 FAMS @F@'})+'\n'+pair()+'\n'+source());
  const result=audit(before,after);
  assert.equal(result.summary.added,0);
  assert.equal(result.summary.removed,0);
  assert.equal(result.summary.unchanged,1);
  assert.equal(result.summary.reviewRequired,true);
  assert.ok(row(result,'unchanged').warnings.some(x=>x.includes('citation')));
});

test('same UID migrating to a different xref rejects unsafe ID comparison', () => {
  const before=tree(people({extraChild:'1 UID abc'}));
  const after=tree(people({extraChild:'1 UID abc'}).replace('@C@','@OTHER@'));
  assert.throws(()=>audit(before,after));
});

test('duplicate UID inside one tree rejects ambiguous record identity', () => {
  const before=tree(people());
  const after=tree(people({extraChild:'1 UID same',extraParent:'1 UID same'}));
  assert.throws(()=>audit(before,after));
});

test('missing reciprocal family pointer remains a visible integrity warning', () => {
  const a=people();
  const b=a+'\n'+pair();
  const result=audit(tree(b),tree(b));
  assert.equal(result.summary.unchanged,1);
  assert.equal(result.summary.reviewRequired,true);
  assert.ok(result.issues.some(x=>/reciproc|missing/i.test(x.code)));
});

test('source text containing HTML-like markup is preserved as text data, never interpreted', () => {
  const a=people();
  const b=people({extraChild:'2 SOUR @S@'})+'\n'+pair()+'\n'+source('@S@','<script>bogus</script> =HYPERLINK("example")');
  const item=row(audit(tree(a),tree(b)),'added');
  assert.ok(item.citations.some(c => c.title.includes('<script>')));
});

test('long acyclic graph avoids recursion stack overflow and pair loss', () => {
  const length = 1500;
  const individuals = Array.from({length}, (_,i) => `0 @P${i}@ INDI`).join('\n');
  let families = '';
  for (let i=1; i<length; i++) {
    families += '\n' + pair(`@F${i}@`, `@P${i}@`, `@P${i-1}@`);
  }
  const result = audit(tree(individuals), tree(individuals + families));
  assert.equal(result.summary.added,length-1);
  assert.equal(result.summary.cycle,false);
});

test('non-data record coincidences and pointer strings with special property names do not corrupt graph', () => {
  const records = '0 @__proto__@ INDI\n1 NAME Synthetic /Child/\n0 @constructor@ INDI\n1 NAME Synthetic /Parent/';
  const result=audit(tree(records),tree(records+'\n'+pair('@toString@','@__proto__@','@constructor@')));
  assert.equal(result.summary.added,1);
  assert.ok(row(result,'added','@__proto__@','@constructor@'));
});

test('GEDCOM 7 VOID placeholder does not fabricate child or resolved source evidence', () => {
  const a = people();
  const b = people({extraChild:'2 SOUR @VOID@\n3 PAGE Fictional page'}) + '\n' +
    pair('@F@','@C@','@P@','1 CHIL @VOID@');
  const result = audit(tree(a),tree(b));
  assert.equal(result.summary.added,1);
  assert.equal(row(result,'added').citationSignal,signals.none);
  assert.ok(!result.issues.some(issue=>issue.targetId==='@VOID@' && /dangling|unresolved/i.test(issue.code)));
});

test('legal event-level family pointer does not require a family CHIL backlink', () => {
  const records = people({extraChild:'2 FAMC @F@',extraParent:'1 FAMS @F@'}) +
    '\n0 @F@ FAM\n1 HUSB @P@';
  const result = audit(tree(records),tree(records));
  assert.equal(result.summary.added,0);
  assert.equal(result.summary.unchanged,0);
  assert.ok(!result.issues.some(issue=>/reciproc|backlink/i.test(issue.code)));
});

test('conflicting exact parent birth years do not create certain chronology', () => {
  const base=people();
  const b=people({extraParent:'1 BIRT\n2 DATE 1920'})+'\n'+pair();
  const result=audit(tree(base),tree(b));
  assert.equal(result.summary.chronologyWarnings,0);
});

test('fictional demonstration contract', () => {
  require('../dist/demo-data.js');
  const { before, after } = globalThis.KompasDemo;
  const result = audit(before, after);
  assert.deepEqual(
    [result.summary.added,result.summary.removed,result.summary.unchanged],
    [4,1,1]
  );
  assert.equal(result.summary.chronologyWarnings,1);
  assert.equal(result.summary.cycle,false);
  assert.equal(result.summary.danglingPointers,0);
  for(const signal of Object.values(signals)) assert.equal(result.summary.citationCounts[signal],1);
});

test('disproven FAMC can validly name a family without a reciprocal child link', () => {
  const records=people({extraChild:'1 FAMC @F@\n2 STAT DISPROVEN',extraParent:'1 FAMS @F@'})+
    '\n0 @F@ FAM\n1 HUSB @P@';
  const result=audit(tree(records),tree(records));
  assert.equal(result.summary.added,0);
  assert.ok(!result.issues.some(issue=>/reciprocal/i.test(issue.code)));
});

test('forward child assertion conflicting with DISPROVEN family qualification is flagged', () => {
  const records=people({extraChild:'1 FAMC @F@\n2 STAT DISPROVEN',extraParent:'1 FAMS @F@'})+'\n'+pair();
  const result=audit(tree(records),tree(records));
  assert.equal(result.summary.unchanged,1);
  assert.ok(row(result,'unchanged').warnings.includes('disputed_relationship'));
  assert.equal(result.summary.reviewRequired,true);
});

test('cumulative relationship assertion cap rejects pathological repeated large families', () => {
  const parents=Array.from({length:50},(_,i)=>`@P${i}@`);
  const children=Array.from({length:100},(_,i)=>`@C${i}@`);
  const people=parents.concat(children).map(id=>`0 ${id} INDI`).join('\n');
  const links=parents.map(id=>`1 HUSB ${id}`).concat(children.map(id=>`1 CHIL ${id}`)).join('\n');
  const families=Array.from({length:25},(_,i)=>`0 @F${i}@ FAM\n${links}`).join('\n');
  assert.throws(()=>audit(tree(people),tree(people+'\n'+families)), e=>e.code==='too_many_edges');
});
