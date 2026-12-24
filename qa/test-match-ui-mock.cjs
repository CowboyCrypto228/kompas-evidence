#!/usr/bin/env node
'use strict';
// DOM test double: local state and downloads, not real browser or native file picker.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {TextDecoder,TextEncoder}=require('node:util');
const dist=path.resolve(__dirname,'../dist'),urls=new Map(),downloads=[],external=[],storageWrites=[],events={};
let seq=0,approval=true,locale="en";
const walk=el=>[el,...el.children.flatMap(walk)];
class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.listeners={};this.attributes={};this.value='';this.textContent='';this.className='';this.hidden=false;this.disabled=false;this.parentNode=null;this.classList={add:(...names)=>{this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...names])].join(' ');},remove:(...names)=>{this.className=this.className.split(/\s+/).filter(k=>k&&!names.includes(k)).join(' ');},toggle:(name,force)=>{const next=force===undefined?!this.classList.contains(name):force;if(next)this.classList.add(name);else this.classList.remove(name);return next;},contains:name=>this.className.split(/\s+/).includes(name)};}
  append(...children){for(const c of children){if(c&&typeof c==='object'){if(c.parentNode)c.remove();c.parentNode=this;this.children.push(c);}else{const n=new Element('#text');n.textContent=String(c);n.parentNode=this;this.children.push(n);}}}
  replaceChildren(...children){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...children);}
  setAttribute(k,v){this.attributes[k]=String(v);} getAttribute(k){return this.attributes[k]??null;}
  querySelectorAll(sel){const nodes=walk(this);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));if(sel.startsWith('.'))return nodes.filter(n=>n.className.split(/\s+/).includes(sel.slice(1)));if(/^[a-z]+$/i.test(sel))return nodes.filter(n=>n.tagName===sel.toUpperCase());throw Error('Unsupported selector '+sel);}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  async trigger(k,extra={}){let prevent=false;for(const fn of this.listeners[k]||[])await fn({target:this,preventDefault(){prevent=true},...extra});if(k==='click'&&!prevent&&this.tagName==='A'&&this.href){if(this.download)downloads.push({name:this.download,blob:urls.get(this.href)});else external.push(this.href);}}
  click(){return this.trigger('click');}
  remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
  focus(){} scrollIntoView(){}
}
const host=new Element('section');host.id='match-root';
const document={body:new Element('body'),createElement(t){return new Element(t);},getElementById(id){return walk(this.body).find(n=>n.id===id)||null;}};
document.body.append(host);
const URLMock=class extends URL{};URLMock.createObjectURL=b=>{const u='blob:mock/'+(++seq);urls.set(u,b);return u;};URLMock.revokeObjectURL=u=>urls.delete(u);
const sandbox={document,console,TextDecoder,TextEncoder,Intl,Blob,URL:URLMock,confirm:()=>approval,localStorage:{getItem(){return null;},setItem(...a){storageWrites.push(a);},removeItem(...a){storageWrites.push(a);}},setTimeout(fn,ms){if(ms<1000)return setTimeout(fn,ms);},clearTimeout,addEventListener(k,fn){(events[k]??=[]).push(fn);}};
sandbox.window=sandbox;
const ctx=vm.createContext(sandbox);
for(const script of ['core.js','match-core.js','match-demo.js','match-ui.js'])vm.runInContext(fs.readFileSync(path.join(dist,script),'utf8'),ctx,{filename:script});
const $=id=>document.getElementById(id);
const flat=n=>[n.textContent,...n.children.map(flat)].join(' ');
const wait=()=>new Promise(r=>setTimeout(r,60));
const file=(name,text,read)=>{const bytes=new TextEncoder().encode(text);return{name,size:bytes.length,arrayBuffer:read||(()=>Promise.resolve(bytes.buffer))};};
async function loadFile(id,f){const el=$(id);assert.ok(el,id);el.files=[f];await el.trigger('change');await wait();}
async function exportMap(){await $('km-export-map').click();assert.equal(downloads.at(-1).name,'kompas-mapping.json');return JSON.parse(await downloads.at(-1).blob.text());}
async function summary(){await $('km-audit').click();await $('km-export-summary').click();return JSON.parse(await downloads.at(-1).blob.text());}
function language(next){locale=next;ctx.KompasMatchUI.setLanguage(next);}
function statusIs(ru,en,bad=false){
 const current=$('km-status');assert.equal(current.textContent,locale==='ru'?ru:en);
 assert.equal(current.className.split(/\s+/).includes('km-error'),bad);
}
function statusRoundtrip(ru,en,bad=false){
 const previous=locale;statusIs(ru,en,bad);language(previous==='en'?'ru':'en');statusIs(ru,en,bad);language(previous);statusIs(ru,en,bad);
}

