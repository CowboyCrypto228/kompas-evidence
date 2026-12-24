/* Kompas Evidence v0.4: local document library and research fragments. */
(function(root){
"use strict";
let container,main,viewer,opts,ctx={personId:"",linkId:""},pending=null,lang="ru",draft=null,dirty=false,committing=false,notice="",bad=false,duplicateId=null,filter="",limit=40,attachedLimit=40;const K=()=>root.KompasJournal;
const L=(ru,en)=>lang==="ru"?ru:en;
const fields={
 title:["Название документа","Document title"],recordType:["Вид документа","Record type"],sourceName:["Источник / коллекция","Source / collection"],url:["Адрес источника","Source URL"],archive:["Архив","Archive"],fund:["Фонд","Fund"],inventory:["Опись","Inventory"],case:["Дело","File / unit"],folio:["Лист / страница","Folio / page"],originalStatus:["Проверка оригинала","Original review"],checkedDate:["Дата проверки","Date checked"],transcription:["Оригинальный текст / расшифровка","Original text / transcription"],translation:["Перевод","Translation"],notes:["Примечание","Notes"],
 fragment:["Фрагмент / где искать","Fragment / location"],quotation:["Цитата именно об этой связи / человеке","Quotation for this person or relationship"],argumentsFor:["Аргументы за","Evidence for"],argumentsAgainst:["Аргументы против","Evidence against"],frames:["Кадры","Frames"],coverage:["Проверено","Coverage reviewed"],unchecked:["Не проверено","Not yet checked"],
 not_reviewed:["Не проверен","Not reviewed"],index_only:["Только указатель / индекс","Index only"],original_reviewed:["Оригинал просмотрен","Original reviewed"],unavailable:["Недоступен","Unavailable"],personId:["Человек (необязательно)","Person (optional)"],linkId:["Связь (необязательно)","Relationship (optional)"]
};
const docKeys=["title","recordType","sourceName","url","archive","fund","inventory","case","folio","originalStatus","checkedDate","transcription","translation","notes"],evidenceKeys=["fragment","quotation","argumentsFor","argumentsAgainst","frames","coverage","unchecked","notes"],orig=["not_reviewed","index_only","original_reviewed","unavailable"];
const long=new Set(["transcription","translation","notes","quotation","argumentsFor","argumentsAgainst","coverage","unchecked"]);
const labels=k=>fields[k]?L(...fields[k]):k;
function el(tag,cls="",txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;}
function btn(txt,fn,cls="ev-btn",id){const n=el("button",cls,txt);n.type="button";if(id)n.id=id;n.addEventListener("click",fn);return n;}
function p(t,cls="ev-muted"){return el("p",cls,t);}
function actions(...children){const n=el("div","ev-actions");n.append(...children);return n;}
function state(){return opts?.getState?.()||{people:[],links:[],documents:[],evidence:[]};}
function list(k){return state()[k]||[];}
function person(id){const v=list("people").find(x=>x.id===id);return v?v.name||v.id:L("Не выбрано","Not selected");}
function link(id){return list("links").find(x=>x.id===id);}
function linkTitle(id){const r=link(id);return r?person(r.childId)+" → "+person(r.parentId):L("Не выбрано","Not selected");}
function doc(id){return list("documents").find(x=>x.id===id);}
function context(next){const c={personId:"",linkId:"",...(next||{})};if(!list("people").some(x=>x.id===c.personId))c.personId="";const r=link(c.linkId);if(!r)c.linkId="";else if(c.personId&&![r.childId,r.parentId].includes(c.personId))c.personId="";return {personId:c.personId||"",linkId:c.linkId||""};}
function same(a,b){return a.personId===b.personId&&a.linkId===b.linkId;}
function setNotice(t,isBad=false){notice=t;bad=isBad;const n=main?.querySelector("#ev-notice");if(n){n.textContent=t;n.classList.toggle("ev-error",isBad);}}
function errorText(e){const txt=e?.message;return typeof txt==="string"&&txt.length<200?txt:L("Не удалось сохранить. Проверьте поля.","Could not save. Check the fields.");}
function hasUnsaved(){return !!(dirty&&!committing);}
function resetDraft(){draft=null;dirty=false;duplicateId=null;}
function allowDiscard(){if(!hasUnsaved())return true;if(!root.confirm(L("Закрыть незавершённую форму документа? Несохранённые изменения будут потеряны.","Discard unsaved document form changes?")))return false;resetDraft();if(pending){ctx=context(pending);pending=null;}render();return true;}
function newDraft(type,data,id){if(!allowDiscard())return;draft={type,id:id||"",data:{...data}};dirty=false;duplicateId=null;render();main.querySelector("#ev-editor")?.scrollIntoView({block:"nearest",behavior:"smooth"});}
function startDoc(id){const existing=id?doc(id):null;if(id&&!existing)return;newDraft("document",existing||{title:"",originalStatus:"not_reviewed"},id);}
function startEvidence(docId,id){const existing=id?list("evidence").find(x=>x.id===id):null;if(!doc(docId)||id&&!existing)return;newDraft("evidence",existing||{documentId:docId,...ctx},id);}
function commit(fn){committing=true;try{const r=opts.onMutation(fn);if(r===false)throw new Error(L("Изменение отменено. Данные формы сохранены.","Change canceled. Draft retained."));return true;}finally{committing=false;}}
function setContextAfter(){if(pending){ctx=context(pending);pending=null;}else ctx=context(ctx);}
function field(key,value,options){
 const label=el("label","ev-field");label.append(el("span","",labels(key)));
 let n;
 if(options){n=el("select");for(const [v,t] of options){const o=el("option","",t);o.value=v;n.append(o);}}
 else {n=el(long.has(key)?"textarea":"input");if(long.has(key))n.rows=3;else n.type="text";n.maxLength=8000;if(key==="url")n.inputMode="url";if(key==="checkedDate")n.placeholder="YYYY-MM-DD";}
 n.name=key;n.value=value??"";n.required=key==="title";label.append(n);return label;
}
function formValues(form){const values={...draft.data};for(const n of form.querySelectorAll("input[name],textarea[name],select[name]"))values[n.name]=n.value;return values;}
function details(title,...children){const n=el("details","ev-details");n.append(el("summary","",title),...children);return n;}
function grid(keys,data){const n=el("div","ev-form-grid");for(const key of keys)n.append(field(key,data[key],key==="originalStatus"?orig.map(v=>[v,labels(v)]):null));return n;}
function renderEditor(){
 const box=el("section","ev-editor");box.id="ev-editor";
 if(!draft){box.hidden=true;return box;}
 const d=draft;const isDoc=d.type==="document";
 box.append(el("h3","",isDoc?(d.id?L("Редактировать документ","Edit document"):L("Новый документ","New document")):(d.id?L("Редактировать фрагмент","Edit evidence fragment"):L("Связать фрагмент с исследованием","Attach evidence fragment"))));
 const f=el("form","ev-form");f.id="ev-edit-form";
 if(isDoc){
  if(d.id&&list("evidence").some(e=>e.documentId===d.id))box.append(p(L("Изменения карточки документа будут видны во всех его привязках. Цитаты конкретных привязок не меняются.","Changes to this shared document will appear in all its attachments. Attachment-specific quotations remain unchanged.")));
  f.append(grid(["title","originalStatus"],d.data),details(L("Источник, шифр и текст (необязательно)","Source, archive reference and text (optional)"),grid(docKeys.filter(k=>!["title","originalStatus"].includes(k)),d.data)));
 }else{
  f.append(p((doc(d.data.documentId)?.title||L("Документ","Document"))));
  const g=el("div","ev-form-grid");
  g.append(field("personId",d.data.personId,[["",L("Не выбрано","Not selected")],...list("people").map(x=>[x.id,x.name||x.id])]),field("linkId",d.data.linkId,[["",L("Не выбрано","Not selected")],...list("links").map(x=>[x.id,linkTitle(x.id)])]));
  f.append(g,p(L("Выберите человека, связь или оба. Для выбранной связи человек должен быть одним из её участников.","Choose a person, a relationship, or both. The person must be an endpoint of the selected relationship.")),grid(["fragment","quotation"],d.data),details(L("Аргументы и объём проверки (необязательно)","Arguments and coverage (optional)"),grid(evidenceKeys.filter(k=>!["fragment","quotation"].includes(k)),d.data)));
 }
 const submit=el("button","ev-btn ev-primary",L("Сохранить","Save"));submit.type="submit";submit.id="ev-save";
 f.append(actions(submit,btn(L("Отменить","Cancel"),()=>{if(!allowDiscard())return;resetDraft();setContextAfter();render();})));
 for(const ev of ["input","change"])f.addEventListener(ev,()=>{dirty=true;draft.data=formValues(f);duplicateId=null;});
 f.addEventListener("submit",event=>{
  event.preventDefault();if(!draft||committing)return;const values=formValues(f);draft.data=values;dirty=true;
  if(isDoc){
   values.title=String(values.title||"").trim();
   if(!values.title){setNotice(L("Укажите название документа.","Enter a document title."),true);return;}
   if(values.url?.trim()&&!K().safeURL(values.url)&&values.url!==doc(d.id)?.url){setNotice(L("Укажите действительную ссылку HTTP или HTTPS.","Enter a valid HTTP or HTTPS URL."),true);return;}
   const duplicate=K().findDuplicateDocument?.(state(),values,d.id||undefined);
   if(duplicate){duplicateId=duplicate.id;setNotice(L("Такая ссылка или архивный шифр уже есть. Используйте существующий документ.","This URL or archive reference already exists. Reuse the existing document."),true);render();return;}
  }else{
   if(!values.personId&&!values.linkId){setNotice(L("Выберите человека или связь.","Choose a person or relationship."),true);return;}
   const r=link(values.linkId);if(values.linkId&&(!r||values.personId&&![r.childId,r.parentId].includes(values.personId))){setNotice(L("Человек не относится к выбранной связи.","The person is not part of the selected relationship."),true);return;}
  }
  try{
   let addedId="";
   commit(s=>{
    if(isDoc){if(d.id)K().updateDocument(s,d.id,values);else addedId=K().addDocument(s,values);}
    else {if(d.id)K().updateEvidence(s,d.id,values);else K().addEvidence(s,values);}
   });
   resetDraft();setContextAfter();setNotice(L("Сохранено в текущем журнале. Экспортируйте JSON или сохраните локально.","Saved in the current journal. Export JSON or save locally."));
   if(addedId&&(ctx.personId||ctx.linkId)){draft={type:"evidence",id:"",data:{documentId:addedId,...ctx}};}
   render();
   if(draft)main.querySelector("#ev-editor")?.scrollIntoView({block:"nearest",behavior:"smooth"});
  }catch(e){setNotice(errorText(e),true);}
 });
 if(duplicateId&&doc(duplicateId))box.append(p(L("Найдено: ","Found: ")+doc(duplicateId).title,"ev-warning"),btn(L("Использовать существующий документ","Reuse existing document"),()=>{const existingId=duplicateId;resetDraft();setContextAfter();startEvidence(existingId);},"ev-btn"));
 box.append(f);return box;
}
function showMeta(box,keys,v){const dl=el("dl","ev-meta");for(const k of keys){if(v[k])dl.append(el("dt","",labels(k)),el("dd","",v[k]));}if(dl.children.length)box.append(dl);}
function deleteDoc(id){if(!allowDiscard())return;const count=list("evidence").filter(e=>e.documentId===id).length;if(!root.confirm(L("Удалить документ и его привязки ("+count+")? Люди, связи и старые записи журнала останутся.","Delete this document and its "+count+" attachment(s)? People, relationships and older journal entries will remain.")))return;try{commit(s=>K().removeDocument(s,id));resetDraft();setContextAfter();setNotice(L("Документ удалён.","Document deleted."));render();}catch(e){setNotice(errorText(e),true);}}
function deleteEvidence(id){if(!allowDiscard()||!root.confirm(L("Удалить эту привязку? Сам документ останется в библиотеке.","Remove this attachment? The document remains in the library.")))return;try{commit(s=>K().removeEvidence(s,id));resetDraft();setContextAfter();setNotice(L("Привязка удалена.","Attachment removed."));render();}catch(e){setNotice(errorText(e),true);}}
function matchesContext(e){if(ctx.linkId)return e.linkId===ctx.linkId;if(ctx.personId){const r=link(e.linkId);return e.personId===ctx.personId||r&&[r.childId,r.parentId].includes(ctx.personId);}return false;}
function evidenceCard(e){
 const card=el("article","ev-evidence");card.append(el("h4","",doc(e.documentId)?.title||L("Документ","Document")));
 const parts=[];if(e.personId)parts.push(person(e.personId));if(e.linkId)parts.push(linkTitle(e.linkId));if(parts.length)card.append(p(parts.join(" · ")));
 if(e.quotation)card.append(el("blockquote","",e.quotation));if(e.fragment)card.append(p(e.fragment));
 const more=details(L("Детали фрагмента","Fragment details"));showMeta(more,evidenceKeys.filter(k=>!["quotation","fragment"].includes(k)),e);if(more.children.length>1)card.append(more);
 card.append(actions(btn(L("Редактировать","Edit"),()=>startEvidence(e.documentId,e.id),"ev-btn ev-mini"),btn(L("Удалить привязку","Remove attachment"),()=>deleteEvidence(e.id),"ev-btn ev-mini ev-danger")));return card;
}
function docCard(d){
 const card=el("article","ev-document"),top=el("div","ev-doc-top");top.append(el("h4","",d.title||L("Без названия","Untitled")),el("span","ev-badge ev-"+(orig.includes(d.originalStatus)?d.originalStatus:"not_reviewed"),labels(d.originalStatus||"not_reviewed")));card.append(top);
 const line=[d.recordType,d.sourceName,d.archive,[d.fund,d.inventory,d.case,d.folio].filter(Boolean).join(" / ")].filter(Boolean).join(" · ");if(line)card.append(p(line));
 const links=list("evidence").filter(e=>e.documentId===d.id);card.append(p(L("Привязок: ","Attachments: ")+links.length));
 if(d.url){const safe=K().safeURL(d.url);if(safe){const a=el("a","ev-external",L("Открыть источник","Open resource"));a.href=safe;a.target="_blank";a.rel="noopener noreferrer";a.addEventListener("click",ev=>{if(!root.confirm(L("Открыть внешний сайт? Он получит адрес запроса и обычные сетевые данные браузера.","Open an external site? It receives the request and ordinary browser network data.")))ev.preventDefault();});card.append(a);}else card.append(p(d.url));}
 const more=details(L("Реквизиты и текст","Reference and text"));showMeta(more,docKeys.filter(k=>!["title","originalStatus"].includes(k)),d);if(more.children.length>1)card.append(more);
 const all=details(L("Все привязки","All attachments")+" ("+links.length+")");for(const e of links.slice(0,40))all.append(evidenceCard(e));if(links.length>40)all.append(p(L("Показаны первые 40. Остальные доступны в соответствующей карточке исследования.","First 40 shown. Others are available in the relevant research context.")));if(links.length)card.append(all);
 card.append(actions(btn(L("Привязать фрагмент","Attach fragment"),()=>startEvidence(d.id),"ev-btn ev-primary"),btn(L("Редактировать","Edit"),()=>startDoc(d.id),"ev-btn ev-mini"),btn(L("Удалить","Delete"),()=>deleteDoc(d.id),"ev-btn ev-mini ev-danger")));return card;
}
function warnings(){if(!ctx.linkId||typeof K().basisWarnings!=="function")return null;const codes=K().basisWarnings(state(),ctx.linkId)||[];if(!codes.length)return null;const messages={missing_status_reason:[ "Добавьте обоснование статуса.","Add a status justification."],missing_linked_document:["Нет привязанного документа.","No document attached."],missing_reviewed_original:["Нет отметки о просмотренном оригинале.","No reviewed original recorded."],missing_specific_excerpt:["Нет конкретной цитаты или фрагмента для связи.","No specific quotation or fragment for this relationship."]};const box=el("div","ev-warning");box.append(el("strong","",L("Нужна проверка основания","Review evidence basis")));for(const code of codes)box.append(p(messages[code]?L(...messages[code]):code));return box;}
function render(){
 if(!main||committing)return;
 main.replaceChildren();
 const intro=el("div","ev-header");intro.append(el("div","",L("Лаборатория доказательств","Evidence lab")),el("h2","",L("Документы и найденные фрагменты","Documents and evidence fragments")),p(L("Документ сохраняется один раз. Связывайте его с разными людьми и родительскими связями, записывая отдельную цитату и аргументы.","Save a document once. Reuse it for different people or parent relationships, recording a separate quotation and arguments.")));main.append(intro);
 const focus=el("section","ev-panel ev-context");focus.append(el("h3","",L("Текущее исследование","Current research")),p(ctx.linkId?linkTitle(ctx.linkId):ctx.personId?person(ctx.personId):L("Выберите человека или связь в дереве. Документы также можно добавлять в общую библиотеку.","Select a person or relationship in the tree. You may also add documents to the shared library.")));
 const warn=warnings();if(warn)focus.append(warn);const docCount=list("documents").length;focus.append(actions(btn(L("+ Новый документ","+ New document"),()=>startDoc(),"ev-btn ev-primary","ev-add-document")));
 if(docCount){const select=el("select");select.id="ev-reuse-select";const empty=el("option","",L("Выберите документ из библиотеки","Choose a document from the library"));empty.value="";select.append(empty);for(const d of list("documents")){const o=el("option","",d.title||d.id);o.value=d.id;select.append(o);}const attach=btn(L("Привязать существующий","Reuse existing"),()=>{if(select.value)startEvidence(select.value);},"ev-btn","ev-attach-existing");const wrap=el("div","ev-reuse");wrap.append(select,attach);focus.append(wrap);}
 const related=list("evidence").filter(matchesContext);focus.append(el("h4","",L("Найденные фрагменты","Attached fragments")+" ("+related.length+")"));
 if(!related.length)focus.append(p(L("Привязок пока нет. Это не означает, что историческое доказательство отсутствует.","No attachments yet. That does not establish the absence of historical evidence.")));else {for(const e of related.slice(0,attachedLimit))focus.append(evidenceCard(e));if(related.length>attachedLimit)focus.append(btn(L("Показать ещё","Show more"),()=>{attachedLimit+=40;render();}));}
 main.append(focus);
 const n=el("div",bad?"ev-notice ev-error":"ev-notice",notice);n.id="ev-notice";n.setAttribute("role","status");n.setAttribute("aria-live","polite");main.append(n,renderEditor());
 const library=el("section","ev-panel");library.id="ev-library";library.append(el("h3","",L("Библиотека документов","Document library")+" ("+docCount+")"));
 if(!docCount)library.append(p(L("Добавьте первый документ. Метаданные, расшифровки и привязки сохраняются в JSON, а файлы изображений — нет.","Add the first document. Metadata, transcriptions and attachments are saved in JSON; image files are not.")));
 else {
  const search=el("input","ev-search");search.type="search";search.placeholder=L("Найти документ…","Find a document…");search.setAttribute("aria-label",search.placeholder);search.value=filter;
  const cards=el("div","ev-doc-list");function drawList(){cards.replaceChildren();const q=filter.toLocaleLowerCase();const found=list("documents").filter(d=>!q||[d.title,d.sourceName,d.archive,d.fund,d.inventory,d.case,d.folio].join(" ").toLocaleLowerCase().includes(q));for(const d of found.slice(0,limit))cards.append(docCard(d));if(!found.length)cards.append(p(L("Ничего не найдено.","No matching documents.")));if(found.length>limit)cards.append(btn(L("Показать ещё","Show more"),()=>{limit+=40;drawList();}));}
  search.addEventListener("input",()=>{filter=search.value;limit=40;drawList();});library.append(search,cards);drawList();
 }
 library.append(p(L("Статусы оригинала и связь — ваши исследовательские отметки. Наличие документа или фрагмента не доказывает родство автоматически.","Original review and relationship statuses are your research labels. A document or fragment does not automatically prove kinship.")));
 main.append(library);
}
function mount(target,options){if(!target||!options?.getState||!options?.onMutation)return;container=target;opts=options;ctx=context(options.getContext?.());main=el("div","ev-main");viewer=el("div","ev-viewer-host");viewer.id="evidence-scan-viewer";container.classList.add("evidence-lab");container.replaceChildren(main,viewer);render();if(root.KompasScanViewer?.mount)root.KompasScanViewer.mount(viewer,lang);}
function sync(next,language){if(!container)return;if(language==="ru"||language==="en"){lang=language;root.KompasScanViewer?.setLanguage?.(lang);}let c=context(next===undefined?ctx:next);if(next===undefined&&(!c.personId&&!c.linkId||ctx.linkId&&!c.linkId))c=context(opts.getContext?.());if(committing){if(!same(c,ctx))pending=c;return;}if(dirty){if(same(c,ctx))pending=null;else pending=c;return;}if(!same(c,ctx)){resetDraft();attachedLimit=40;}ctx=c;pending=null;render();}
function focus(next){if(!container)return false;const c=context(next);if(!same(c,ctx)){if(!allowDiscard())return false;resetDraft();attachedLimit=40;}ctx=c;pending=null;render();container.scrollIntoView?.({behavior:"smooth",block:"start"});return true;}
function setLanguage(next){if(next!=="ru"&&next!=="en")return;if(next!==lang){if(dirty&&!allowDiscard())return;lang=next;root.KompasScanViewer?.setLanguage?.(lang);render();}}
function resetWorkspace(){resetDraft();pending=null;ctx={personId:"",linkId:""};filter="";limit=40;attachedLimit=40;notice="";bad=false;if(container)render();}
root.KompasEvidenceLab={mount,sync,focus,hasUnsaved,allowDiscard,setLanguage,resetWorkspace};
})(globalThis);
