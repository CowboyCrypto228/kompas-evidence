#!/usr/bin/env node
'use strict';
// DOM test double for research plans, chronology and manual checkpoint interactions. Not real browser layout.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {TextEncoder,TextDecoder}=require('node:util');
const dist=path.resolve(__dirname,'../dist');
const storage=new Map(),writes=[],downloads=[],urls=new Map(),revoked=[],external=[],confirmations=[],listeners={};
let nextConfirmation=true,seq=0,draws=0;
const walk=el=>[el,...el.children.flatMap(walk)];
class Element{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.listeners={};this.attributes={};this.value='';this.name='';this.hidden=false;this.className='';this.textContent='';this.parentNode=null;this.classList={add(){},remove(){},toggle(){},contains(){return false}};}
 append(...children){for(const c of children){if(c&&typeof c==='object'){if(c.parentNode)c.remove();c.parentNode=this;this.children.push(c);}else{const n=new Element('#text');n.textContent=String(c);n.parentNode=this;this.children.push(n);}}}
 appendChild(c){this.append(c);return c}
 replaceChildren(...children){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...children);}
 setAttribute(k,v){this.attributes[k]=String(v)}
 getAttribute(k){return this.attributes[k]??null}
 querySelectorAll(sel){const nodes=walk(this);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));if(sel.startsWith('.'))return nodes.filter(n=>n.className.split(/\s+/).includes(sel.slice(1)));if(sel.includes('[name]'))return nodes.filter(n=>['INPUT','TEXTAREA','SELECT'].includes(n.tagName)&&n.name);if(/^[a-z]+$/i.test(sel))return nodes.filter(n=>n.tagName===sel.toUpperCase());throw Error('Unsupported selector '+sel);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn)}
 async trigger(name,extra={}){let prevented=false;for(const fn of this.listeners[name]||[])await fn({target:this,preventDefault(){prevented=true},...extra});if(name==='click'&&!prevented&&this.tagName==='A'&&this.href){if(this.download)downloads.push({name:this.download,blob:urls.get(this.href)});else external.push(this.href);}}
 click(){return this.trigger('click')}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}}
 focus(){} select(){} scrollIntoView(){}
 getContext(){return {clearRect(){},save(){},translate(){},rotate(){},drawImage(){draws++},restore(){}}}
}
const host=new Element('section');host.id='journal-root';
const viewer=new Element('section');viewer.id='test-viewer';
const document={body:new Element('body'),getElementById(id){return walk(this.body).find(n=>n.id===id)||null},createElement(tag){return new Element(tag)},};
document.body.append(host,viewer);
const URLClass=class extends URL{};
URLClass.createObjectURL=blob=>{const key='blob:mock/'+(++seq);urls.set(key,blob);return key;};
URLClass.revokeObjectURL=key=>{revoked.push(key);urls.delete(key)};
class ImageMock{constructor(){this.naturalWidth=1000;this.naturalHeight=800;}set src(v){this._src=v;queueMicrotask(()=>this.onload?.());}}
const sandbox={document,console,URL:URLClass,Blob,TextDecoder,TextEncoder,Intl,Image:ImageMock,
 navigator:{clipboard:{writeText:async()=>{}}},localStorage:{getItem:key=>storage.get(key)??null,setItem(k,v){writes.push(k);storage.set(k,v)},removeItem(k){storage.delete(k)}},
 confirm(msg){confirmations.push(msg);return nextConfirmation;},
 setTimeout(fn,ms){if(ms<1000)return setTimeout(fn,ms);},clearTimeout,addEventListener(k,fn){(listeners[k]??=[]).push(fn)}};
