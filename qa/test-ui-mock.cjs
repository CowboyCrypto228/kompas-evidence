#!/usr/bin/env node
"use strict";
/* UI state-flow test with a deliberately small DOM test double.
 * No layout, CSP enforcement, real file picker, or actual downloads are
 * exercised here. Use a browser for those checks. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {TextDecoder, TextEncoder} = require("node:util");
const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const offline = process.argv[2];
const html = fs.readFileSync(offline || path.join(dist, "index.html"), "utf8");
const objects = new Map(), downloads = [], navigations = [];
let confirmChoice=false;

class Element {
  constructor(tag = "") {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.listeners = new Map();
    this.attributes = {};
    this.classList = {toggle() {}, add() {}, remove() {}, contains() {return false;}};
    this.dataset = {};
    this.textContent = "";
    this.value = "";
    this.checked = false;
    this.disabled = false;
    this.hidden = false;
  }
  append(...children) {
    for (const child of children) {
      if (child.tagName === "#FRAGMENT") this.children.push(...child.children);
      else this.children.push(child);
    }
  }
  replaceChildren(...nodes) {this.children=[]; this.append(...nodes);}
  addEventListener(name, fn) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(fn);
  }
  async trigger(name, extra={}) {
    for (const fn of this.listeners.get(name)||[]) {
      await fn({target:this, preventDefault(){}, stopPropagation(){}, ...extra});
    }
  }
  click() {
    if (this.tagName === "A" && this.download) {
      downloads.push({filename:this.download, data:objects.get(this.href)});
    } else if(this.tagName === "A" && this.href){
      navigations.push(this.href);
    } else return this.trigger("click");
  }
  setAttribute(key,val){this.attributes[key]=String(val);}
  querySelector(){return this.inner ||= new Element("span");}
  focus(){}
  scrollIntoView(){}
  remove(){}
  contains(){return false;}
}

const document = {
  nodes:new Map(), addEventListener(){}, documentElement:new Element("html"), body:new Element("body"),
  getElementById(id){return this.nodes.get(id)||null;},
  createElement(tag){return new Element(tag);},
  createTextNode(text){const n=new Element("#text"); n.textContent=String(text); return n;},
  createDocumentFragment(){return new Element("#fragment");},
  querySelectorAll(sel){
    let key=sel.match(/^\[data-i18n(-placeholder)?\]$/);
    if(!key) return [];
    const dataKey=key[1]?"i18nPlaceholder":"i18n";
    const regexp=key[1]?/data-i18n-placeholder="([^"]+)"/g:/data-i18n="([^"]+)"/g;
    return [...html.matchAll(regexp)].map(m=>{let n=new Element("span");n.dataset[dataKey]=m[1];return n;});
  }
};
for(const m of html.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi)) {
  const e=new Element(m[1]); e.hidden=/\shidden\b/.test(m[0]); e.disabled=/\sdisabled\b/.test(m[0]); document.nodes.set(m[2],e);
}
document.getElementById("kind-filter").value="changes";
document.getElementById("citation-filter").value="all";
const sandbox = {
  document, console, TextDecoder, TextEncoder, Intl, Blob, navigator:{},
  confirm(){return confirmChoice;},
  URL:{
    createObjectURL(blob){const url="blob:test/"+objects.size;objects.set(url,blob);return url;},
    revokeObjectURL(){}
  },
  setTimeout(fn,ms){if(ms>=1000)return;return setTimeout(fn,ms);},
  clearTimeout
};
// Audit regression suite keeps the journal as a deliberately tiny stub; the
// separate journal UI suite exercises the actual new workspace.
const journalCalls={mounts:0,language:null}, matchCalls={mounts:0,language:null};
sandbox.KompasJournalUI={
  mount(root){assert.equal(root,document.getElementById("journal-root"));journalCalls.mounts++;},
  setLanguage(lang){journalCalls.language=lang;}
};
sandbox.KompasMatchUI={
  mount(root,lang){assert.equal(root,document.getElementById("match-root"));matchCalls.mounts++;matchCalls.language=lang;},
  setLanguage(lang){matchCalls.language=lang;}
};
sandbox.window=sandbox;
const ctx=vm.createContext(sandbox);
if (offline) {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.equal(scripts.length,11);
  for (const i of [0,1,3,10])vm.runInContext(scripts[i][1],ctx,{filename:"offline-inline-"+i+".js"});
} else {
  for (const file of ["core.js","demo-data.js","journal-resources.js","app.js"]) {
    vm.runInContext(fs.readFileSync(path.join(dist,file),"utf8"),ctx,{filename:file});
  }
}
const $=id=>document.getElementById(id);
function flattened(el){return [el.textContent,...el.children.map(flattened)].join(" ");}
function syntheticFile(name,text){
  const a=new TextEncoder().encode(text);
  return {name,size:a.byteLength,arrayBuffer:async()=>a.buffer};
}

(async()=>{
  assert.equal($("audit-btn").disabled,true,"initial audit disabled");
  assert.equal($("results").hidden,true,"initial results hidden");
  assert.equal($("journal-root").hidden,false,"journal is default");
  assert.equal(journalCalls.mounts,1,"journal mounts on startup");
  await $("journal-tab").trigger("click");
  assert.equal($("main").hidden,true);
  assert.equal($("journal-root").hidden,false);
  assert.equal(journalCalls.mounts,1);
  await $("audit-tab").trigger("click");
  assert.equal($("main").hidden,false);
  assert.equal($("journal-root").hidden,true);
  await $("journal-tab").trigger("click");
  assert.equal(journalCalls.mounts,1,"journal not remounted");
  assert.equal($("match-root").hidden,true);
  await $("match-tab").trigger("click");
  assert.equal($("match-root").hidden,false);
  assert.equal($("journal-root").hidden,true);
  assert.equal($("main").hidden,true);
  assert.equal($("match-tab").attributes["aria-pressed"],"true");
  assert.equal(matchCalls.mounts,1);
  assert.equal(matchCalls.language,"ru");
  await $("journal-tab").trigger("click");
  await $("match-tab").trigger("click");
  assert.equal(matchCalls.mounts,1,"matcher not remounted");
  await $("audit-tab").trigger("click");
  assert.equal($("match-root").hidden,true);
  await $("demo-btn").trigger("click");
  assert.equal($("results").hidden,false,"fictional demo shows results");
  assert.equal($("metrics").children.length,6);
  assert.deepEqual($("metrics").children.slice(0,3).map(metric=>metric.children[0].textContent),["4","1","1"]);
  assert.equal($("relationship-list").children.length,5,"default changes filter excludes retained");
  $("kind-filter").value="all";
  await $("kind-filter").trigger("change");
  assert.equal($("relationship-list").children.length,6);
  $("kind-filter").value="removed";
  await $("kind-filter").trigger("change");
  assert.equal($("relationship-list").children.length,1);
  assert.match(flattened($("relationship-list")),/Robin/);
  $("kind-filter").value="all";
  $("warnings-filter").checked=true;
  await $("warnings-filter").trigger("change");
  assert.equal($("relationship-list").children.length,1,"one synthetic chronology warning");
  $("warnings-filter").checked=false;
  $("citation-filter").value="family_citation_only";
  await $("citation-filter").trigger("change");
  assert.equal($("relationship-list").children.length,1,"source filter");
  $("citation-filter").value="all";
  $("search-input").value="Casey";
  await $("search-input").trigger("input");
  await new Promise(resolve=>setTimeout(resolve,170));
  assert.equal($("relationship-list").children.length,1,"search filter");
  await $("lang-en").trigger("click");
  assert.equal(document.documentElement.lang,"en");
  assert.equal(journalCalls.language,"en");
  assert.equal(matchCalls.language,"en");
  assert.equal($("match-tab").textContent,"Identity matching");
  assert.equal($("journal-tab").textContent,"Tree and journal");
  assert.equal($("lang-en").attributes["aria-pressed"],"true");
  assert.match($("review-badge").textContent,/Review required/i);
  await $("download-summary").trigger("click");
  assert.equal(downloads.at(-1).filename,"kompas-summary.json");
  const summary=JSON.parse(await downloads.at(-1).data.text());
  assert.equal(summary.added,4);
  assert.ok(!JSON.stringify(summary).includes("Casey"));
  assert.equal($("download-json").disabled,true,"requires explicit export confirmation");
  $("export-confirm").checked=true;
  await $("export-confirm").trigger("change");
  assert.equal($("download-json").disabled,false);
  await $("download-json").trigger("click");
  const details=JSON.parse(await downloads.at(-1).data.text());
  assert.equal(details.rows.length,6,"detailed export includes all, not merely filtered rows");
  await $("download-csv").trigger("click");
  const csv=await downloads.at(-1).data.text();
  assert.match(csv,/Casey/);
  assert.match(csv,/"'@I/,"spreadsheet formula prefix escaped");
  await $("clear-btn").trigger("click");
  assert.equal($("results").hidden,true);
  assert.equal($("audit-btn").disabled,true);
  assert.equal($("stable-ids").checked,false);
  $("before-input").files=[syntheticFile("fiction-before.ged",ctx.KompasDemo.before)];
  await $("before-input").trigger("change");
  $("after-input").files=[syntheticFile("fiction-after.ged",ctx.KompasDemo.after)];
  await $("after-input").trigger("change");
  assert.equal($("audit-btn").disabled,true,"unchecked stable IDs prevent custom audit");
  $("stable-ids").checked=true;
  await $("stable-ids").trigger("change");
  assert.equal($("audit-btn").disabled,false);
  await $("audit-btn").trigger("click");
  assert.equal($("results").hidden,false,"two custom files audited");
  $("after-input").files=[syntheticFile("invalid.ged","not GEDCOM")];
  await $("after-input").trigger("change");
  $("stable-ids").checked=true;
  await $("stable-ids").trigger("change");
  await $("audit-btn").trigger("click");
  assert.equal($("results").hidden,true);
  assert.equal($("error-box").hidden,false);
  assert.match($("error-box").textContent,/GEDCOM/);

  await $("clear-btn").trigger("click");
  await $("before-card").trigger("drop",{dataTransfer:{files:[
    syntheticFile("one.ged",ctx.KompasDemo.before),
    syntheticFile("two.ged",ctx.KompasDemo.before)]}});
  assert.equal($("error-box").hidden,false,"multi-file drop rejected");
  await $("before-card").trigger("drop",{dataTransfer:{files:[syntheticFile("one.ged",ctx.KompasDemo.before)]}});
  const hostile=ctx.KompasDemo.after.replace("Casey /Example/","<img src=x onerror=alert(1)> /Example/").replace("Drew /Example/","=HYPERLINK(1) /Example/");
  await $("after-card").trigger("drop",{dataTransfer:{files:[syntheticFile("two.ged",hostile)]}});
  await new Promise(resolve=>setTimeout(resolve,20));
  $("stable-ids").checked=true;
  await $("stable-ids").trigger("change");
  await $("audit-btn").trigger("click");
  assert.equal($("results").hidden,false);
  assert.match(flattened($("relationship-list")),/<img src=x onerror=alert\(1\)>/,"user markup is literal text");
  $("export-confirm").checked=true;
  await $("export-confirm").trigger("change");
  await $("download-csv").trigger("click");
  assert.match(await downloads.at(-1).data.text(),/"'=HYPERLINK/,"formula-like name protected");
  // Catalog uses only manual external navigation. Confirmed URLs are captured
  // by the test double, NEVER opened in this test.
  const resources=new Element("div");
  ctx.KompasResources.mount(resources,"en");
  function descendants(node){return [node,...node.children.flatMap(descendants)];}
  assert.ok(ctx.KompasResources.catalog.length>=15,"research catalog populated");
  const fields=descendants(resources).filter(n=>n.tagName==="TEXTAREA");
  fields[0].value="Fictional Ancestor";await fields[0].trigger("input");
  fields[1].value="Fictional Parish";await fields[1].trigger("input");
  const generated=descendants(resources).find(n=>n.tagName==="BUTTON"&&n.textContent==="Generate");
  assert.ok(generated,"generate search action");
  await generated.trigger("click");
  const queryBox=descendants(resources).find(n=>n.readOnly&&n.value.includes("Fictional Ancestor"));
  assert.ok(queryBox,"query generated locally");
  const search=descendants(resources).find(n=>n.tagName==="BUTTON"&&n.textContent==="Search Google");
  confirmChoice=false;
  await search.trigger("click");assert.equal(navigations.length,0,"denied external search performs no navigation");
  confirmChoice=true;
  await search.trigger("click");assert.equal(navigations.length,1,"explicitly confirmed search navigates once");
  assert.match(decodeURIComponent(navigations[0]),/Fictional Ancestor/);
  confirmChoice=false;
  ctx.KompasResources.setLanguage("ru");
  assert.match(flattened(resources),/Источники и инструменты поиска/);
  console.log("Resource catalog test-double checks passed (query generated locally; explicit denial/approval; no live external request).");
  console.log((offline?"Offline single-file ":"Static assets ")+"DOM test-double state-flow checks passed: demo, metrics, filters, locale, summary/detail/CSV exports, clear, two synthetic file reads, stable-ID gating, malformed input, drop/multi-drop, literal hostile markup and formula escaping.");
})().catch(err=>{console.error(err);process.exitCode=1;});
