#!/usr/bin/env node
'use strict';
// Functional state-flow checks with a deliberately small DOM test double.
// No real layout, native file picker, external site or actual download is exercised.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {TextEncoder,TextDecoder}=require('node:util');
const dist=path.resolve(__dirname,'../dist');
const storage=new Map(),writes=[],downloads=[],urls=new Map(),external=[],confirmations=[];
let nextConfirmation=true;
const walk=(el)=>[el,...el.children.flatMap(walk)];
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.listeners={};this.attributes={};this.value='';this.name='';this.hidden=false;this.className='';this.textContent='';this.classList={add(){},remove(){},toggle(){},contains(){return false}};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]??null}
 querySelectorAll(sel){const nodes=walk(this);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));if(sel==='input[name],textarea[name],select[name]')return nodes.filter(n=>['INPUT','TEXTAREA','SELECT'].includes(n.tagName)&&n.name);throw Error('Unsupported selector '+sel);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)}
 async trigger(name,extra={}){let prevented=false;for(const fn of this.listeners[name]||[])await fn({target:this,preventDefault(){prevented=true},...extra});if(name==='click'&&!prevented&&this.tagName==='A'&&this.href){if(this.download)downloads.push({name:this.download,blob:urls.get(this.href)});else external.push(this.href);}}
 click(){return this.trigger('click')}
 remove(){const nodes=walk(document.body);for(const n of nodes)n.children=n.children.filter(x=>x!==this);}
 focus(){} select(){} scrollIntoView(){}
}
const host=new Element('section');host.id='journal-root';
const document={body:new Element('body'),getElementById(id){return walk(this.body).find(n=>n.id===id)||null},createElement(tag){return new Element(tag)},};
document.body.append(host);
const URLClass=class extends URL{};
URLClass.createObjectURL=blob=>{const key='blob:mock/'+urls.size;urls.set(key,blob);return key;};
URLClass.revokeObjectURL=()=>{};
const sandbox={document,console,URL:URLClass,Blob,TextDecoder,TextEncoder,Intl,
 navigator:{clipboard:{writeText:async()=>{}}},
 localStorage:{getItem:key=>storage.get(key)??null,setItem(k,v){writes.push(k);storage.set(k,v)},removeItem(k){storage.delete(k)}},
 confirm(msg){confirmations.push(msg);return nextConfirmation;},
 setTimeout(fn,ms){if(ms<1000)return setTimeout(fn,ms);},clearTimeout,addEventListener(){}};
sandbox.window=sandbox;
const ctx=vm.createContext(sandbox);
for(const file of ['core.js','journal-core.js','journal-resources.js','journal-ui.js'])
 vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx,{filename:file});
const $=id=>document.getElementById(id);
const all=()=>walk(host);
const flattened=(e)=>[e.textContent,...e.children.map(flattened)].join(' ');
const button=(label,scope=host)=>{const el=walk(scope).find(n=>n.tagName==='BUTTON'&&n.textContent.trim()===label);assert.ok(el,'button '+label);return el};
function formValues(values){const form=$('j-edit-form');assert.ok(form,'edit form');for(const [k,v] of Object.entries(values)){const f=form.querySelectorAll('input[name],textarea[name],select[name]').find(el=>el.name===k);assert.ok(f,k);f.value=v;}return form;}
const file=(name,text)=>{const bytes=new TextEncoder().encode(text);return{name,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer}};
const wait=()=>new Promise(r=>setTimeout(r,30));
async function exportState(){await $('j-export').click();return JSON.parse(await downloads.at(-1).blob.text());}