sandbox.window=sandbox;
const ctx=vm.createContext(sandbox);
const loaded=new Set();
function load(file){if(loaded.has(file))return;vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx,{filename:file});loaded.add(file)}
for(const file of ['core.js','journal-core.js','research-time.js'])load(file);
const $=id=>document.getElementById(id);
const flattened=e=>[e.textContent,...e.children.map(flattened)].join(' ');
const button=(label,scope=host)=>{const el=walk(scope).find(n=>n.tagName==='BUTTON'&&n.textContent.trim()===label);assert.ok(el,'button '+label);return el};
const file=(name,text)=>{const bytes=new TextEncoder().encode(text);return{name,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer}};
const binary=(name,data,type)=>{const blob=new Blob([Uint8Array.from(data)],{type});Object.defineProperty(blob,'name',{value:name});return blob};
const wait=()=>new Promise(r=>setTimeout(r,20));
async function scanFile(f){const input=walk(viewer).find(n=>n.tagName==='INPUT');input.files=[f];await input.trigger('change');await wait();}
function fields(values){
 const form=$('rs-edit-form');assert.ok(form,'research editor');
 for(const [k,v] of Object.entries(values)){const el=form.querySelectorAll('input[name],textarea[name],select[name]').find(x=>x.name===k);assert.ok(el,'research field '+k);el.value=v;}
 return form;
}
async function verify(){
 for(const f of ['journal-resources.js','scan-viewer.js','evidence-lab.js','research-ui.js','journal-ui.js'])load(f);
 ctx.KompasJournalUI.mount(host);
 // Demo shows deliberately fictional baseline. Read the export via the actual UI.
 await $('j-demo').click();
 const exportState=async()=>{await $('j-export').click();assert.ok(downloads.length);return JSON.parse(await downloads.at(-1).blob.text());};
 let state=await exportState();assert.equal(state.version,3);assert.ok(state.tasks.length);assert.ok(state.hypotheses.length);
 const baseline=JSON.stringify(state.links),rootId=state.rootId;
 await $('rs-tab-hypotheses').click();await $('rs-add-hypothesis').click();
 const nasty='<img src=x onerror=alert(1)>';
 await fields({title:nasty,claim:'Compare fictional records',argumentsFor:'One similarity',argumentsAgainst:'Different year',status:'contradicted'}).trigger('submit');
 state=await exportState();const h=state.hypotheses.find(x=>x.title===nasty);assert.ok(h);assert.equal(h.status,'contradicted');
 assert.equal(JSON.stringify(state.links),baseline,'hypothesis cannot alter tree');assert.match(flattened(host),/<img src=x/);assert.equal(walk(host).some(x=>x.tagName==='IMG'),false);
 await $('rs-tab-tasks').click();await $('rs-add-task').click();
 await fields({title:'Synthetic archive coverage task',hypothesisId:h.id,status:'blocked',priority:'high',period:'1890–1900',historicalPlace:'Old Fiction',coverage:'Pages 1–4',unchecked:'Pages 5–9',blockedReason:'Access unavailable'}).trigger('submit');
 state=await exportState();const t=state.tasks.find(x=>x.title==='Synthetic archive coverage task');assert.ok(t);assert.equal(t.hypothesisId,h.id);assert.equal(t.status,'blocked');assert.equal(t.coverage,'Pages 1–4');assert.equal(t.unchecked,'Pages 5–9');
 await $('rs-tab-chronology').click();assert.match(flattened(host),/Хронологи|Chronolog/);
 await $('rs-tab-revisions').click();await $('rs-add-revision').click();await fields({title:'Before synthetic edits',notes:'Manual snapshot'}).trigger('submit');
 state=await exportState();const revision=state.revisions.find(x=>x.title==='Before synthetic edits');assert.ok(revision);assert.deepEqual(revision.snapshot.revisions??[],[]);assert.ok(revision.snapshot.tasks.some(x=>x.id===t.id));
 // Modify active plan after checkpoint; only affirmative restore is allowed.
 await $('rs-tab-tasks').click();await $('rs-add-task').click();await fields({title:'Post-checkpoint fictional plan'}).trigger('submit');
 state=await exportState();assert.ok(state.tasks.some(x=>x.title==='Post-checkpoint fictional plan'));
 await $('rs-tab-revisions').click();nextConfirmation=false;await $('rs-restore-'+revision.id).click();nextConfirmation=true;
 state=await exportState();assert.ok(state.tasks.some(x=>x.title==='Post-checkpoint fictional plan'));
 await $('rs-restore-'+revision.id).click();state=await exportState();assert.ok(!state.tasks.some(x=>x.title==='Post-checkpoint fictional plan'));assert.ok(state.tasks.some(x=>x.id===t.id));assert.ok(state.revisions.some(x=>x.id===revision.id));assert.equal(state.rootId,rootId);
 // An import already reading must not overwrite a newer unfinished research draft.
 let releaseRead;
 const oldBytes=new TextEncoder().encode(JSON.stringify({version:1,rootId:'replacement',people:[{id:'replacement',name:'Should not replace'}],links:[],entries:[]}));
 $('j-import-json').files=[{name:'delayed.json',size:oldBytes.length,arrayBuffer:()=>new Promise(resolve=>{releaseRead=()=>resolve(oldBytes.buffer)})}];
 await $('j-import-json').trigger('change');await wait();assert.ok(releaseRead);
 await $('rs-tab-tasks').click();await $('rs-add-task').click();
 const dirtyForm=fields({title:'Unsaved research draft'});await dirtyForm.trigger('input');
 nextConfirmation=false;await $('rs-tab-hypotheses').click();nextConfirmation=true;
 assert.equal($('rs-edit-form').querySelectorAll('input[name],textarea[name],select[name]').find(x=>x.name==='title').value,'Unsaved research draft');
 releaseRead();await wait();assert.ok($('rs-edit-form'));assert.match(flattened(host),/Импорт отменён/);
 await $('rs-edit-form').trigger('submit');
 state=await exportState();assert.equal(state.rootId,rootId);assert.ok(state.tasks.some(x=>x.title==='Unsaved research draft'));
 // Still no implicit persistence/network. Import an older schema.
 const old={version:1,rootId:'old',people:[{id:'old',name:'Synthetic v1 person'}],links:[],entries:[],importWarnings:[]};
 $('j-import-json').files=[file('older.json',JSON.stringify(old))];await $('j-import-json').trigger('change');await wait();
 state=await exportState();assert.equal(state.version,3);assert.deepEqual(state.tasks,[]);assert.deepEqual(state.hypotheses,[]);assert.deepEqual(state.revisions,[]);
 assert.equal(writes.length,0);assert.equal(external.length,0);
 ctx.KompasJournalUI.setLanguage('en');assert.match(flattened(host),/Research/);
 console.log('Research UI DOM double passed: isolated hypotheses, research plans/coverage, chronology, manual checkpoint and restore refusal/consent, v1 migration, literal hostile text, RU/EN and no implicit writes/navigation.');
}
verify().catch(e=>{console.error(e);process.exitCode=1});
