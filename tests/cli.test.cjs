'use strict';
const { test }=require('node:test');
const assert=require('node:assert/strict');
const { mkdtempSync,writeFileSync,rmSync }=require('node:fs');
const { tmpdir }=require('node:os');
const { join }=require('node:path');
const { spawnSync }=require('node:child_process');
const cli=join(__dirname,'../scripts/cli.cjs');
const before='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @C@ INDI\n1 NAME SyntheticSecret /Child/\n0 @P@ INDI\n1 NAME SyntheticHidden /Parent/\n0 TRLR\n';
const after=before.replace('0 TRLR','0 @F@ FAM\n1 HUSB @P@\n1 CHIL @C@\n0 TRLR');
function run(args) {
  return spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});
}
function files(t) {
  const dir=mkdtempSync(join(tmpdir(),'kompas-cli-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=join(dir,'PRIVATE_FILE_BEFORE.ged'), b=join(dir,'PRIVATE_FILE_AFTER.ged');
  writeFileSync(a,before);
  writeFileSync(b,after);
  return [a,b];
}
test('CLI help succeeds and missing opt-in fails',t=>{
  assert.equal(run(['--help']).status,0);
  assert.equal(run(files(t)).status,2);
});
test('CLI defaults to counts, not names/IDs; details opt-in; check exit convention',t=>{
  const paths=files(t);
  const result=run([...paths,'--stable-ids']);
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.added,1);
  assert.doesNotMatch(result.stdout,/SyntheticSecret|SyntheticHidden|@C@|@P@|PRIVATE_FILE/);
  const details=run([...paths,'--stable-ids','--details']);
  assert.equal(details.status,0,details.stderr);
  assert.match(details.stdout,/SyntheticSecret/);
  assert.equal(run([...paths,'--stable-ids','--check']).status,1);
  assert.equal(run([paths[0],paths[0],'--stable-ids','--check']).status,0);
});
test('malformed and invalid UTF-8 errors do not expose input or filenames',t=>{
  const paths=files(t);
  writeFileSync(paths[1], '0 HEAD\nMALFORMED_PRIVATE_SECRET\n0 TRLR');
  let result=run([...paths,'--stable-ids']);
  assert.equal(result.status,2);
  assert.doesNotMatch(result.stderr,/MALFORMED_PRIVATE_SECRET|PRIVATE_FILE/);
  writeFileSync(paths[1], Buffer.from([0xff,0xfe,0x80]));
  result=run([...paths,'--stable-ids']);
  assert.equal(result.status,2);
  assert.doesNotMatch(result.stderr,/PRIVATE_FILE/);
});