(async()=>{
 ctx.KompasMatchUI.mount(host,'en');await $('km-demo').click();
 // In-progress analysis is translated before it resolves; switching does not cancel it.
 statusRoundtrip('Ищем варианты сопоставления локально…','Finding candidate matches locally…');
 language('ru');await wait();statusRoundtrip('Готово. Ни одна пара не выбрана автоматически.','Ready. No pair has been selected automatically.');
 language('en');
 assert.match(flat(host),/No pair has been selected automatically/);
 let map=await exportMap();assert.equal(map.mapping.length,0);
 const empty=await summary();assert.equal(empty.summary.confirmed,0);assert.equal(empty.summary.excludedBefore,4);assert.equal(empty.summary.excludedAfter,5);
 // Declining confirmation leaves mappings untouched; approving candidate adds one.
 approval=false;await $('km-candidate-confirm-0').click();approval=true;
 assert.equal((await exportMap()).mapping.length,0);
 language('ru');await $('km-candidate-confirm-0').click();
 statusRoundtrip('Пара подтверждена пользователем. Это не доказывает родство.','Pair confirmed by user. This does not prove kinship.');
 language('en');assert.match(flat(host),/You confirmed:/);
 map=await exportMap();assert.equal(map.mapping.length,1);
 statusRoundtrip('Файл подготовлен к скачиванию.','Download prepared.');
 const single=JSON.stringify(map);
 // Choose a different before person, explicit manual selection; no implicit choices.
 await $('km-person-1').click();$('km-after-search').value='@B702@';await $('km-after-search').trigger('input');
 $('km-after-select').value='@B702@';await $('km-confirm-manual').click();
 statusRoundtrip('Пара подтверждена пользователем. Это не доказывает родство.','Pair confirmed by user. This does not prove kinship.');
 map=await exportMap();assert.equal(map.mapping.length,2);
 const both=JSON.stringify(map);
 // Revocation and restoration replace only on explicit valid mapping import.
 await $('km-revoke').click();statusRoundtrip('Сопоставление отменено.','Match revoked.');assert.equal((await exportMap()).mapping.length,1);
 await loadFile('km-mapping-input',file('old.json',both));statusRoundtrip('Сопоставление восстановлено. Проверьте пары вручную.','Mapping restored. Review confirmed pairs manually.');assert.equal((await exportMap()).mapping.length,2);
 await loadFile('km-mapping-input',file('invalid.json',JSON.stringify({...map,beforeSignature:'wrong'})));
 statusRoundtrip('Файл сопоставления относится к другим исходным файлам.','Mapping belongs to different input files.',true);
 assert.equal((await exportMap()).mapping.length,2);
 // Overlapping mapping reads: later selection wins, earlier delayed result cannot overwrite it.
 let release;const slow=file('slow.json',single,()=>new Promise(r=>release=r));
 const first=$('km-mapping-input');first.files=[slow];await first.trigger('change');
 await loadFile('km-mapping-input',file('later.json',both));
 release(new TextEncoder().encode(single).buffer);await wait();
 assert.equal((await exportMap()).mapping.length,2,'old pending mapping must not overwrite newer import');
 // Clear declining preserves, approving removes; no implicit storage or outbound navigation.
 approval=false;await $('km-clear').click();approval=true;assert.equal((await exportMap()).mapping.length,2);
 await $('km-clear').click();statusRoundtrip('Файлы и сопоставление очищены.','Files and mapping cleared.');assert.equal($('km-export-map'),null);
 // A pending rejected read displays its error in the currently selected locale, then translates back.
 let rejectRead;const invalid=file('bad.ged','x',()=>new Promise((_,reject)=>rejectRead=reject));
 const input=$('km-before-input');input.files=[invalid];await input.trigger('change');
 language('ru');rejectRead(new Error('fictional unreadable file'));await wait();
 statusRoundtrip('Не удалось прочитать файл UTF-8 (до 8 МиБ).','Could not read UTF-8 file (up to 8 MiB).',true);language('en');
 // Literal unsafe markup in a selected GEDCOM remains text and no automatic pair.
 const hostile='<img src=x onerror=alert(1)> /Fiction/';
 const g=id=>'0 HEAD\n1 GEDC\n2 VERS 7.0\n0 '+id+' INDI\n1 NAME '+hostile+'\n0 TRLR\n';
 await loadFile('km-before-input',file('before.ged',g('@I@')));
 await loadFile('km-after-input',file('after.ged',g('@A@')));
 await $('km-analyze').click();await wait();
 assert.ok(flat(host).includes(hostile));assert.equal(walk(host).some(n=>n.tagName==='IMG'),false);
 assert.equal((await exportMap()).mapping.length,0);
 language('ru');assert.match(flat(host),/сопостав/i);
 assert.equal(storageWrites.length,0);assert.equal(external.length,0);
 console.log('Independent match UI DOM double passed: fictional demo, candidate and manual confirmation/decline, audit exclusions, private export/import and stale guard, overlapping import rollback, delete consent, literal markup, RU/EN transient status roundtrips and asynchronous locale changes, no implicit storage or navigation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
