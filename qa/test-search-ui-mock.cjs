#!/usr/bin/env node
'use strict';
// DOM test double for search, safe sharing and navigation. Not real browser layout.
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
for(const file of ['core.js','journal-core.js','search-core.js','privacy-core.js'])load(file);
const $=id=>document.getElementById(id);
const flattened=e=>[e.textContent,...e.children.map(flattened)].join(' ');
const button=(label,scope=host)=>{const el=walk(scope).find(n=>n.tagName==='BUTTON'&&n.textContent.trim()===label);assert.ok(el,'button '+label);return el};
const file=(name,text)=>{const bytes=new TextEncoder().encode(text);return{name,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer}};
const binary=(name,data,type)=>{const blob=new Blob([Uint8Array.from(data)],{type});Object.defineProperty(blob,'name',{value:name});return blob};
const wait=()=>new Promise(r=>setTimeout(r,20));
async function verify(){
 load('search-ui.js');
 const J=ctx.KompasJournal,U=ctx.KompasSearchUI;
 let state=J.empty(),allowExport=true;
 let open=[],exportsChecked=0;
 const id=J.addPerson(state,{id:'synthetic-root',name:'Élodie <img src=x onerror=alert(1)> Fiction',notes:'old-secret-only'});
 J.createRevision(state,{title:'historical-secret-only',notes:'Private checkpoint notes'});
 J.updatePerson(state,id,{notes:'current fictional note'});
 for(let i=0;i<31;i++)J.addPerson(state,{id:'fiction-repeat-'+i,name:'Common fictional name '+i});
 U.mount(host,{getState:()=>state,onOpen:(result)=>{open.push(result);return true;},canExport:()=>{exportsChecked++;return allowExport;}});
 const search=async(q,type='all')=>{
   $('ks-query').value=q;
   $('ks-type').value=type;
   await $('ks-search').click();
   return $('ks-results');
 };
 let res=await search('elodie','people');
 assert.match(flattened(res),/Élodie/);assert.match(flattened(res),/<img src=x/);
 assert.equal(walk(res).some(x=>x.tagName==='IMG'),false,'hostile result is text only');
 assert.equal(res.querySelectorAll('.ks-open').length,1);
 await res.querySelector('.ks-open').click();
 assert.equal(open.at(-1).id,id);assert.equal(open.at(-1).personId,id);
 for(const q of ['historical-secret-only','old-secret-only']){
   res=await search(q);assert.equal(res.querySelectorAll('.ks-open').length,0);
 }
 res=await search('common','people');const firstPage=flattened(res);
 assert.ok($('ks-next'),'next page control');assert.equal($('ks-next').disabled,false);
 await $('ks-next').click();assert.notEqual(flattened($('ks-results')),firstPage);
 await $('ks-prev').click();assert.equal(flattened($('ks-results')),firstPage);
 // Export summary explicitly. No names, IDs, raw notes, search query, or checkpoint metadata.
 const n=downloads.length;await $('ks-export-summary').click();
 assert.equal(downloads.length,n+1);
 const counts=JSON.parse(await downloads.at(-1).blob.text());
 assert.equal(counts.counts.people,32);assert.equal(counts.counts.checkpoints,1);
 for(const token of ['Élodie','synthetic-root','historical-secret-only','old-secret-only','common','current fictional note'])assert.ok(!JSON.stringify(counts).includes(token));
 // A detailed CSV needs both a discard/export guard and affirmative sharing confirmation.
 $('ks-csv-type').value='people';
 allowExport=false;await $('ks-export-summary').click();assert.equal(downloads.length,n+1);await $('ks-export-csv').click();assert.equal(downloads.length,n+1);assert.ok(exportsChecked>0);
 allowExport=true;nextConfirmation=false;await $('ks-export-csv').click();assert.equal(downloads.length,n+1);
 nextConfirmation=true;await $('ks-export-csv').click();assert.equal(downloads.length,n+2);
 const csv=await downloads.at(-1).blob.text();assert.match(csv,/Élodie/);assert.match(csv,/current fictional note/);assert.ok(!csv.includes('old-secret-only'));assert.ok(!csv.includes('historical-secret-only'));
 // Current mutation refreshes old results; do not show deleted records.
 await search('common','people');state=J.fromJSON(J.toJSON(state));J.removePerson(state,'fiction-repeat-0');
 U.sync('ru');assert.equal($('ks-results').querySelectorAll('.ks-open').length,20);assert.doesNotMatch(flattened($('ks-results')),/Common fictional name 0(?:\s|$)/);
 assert.equal($('ks-query').value,'common');
 // Replacement clears stale private query/results instead of rerunning them against new workspace.
 await search('elodie','people');
 state=J.empty();J.addPerson(state,{id:'replacement',name:'Replacement synthetic'});
 U.resetWorkspace();U.sync();
 assert.equal($('ks-query').value,'');
 assert.ok(!flattened(host).includes('Élodie'));
 assert.equal($('ks-results').querySelectorAll('.ks-open').length,0);
 U.setLanguage('en');assert.match(flattened(host),/Search/);
 res=await search('replacement','people');assert.match(flattened(res),/Replacement synthetic/);
 assert.equal(writes.length,0);assert.equal(external.length,0);
 // Exercise actual mounted JournalUI integration: real context navigation and dirty state.
 for(const f of ['research-time.js','journal-resources.js','scan-viewer.js','evidence-lab.js','research-ui.js','journal-ui.js'])load(f);
 ctx.KompasJournalUI.mount(host);
 await $('j-demo').click();
 $('journal-search').open=true;
 res=await search('Jordan Example','people');
 assert.equal(res.querySelectorAll('.ks-open').length,1);
 await res.querySelector('.ks-open').click();assert.equal($('j-person-select').value,'demo-parent-a');
 res=await search('demo-link-a','links');
 await res.querySelector('.ks-open').click();
 assert.equal($('j-person-select').value,'demo-root');assert.ok($('j-link-context-demo-link-a'));
 res=await search('demo-entry-b','entries');
 await res.querySelector('.ks-open').click();
 assert.equal($('j-person-select').value,'demo-ancestor');assert.ok($('j-entry-context-demo-entry-b'));
 res=await search('demo-task-a','tasks');await res.querySelector('.ks-open').click();assert.equal($('journal-research').open,true);
 res=await search('demo-evidence-a','evidence');await res.querySelector('.ks-open').click();
 assert.equal($('journal-evidence').hidden,false);assert.equal($('j-person-select').value,'demo-root');
 // Block exports and navigation if unsaved edits exist; declining navigation must retain the draft.
 const edit=walk($('j-person-context')).find(e=>e.tagName==='BUTTON'&&e.textContent==='Редактировать');
 assert.ok(edit);await edit.click();
 const journalForm=$('j-edit-form');const draftName=journalForm.querySelectorAll('input[name],textarea[name],select[name]').find(e=>e.name==='name');draftName.value='unsaved fictional draft';await journalForm.trigger('input');
 const beforeExports=downloads.length;
 await $('ks-export-summary').click();await $('ks-export-csv').click();assert.equal(downloads.length,beforeExports);
 res=await search('Morgan Example','people');nextConfirmation=false;await res.querySelector('.ks-open').click();
 assert.equal($('j-person-select').value,'demo-root');assert.equal(draftName.value,'unsaved fictional draft');assert.equal($('j-edit-form'),journalForm);
 nextConfirmation=true;await res.querySelector('.ks-open').click();assert.equal($('j-person-select').value,'demo-parent-b');
 await $('ks-export-summary').click();assert.equal(downloads.length,beforeExports+1);
 // Importing a new workspace must erase query/results including any earlier form state.
 await search('Morgan Example','people');
 const replacement={version:1,rootId:'new-synthetic',people:[{id:'new-synthetic',name:'New synthetic person'}],links:[],entries:[],importWarnings:[]};
 $('j-import-json').files=[file('synthetic.json',JSON.stringify(replacement))];await $('j-import-json').trigger('change');await wait();
 assert.equal($('ks-query').value,'');assert.equal($('ks-results').querySelectorAll('.ks-open').length,0);
 ctx.KompasJournalUI.setLanguage('en');assert.match(flattened($('journal-search')),/Search and export/);
 res=await search('New synthetic','people');await res.querySelector('.ks-open').click();assert.equal($('j-person-select').value,'new-synthetic');
 assert.equal(writes.length,0);assert.equal(external.length,0);
 console.log('Search/privacy UI DOM double passed: literal text, current-only search, paging, navigation callback and actual journal context, summary and CSV guard/consent, replacement reset, RU/EN, no implicit storage or external navigation.');
}
verify().catch(e=>{console.error(e);process.exitCode=1});