(async()=>{
 ctx.KompasJournalUI.mount(host);
 assert.equal(writes.length,0,'mount does not save personal data');
 assert.ok($('j-add-person'));
 await $('j-demo').click();
 assert.equal(writes.length,0,'demo remains only in memory');
 assert.match(flattened(host),/Alex Example/);
 let state=await exportState();
 assert.equal(state.people.length,4);
 assert.equal(state.links.length,3);
 assert.equal(state.entries.length,2);
 await $('j-add-person').click();
 await formValues({name:'<img src=x onerror=alert(1)>',birthDate:'1900'}).trigger('submit');
 assert.match(flattened(host),/<img src=x onerror=alert\(1\)>/,'user markup remains literal text');
 assert.equal(all().some(n=>n.tagName==='IMG'),false);
 state=await exportState();
 assert.equal(state.people.length,5);
 assert.equal(writes.length,0);
 await button('+ Добавить родителя').click();
 await formValues({newParent:'Fictional Parent',kind:'unknown',status:'hypothesis'}).trigger('submit');
 state=await exportState();
 assert.equal(state.people.length,6);
 assert.equal(state.links.length,4);
 await $('j-add-entry').click();
 await formValues({sourceName:'Synthetic Archive',outcome:'negative',frames:'1–5',coverage:'Field A',unchecked:'Field B',argumentsAgainst:'No results',nextTask:'Review copy'}).trigger('submit');
 state=await exportState();
 const entry=state.entries.find(e=>e.sourceName==='Synthetic Archive');
 assert.equal(entry.outcome,'negative');
 assert.equal(entry.frames,'1–5');
 assert.equal(entry.unchecked,'Field B');
 assert.equal(writes.length,0,'editing and exporting do not persist automatically');
 nextConfirmation=false;
 await $('j-save-local').click();
 assert.equal(writes.length,0,'declining local save leaves storage unchanged');
 nextConfirmation=true;
 await $('j-save-local').click();
 assert.equal(writes.length,1,'explicitly approved local save');
 nextConfirmation=false;await $('j-clear').click();
 assert.match(flattened(host),/Synthetic Archive/,'declining clear preserves data');
 nextConfirmation=true;await $('j-clear').click();
 assert.equal((await exportState()).people.length,0);
 await $('j-load-local').click();
 assert.equal((await exportState()).people.length,6);
 await $('j-delete-local').click();
 assert.equal(storage.size,0);
 assert.equal((await exportState()).people.length,6,'removing stored copy does not remove open journal');
 ctx.KompasJournalUI.setLanguage('en');
 assert.match(flattened(host),/Ancestor tree/);
 const exported=JSON.stringify(state);
 await $('j-clear').click();
 $('j-import-json').files=[file('fiction.json',exported)];await $('j-import-json').trigger('change');await wait();
 assert.equal((await exportState()).people.length,6);
 $('j-import-json').files=[file('bad.json','{bad')];await $('j-import-json').trigger('change');await wait();
 assert.equal((await exportState()).people.length,6,'malformed import does not destroy existing state');
 // A slow file read must not replace newer edits after the user starts another action.
 let finish;
 const slow={name:'slow.json',size:40,arrayBuffer:()=>new Promise(r=>{finish=r})};
 $('j-import-json').files=[slow];await $('j-import-json').trigger('change');
 await $('j-add-person').click();
 await formValues({name:'Newer fictional edit'}).trigger('submit');
 finish(new TextEncoder().encode(exported).buffer);await wait();
 const afterSlow=await exportState();
 assert.equal(afterSlow.people.length,7,'stale file read cannot overwrite newer edits');
 assert.ok(afterSlow.people.some(p=>p.name==='Newer fictional edit'));
 const ged='0 HEAD\n1 GEDC\n2 VERS 7.0\n0 @C@ INDI\n1 NAME Fictional /GEDCOM child/\n0 @P@ INDI\n1 NAME Fictional /GEDCOM parent/\n0 @F@ FAM\n1 HUSB @P@\n1 CHIL @C@\n0 TRLR\n';
 $('j-import-gedcom').files=[file('fiction.ged',ged)];await $('j-import-gedcom').trigger('change');await wait();
 assert.match(flattened(host),/hypotheses until you examine the evidence/);
 const importedGed=await exportState();
 assert.equal(importedGed.people.length,2);
 assert.equal(importedGed.links.length,1);
 assert.equal(importedGed.links[0].childId,'@C@');
 assert.equal(importedGed.links[0].kind,'unknown');
 assert.equal(importedGed.links[0].status,'hypothesis');


 assert.equal(writes.length,1);
 assert.equal(external.length,0,'no navigation from loading or editing local journal');
 const resources=$('journal-resources');
 const form=walk(resources).find(n=>n.className==='kr-form');
 assert.ok(form,'manual research query builder');
 const fields=walk(form).filter(n=>['INPUT','TEXTAREA'].includes(n.tagName));
 fields[0].value='Fictional ancestor\nAnother spelling';
 await fields[0].trigger('input');
 fields[1].value='Fictional town';
 await fields[1].trigger('input');
 fields[2].value='1899–1905';
 await fields[2].trigger('input');
 await button('Generate',resources).click();
 assert.equal(external.length,0,'generating query remains local');
 const search=button('Search Google',resources);
 nextConfirmation=false;await search.click();
 assert.equal(external.length,0,'declining search does not navigate');
 nextConfirmation=true;await search.click();
 assert.equal(external.length,1);
 const destination=new URL(external[0]);
 assert.equal(destination.origin,'https://www.google.com');
 assert.match(destination.searchParams.get('q'),/Fictional ancestor/);
 assert.ok(confirmations.at(-1).includes('external site'));

 console.log('Journal UI DOM test-double checks passed: demo/tree, manual creating person + parent + negative search, literal hostile text, export/import+rollback, GEDCOM hypothesis import and stale-read guard, explicit save/restore/remove local copy, decline confirmation, RU/EN, no implicit writes/navigation, explicit external query consent.');
})().catch(e=>{console.error(e);process.exitCode=1;});
