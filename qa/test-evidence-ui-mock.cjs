#!/usr/bin/env node
'use strict';
// DOM test double: verifies local UI state and object URLs, not actual image decoding or browser layout.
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
for(const file of ['core.js','journal-core.js','scan-viewer.js'])load(file);
const $=id=>document.getElementById(id);
const flattened=e=>[e.textContent,...e.children.map(flattened)].join(' ');
const button=(label,scope=host)=>{const el=walk(scope).find(n=>n.tagName==='BUTTON'&&n.textContent.trim()===label);assert.ok(el,'button '+label);return el};
const file=(name,text)=>{const bytes=new TextEncoder().encode(text);return{name,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer}};
const binary=(name,data,type)=>{const blob=new Blob([Uint8Array.from(data)],{type});Object.defineProperty(blob,'name',{value:name});return blob};
const wait=()=>new Promise(r=>setTimeout(r,20));
async function scanFile(f){const input=walk(viewer).find(n=>n.tagName==='INPUT');input.files=[f];await input.trigger('change');await wait();}
async function verifyViewer(){
 ctx.KompasScanViewer.mount(viewer,'en');
 assert.equal(urls.size,0);
 await scanFile(binary('fiction.png',[137,80,78,71,13,10,26,10,0,0,0],'image/png'));
 assert.match(flattened(viewer),/fiction.png/);assert.equal(urls.size,1);assert.ok(draws>0,'canvas renders test image');
 await button('Rotate 90°',viewer).click();await button('Increase contrast',viewer).click();
 const first=[...urls.keys()][0];
 await scanFile(binary('fiction.svg',[60,115,118,103,62,1,2,3],'image/svg+xml'));
 assert.ok(revoked.includes(first),'replacing image revokes object URL');assert.equal(urls.size,0);assert.match(flattened(viewer),/Unsupported/);
 await scanFile(binary('fiction.pdf',[37,80,68,70,45,49,46,55],'application/pdf'));
 assert.equal(external.length,0,'selecting PDF is not automatic navigation');
 const link=walk(viewer).find(n=>n.tagName==='A'&&n.textContent==='Open PDF in browser');assert.ok(link);assert.match(link.href,/^blob:mock/);
 await button('Close file',viewer).click();assert.equal(urls.size,0);assert.equal(external.length,0);
 ctx.KompasScanViewer.clear();
 assert.equal(storage.size,0);assert.equal(writes.length,0);
 console.log('Scan viewer DOM double passed: local signature sniffing, image render/controls, replacement/clear revocation, PDF explicit local open only, no writes or external requests.');
}
function setFields(id, values){
 const form=$(id);assert.ok(form,'form '+id);for(const [k,v] of Object.entries(values)){const el=form.querySelectorAll('input[name],textarea[name],select[name]').find(x=>x.name===k);assert.ok(el,'field '+k);el.value=v;}return form;
}
async function exportState(){await $('j-export').click();assert.ok(downloads.length);return JSON.parse(await downloads.at(-1).blob.text());}
async function verifyLab(){
 for(const file of ['journal-resources.js','evidence-lab.js','journal-ui.js'])load(file);
 ctx.KompasJournalUI.mount(host);
 await $('j-demo').click();
 let s=await exportState();assert.equal(s.version,2);
 const rel=s.links.find(x=>x.childId===s.rootId);
 const initialDocs=s.documents.length,initialEvidence=s.evidence.length;
 // Start in an explicit relationship context rather than attaching to its person only.
 ctx.KompasEvidenceLab.focus({personId:rel.childId,linkId:rel.id});
 await $('ev-add-document').click();
 const nasty='<img src=x onerror=alert(1)>';
 await setFields('ev-edit-form',{title:nasty,sourceName:'Synthetic Archive',url:'https://example.org/fiction',originalStatus:'original_reviewed',archive:'Fictional archive',fund:'A',inventory:'1',case:'2',folio:'3',transcription:'Fictional original text'}).trigger('submit');
 const form=$('ev-edit-form');assert.ok(form,'new document opens an attachment form');
 const vals=form.querySelectorAll('input[name],textarea[name],select[name]');
 assert.equal(vals.find(x=>x.name==='linkId').value,rel.id,'explicit relationship context must survive journal render');
 await setFields('ev-edit-form',{quotation:'Record excerpt A',fragment:'Line 2'}).trigger('submit');
 s=await exportState();assert.equal(s.documents.length,initialDocs+1);assert.equal(s.evidence.length,initialEvidence+1);
 const d=s.documents.find(x=>x.title===nasty);assert.ok(d);assert.equal(d.transcription,'Fictional original text');
 assert.ok(s.evidence.some(x=>x.documentId===d.id&&x.linkId===rel.id&&x.quotation==='Record excerpt A'));
 assert.equal(s.links.find(x=>x.id===rel.id).status,rel.status,'document cannot automatically change relationship status');
 assert.match(flattened(host),/<img src=x onerror=alert\(1\)>/);assert.equal(walk(host).some(n=>n.tagName==='IMG'),false);
 const other=s.people.find(p=>p.id!==rel.childId&&p.id!==rel.parentId);
 ctx.KompasEvidenceLab.focus({personId:other.id,linkId:''});
 $('ev-reuse-select').value=d.id;await $('ev-attach-existing').click();
 await setFields('ev-edit-form',{quotation:'Record excerpt B',fragment:'Line 8'}).trigger('submit');
 s=await exportState();assert.equal(s.documents.length,initialDocs+1);assert.equal(s.evidence.length,initialEvidence+2);
 assert.ok(s.evidence.some(x=>x.documentId===d.id&&x.personId===other.id&&!x.linkId&&x.quotation==='Record excerpt B'));
 assert.ok(s.evidence.some(x=>x.documentId===d.id&&x.linkId===rel.id&&x.quotation==='Record excerpt A'));
 // Duplicate document form offers reuse instead of overwriting original metadata.
 await $('ev-add-document').click();
 await setFields('ev-edit-form',{title:nasty,url:'https://example.org/fiction',notes:'Should not replace existing'}).trigger('submit');
 assert.match(flattened(host),/уже есть/);
 await button('Использовать существующий документ').click();
 await button('Отменить',$('ev-edit-form')).click();
 s=await exportState();assert.equal(s.documents.length,initialDocs+1);assert.notEqual(s.documents.find(x=>x.id===d.id).notes,'Should not replace existing');
 // Refusing deletion of a document preserves the shared record and both attached claims.
 const card=walk(host).find(x=>x.className==='ev-document'&&flattened(x).includes(nasty));assert.ok(card);
 nextConfirmation=false;await button('Удалить',card).click();nextConfirmation=true;
 s=await exportState();assert.ok(s.documents.some(x=>x.id===d.id));assert.equal(s.evidence.filter(x=>x.documentId===d.id).length,2);
 // Old format import stays valid and preserves the confirmation without making a document up.
 const old={version:1,rootId:'c',people:[{id:'c',name:'Legacy Fictional child'},{id:'p',name:'Legacy Fictional parent'}],links:[{id:'l',childId:'c',parentId:'p',status:'confirmed'}],entries:[],importWarnings:[]};
 $('j-import-json').files=[file('legacy.json',JSON.stringify(old))];await $('j-import-json').trigger('change');await wait();
 const restored=await exportState();assert.equal(restored.version,2);assert.equal(restored.links[0].status,'confirmed');assert.deepEqual(restored.documents,[]);
 assert.match(flattened(host),/Нет (привязанного документа|документа, прикреплённого)/);
 assert.equal(writes.length,0,'lab does not write storage implicitly');assert.equal(external.length,0,'no external navigation automatically');
 console.log('Evidence lab integrated DOM double passed: relationship context, document creation and reuse, separate excerpts, literal markup, JSON export, v1 migration and review notice, no implicit persistence/navigation.');
}
(async()=>{await verifyViewer();await verifyLab();})().catch(e=>{console.error(e);process.exitCode=1});
