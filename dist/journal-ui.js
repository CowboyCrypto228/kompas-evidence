/* Kompas Evidence: local research journal UI. No network, no implicit persistence. */
(function(root){
"use strict";
const K=()=>root.KompasJournal, STORE="kompas-evidence-journal-v1";
let host,main,resources,evidenceHost,researchHost,researchDisclosure,researchSummaryEl,researchMounted=false,researchPerson=null,searchHost,searchDisclosure,searchSummaryEl,searchMounted=false,state,lang="ru",selected=null,editor=null,dirty=false,depth=6,notice="",error=false,mounted=false,operation=0,formDirty=false,labMounted=false,labPerson=null;
const L=(r,e)=>lang==="ru"?r:e;
const T={
 name:["Имя / ФИО","Name"],birthDate:["Дата рождения","Birth date"],birthPlace:["Место рождения","Birth place"],deathDate:["Дата смерти","Death date"],notes:["Заметка","Notes"],role:["Роль / обозначение","Parent role"],kind:["Тип связи","Relationship type"],status:["Статус вывода","Research status"],statusReason:["Почему вы выбрали этот статус?","Why did you choose this status?"],
 sourceName:["Название источника","Source title"],url:["Ссылка на источник","Source URL"],archive:["Название архива","Archive"],fund:["Фонд","Fund"],inventory:["Опись","Inventory"],case:["Дело","File / unit"],folio:["Лист / страница","Folio / page"],frames:["Кадры / диапазон","Frames / range"],coverage:["Проверенные поля и записи","Fields and records checked"],unchecked:["Непроверенные записи / пропуски","Unchecked records / gaps"],checkedDate:["Дата проверки","Checked date"],outcome:["Исход поиска","Search outcome"],quotation:["Цитата / точная запись","Quotation / transcription"],argumentsFor:["Аргументы за","Evidence for"],argumentsAgainst:["Аргументы против","Evidence against"],nextTask:["Следующие действия / доступ","Next task / access needed"],query:["Запрос / варианты имён","Search query / name variants"],
 unknown:["Не установлено","Unknown"],biological:["Биологическая (заявлено)","Biological (claimed)"],adoptive:["Усыновление","Adoptive"],foster:["Приёмная семья","Foster"],social:["Социальная","Social"],step:["Отчим / мачеха","Step"],disputed:["Оспаривается","Disputed"],
 confirmed:["Подтверждено","Confirmed"],probable:["Вероятно","Probable"],hypothesis:["Гипотеза","Hypothesis"],
 positive:["Найдена запись","Record found"],negative:["Ничего не найдено","No result"],conflict:["Противоречие","Conflict"],blocked:["Нужен доступ","Access blocked"],planned:["Запланировано","Planned"]
};
const tr=k=>T[k]?L(...T[k]):k;
const statuses=["hypothesis","probable","confirmed"],kinds=["unknown","biological","adoptive","foster","social","step","disputed"],outcomes=["planned","positive","negative","conflict","blocked"];
const personFields=["name","birthDate","birthPlace","deathDate","notes"],entryFields=["sourceName","url","archive","fund","inventory","case","folio","frames","coverage","unchecked","checkedDate","outcome","quotation","notes","argumentsFor","argumentsAgainst","nextTask","query"];
const longFields=new Set(["statusReason","notes","coverage","unchecked","quotation","argumentsFor","argumentsAgainst","nextTask","query"]);
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=String(text);return e;}
function btn(text,fn,cls="j-button",id){const b=node("button",cls,text);b.type="button";if(id)b.id=id;b.addEventListener("click",fn);return b;}
function h(tag,text){return node(tag,"",text);}
function para(s,cls="j-muted"){return node("p",cls,s);}
function group(...items){const a=node("div","j-actions");a.append(...items);return a;}
function codeOf(err){return err&&typeof err.message==="string"&&err.message.length<220?err.message:L("Не удалось выполнить действие.","Action could not be completed.");}
function setNotice(msg,bad=false){notice=msg;error=bad;const el=main?.querySelector("#j-notice");if(el){el.textContent=msg;el.classList.toggle("j-error",bad);}}
function markDirty(){dirty=true;setNotice(L("Изменения ещё не сохранены. Экспортируйте JSON или сохраните локальную копию.","Unsaved changes. Export JSON or save a local copy."));}
function labDirty(){return !!root.KompasEvidenceLab?.hasUnsaved?.();}
function allowLabDiscard(){return !labDirty()||root.KompasEvidenceLab.allowDiscard();}
function researchDirty(){return !!root.KompasResearchUI?.hasUnsaved?.();}
function allowResearchDiscard(){return !researchDirty()||root.KompasResearchUI.allowDiscard();}
function dataPresent(){return state&&(state.people.length||state.links.length||state.entries.length||(state.documents||[]).length||(state.tasks||[]).length||(state.hypotheses||[]).length||(state.revisions||[]).length);}
function clearScan(){root.KompasScanViewer?.clear?.();}
function resetLabContext(){labPerson=undefined;root.KompasEvidenceLab?.resetWorkspace?.();clearScan();}
function resetWorkspaceContext(){resetLabContext();researchPerson=undefined;root.KompasResearchUI?.resetWorkspace?.();root.KompasSearchUI?.resetWorkspace?.();}
function focusResearch(personId,linkId=""){if(!allowCloseEditor()||!allowLabDiscard())return;editor=null;formDirty=false;renderEditor();if(researchDisclosure)researchDisclosure.open=true;root.KompasResearchUI?.focus?.({personId,linkId});researchHost?.scrollIntoView?.({block:"nearest"});}
function focusEvidence(personId,linkId=""){if(!allowCloseEditor()||!allowResearchDiscard())return;editor=null;formDirty=false;renderEditor();root.KompasEvidenceLab?.focus?.({personId,linkId});}
function basisText(code){const labels={missing_status_reason:["Не записано обоснование статуса.","No reason for the status is recorded."],missing_linked_document:["Нет документа, прикреплённого к этой связи в лаборатории.","No document attached to this relationship in the lab."],missing_reviewed_original:["Ни у одного прикреплённого к этой связи документа не отмечена проверка оригинала.","No document attached to this relationship is marked as original reviewed."],missing_specific_excerpt:["В привязках документа к этой связи не указана конкретная цитата или фрагмент.","No specific quote or excerpt is recorded in the attachments to this relationship."]};return labels[code]?L(...labels[code]):code;}
function labMutation(fn){if(!allowCloseEditor()||!allowResearchDiscard())return false;operation++;const previous=state;try{state=K().normalize(state);fn(state);state=K().normalize(state);markDirty();editor=null;formDirty=false;render();return true;}catch(e){state=previous;throw e;}}

function researchMutation(fn,options={}){if(!allowCloseEditor()||!allowLabDiscard())return false;operation++;const previous=state,previousSelected=selected;try{const draft=K().normalize(state);fn(draft);state=K().normalize(draft);}catch(e){state=previous;selected=previousSelected;throw e;}if(options.replace===true){selected=state.rootId||state.people[0]?.id||null;resetWorkspaceContext();}markDirty();editor=null;formDirty=false;render();return true;}
function guardReplace(){return ((!dataPresent()&&!formDirty&&!labDirty()&&!researchDirty())||root.confirm(L("Заменить текущий журнал? Несохранённые данные будут потеряны. Сначала можно скачать JSON.","Replace the current journal? Unsaved data will be lost. Export JSON first if needed.")))&&allowLabDiscard()&&allowResearchDiscard();}
function getPerson(id){return state.people.find(p=>p.id===id);}
function getLink(id){return state.links.find(l=>l.id===id);}
function titlePerson(id){const p=getPerson(id);return p?p.name||id:L("Неизвестно","Unknown");}
function allowCloseEditor(){return !formDirty||root.confirm(L("Закрыть незавершённую форму? Изменения в ней будут потеряны.","Close the unfinished form? Its changes will be lost."));}
function selectPerson(id){if(!getPerson(id)||!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return false;operation++;selected=id;editor=null;formDirty=false;render();return true;}
// Search results point to existing local records. Navigation selects a context,
 // rather than implying an exact document or hypothesis has been opened.
function jumpTo(target){if(!target)return;target.tabIndex=-1;target.focus?.({preventScroll:true});target.scrollIntoView?.({block:"start"});}
function openSearchResult(result){
 if(!result||!["people","links","entries","documents","evidence","tasks","hypotheses"].includes(result.type))return false;
 if(!state[result.type]?.some(x=>x.id===result.id))return false;
 const linkId=result.type==="links"?result.id:result.linkId||"";
 const link=getLink(linkId);
 const personId=result.type==="people"?result.id:link?.childId||result.personId||"";
 if(personId&&getPerson(personId)){if(!selectPerson(personId))return false;}
 else {if(!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return false;operation++;editor=null;formDirty=false;renderEditor();}
 if(result.type==="documents"||result.type==="evidence"){
  if(!root.KompasEvidenceLab?.focus)return false;
  evidenceHost.hidden=false;const focused=root.KompasEvidenceLab.focus({personId:getPerson(personId)?personId:"",linkId:link?.id||""})!==false;if(focused)jumpTo(result.type==="documents"?document.getElementById("ev-library")||evidenceHost:evidenceHost);return focused;
 }
 if(result.type==="tasks"||result.type==="hypotheses"){
  if(!root.KompasResearchUI?.focus)return false;
  researchDisclosure.open=true;const focused=root.KompasResearchUI.focus({personId:getPerson(personId)?personId:"",linkId:link?.id||"",tab:result.type})!==false;if(focused)jumpTo(researchHost);return focused;
 }
 if(!getPerson(personId))return false;
 const target=result.type==="links"?document.getElementById("j-link-context-"+result.id):result.type==="entries"?document.getElementById("j-entry-context-"+result.id):null;
 jumpTo(target||document.getElementById("j-person-context"));
 return true;
}
function canExportSearch(){
 if(formDirty||labDirty()||researchDirty()){setNotice(L("Сначала сохраните форму или отмените редактирование.","Save the active form or cancel editing first."),true);return false;}return true;
}
function change(fn){if(!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return false;operation++;const old=state,oldSelected=selected;try{state=K().normalize(state);fn();state=K().normalize(state);markDirty();editor=null;formDirty=false;render();return true;}catch(e){state=old;selected=oldSelected;setNotice(codeOf(e),true);return false;}}
function choose(items,value,opts={}){const el=node("select");if(opts.blank!==undefined){const o=node("option","",opts.blank);o.value="";el.append(o);}for(const item of items){const [val,label]=Array.isArray(item)?item:[item,tr(item)];const o=node("option","",label);o.value=val;el.append(o);}el.value=value??"";return el;}
function field(label,control,key){const wrap=node("label","j-field");wrap.append(node("span","",label),control);if(key)control.name=key;return wrap;}
function inputField(key,value="",required=false){let c;if(key==="kind")c=choose(kinds,value);else if(key==="status")c=choose(statuses,value);else if(key==="outcome")c=choose(outcomes,value);else {c=node(longFields.has(key)?"textarea":"input");if(c.tagName==="TEXTAREA"){c.rows=3;}else{c.type=key==="checkedDate"?"text":"text";}c.value=value??"";c.maxLength=8000;if(key==="url")c.inputMode="url";if(key==="checkedDate")c.placeholder="YYYY-MM-DD";}
 c.required=required;return field(tr(key),c,key);
}
function readForm(form){const values={};for(const e of form.querySelectorAll("input[name],textarea[name],select[name]"))values[e.name]=e.value.trim();return values;}
function openEdit(spec){if(!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return;operation++;editor=spec;formDirty=false;renderEditor();main.querySelector("#j-editor")?.scrollIntoView({block:"nearest",behavior:"smooth"});}
function editPerson(id){openEdit({type:"person",id});}
function editLink(id,childId){openEdit({type:"link",id,childId});}
function editEntry(id,personId,linkId){openEdit({type:"entry",id,personId,linkId});}
function deletePerson(id){if(root.confirm(L("Удалить человека, связанные родительские связи и прикреплённые записи? Документы останутся в библиотеке; контрольные точки могут хранить прежние данные.","Delete this person, their links and attached entries? Documents stay in the library; checkpoints may retain earlier data."))){change(()=>{K().removePerson(state,id);if(selected===id)selected=state.rootId||state.people[0]?.id||null;});}}
function deleteLink(id){if(root.confirm(L("Удалить связь и прикреплённые записи? Документы останутся в библиотеке; контрольные точки могут хранить прежние данные.","Delete this relationship and its attached entries? Documents stay in the library; checkpoints may retain earlier data."))){change(()=>K().removeLink(state,id));}}
function deleteEntry(id){if(root.confirm(L("Удалить эту запись журнала?","Delete this journal entry?"))){change(()=>K().removeEntry(state,id));}}
function renderEditor(){
 const box=main.querySelector("#j-editor");if(!box)return;box.replaceChildren();box.hidden=!editor;if(!editor)return;
 const {type,id}=editor;let record={};
 if(type==="person")record=getPerson(id)||{};
 if(type==="link")record=getLink(id)||{childId:editor.childId||selected||state.rootId,kind:"unknown",status:"hypothesis"};
 if(type==="entry")record=state.entries.find(e=>e.id===id)||{personId:editor.personId||selected||state.rootId,linkId:editor.linkId||"",outcome:"planned",checkedDate:""};
 const form=node("form","j-form");form.id="j-edit-form";for(const type of ["input","change"])form.addEventListener(type,()=>{formDirty=true;operation++;});form.addEventListener("submit",ev=>{
  ev.preventDefault();if(!allowLabDiscard()||!allowResearchDiscard())return;operation++;const values=readForm(form),previous=state,previousSelected=selected;try{state=K().normalize(state);
   if(type==="person"){if(!values.name)throw new Error(L("Укажите имя.","Enter a name."));if(id)K().updatePerson(state,id,values);else {selected=K().addPerson(state,values);if(!state.rootId)K().setRoot(state,selected);}}
   if(type==="link"){
    const newName=values.newParent;delete values.newParent;
    if(!values.childId)throw new Error(L("Выберите ребёнка.","Choose the child."));
    if(newName&&values.parentId)throw new Error(L("Выберите существующего родителя или введите новое имя, не оба варианта.","Choose an existing parent or enter a new name, not both."));
    if(!values.parentId&&!newName)throw new Error(L("Выберите родителя или введите новое имя.","Select a parent or type a new name."));
    // Validate on a copy so adding a person and a failed link cannot leave an orphan.
    const draft=K().normalize(state);
    if(newName)values.parentId=K().addPerson(draft,{name:newName});
    if(id)K().updateLink(draft,id,values);else K().addLink(draft,values);state=draft;selected=values.childId;
   }
   if(type==="entry"){
    if(values.linkId&&!getLink(values.linkId))throw new Error(L("Связь не найдена.","Relationship not found."));
    if(values.linkId&&!values.personId)values.personId=getLink(values.linkId).childId;
    if(values.linkId&&![getLink(values.linkId).childId,getLink(values.linkId).parentId].includes(values.personId))throw new Error(L("Выберите человека, участвующего в этой связи.","Choose a person who belongs to this relationship."));
    if(!values.personId)throw new Error(L("Укажите человека или связь.","Choose a person or a link."));
    if(values.url&&!K().safeURL(values.url))throw new Error(L("Укажите корректную HTTP(S) ссылку без логина и пароля.","Enter a valid HTTP(S) URL without credentials."));
    if(id)K().updateEntry(state,id,values);else K().addEntry(state,values);selected=values.personId;
   }
   state=K().normalize(state);editor=null;formDirty=false;markDirty();render();
  }catch(err){state=previous;selected=previousSelected;setNotice(codeOf(err),true);}
 });
 const caption=type==="person"?L(id?"Редактировать человека":"Новый человек",id?"Edit person":"New person"):type==="link"?L(id?"Редактировать связь":"Добавить родителя",id?"Edit relationship":"Add a parent"):L(id?"Редактировать запись":"Новая запись поиска",id?"Edit journal entry":"New research entry");
 box.append(h("h3",caption));const grid=node("div","j-form-grid");
 const people=state.people.map(p=>[p.id,p.name||p.id]);const links=state.links.map(l=>[l.id,titlePerson(l.childId)+" → "+titlePerson(l.parentId)]);
 if(type==="person"){
  grid.append(inputField("name",record.name,true));const extra=node("details","j-advanced");extra.append(h("summary",L("Дополнительные сведения","Additional details")));for(const key of personFields.filter(k=>k!=="name"))extra.append(inputField(key,record[key]));grid.append(extra);
 }
 if(type==="link"){
  grid.append(field(L("Ребёнок","Child"),choose(people,record.childId,{blank:L("Выбрать человека","Choose person")}),"childId"));
  grid.append(field(L("Существующий родитель","Existing parent"),choose(people,record.parentId,{blank:L("Новый / неизвестен","New / not selected")}),"parentId"));
  const fresh=node("input");fresh.maxLength=8000;fresh.placeholder=L("Имя нового человека (или выберите выше)","Name of a new person (or choose above)");grid.append(field(L("Имя нового родителя","New parent's name"),fresh,"newParent"));
  grid.append(inputField("status",record.status||"hypothesis"));
  grid.append(inputField("statusReason",record.statusReason||""));
  const extra=node("details","j-advanced");extra.append(h("summary",L("Тип связи и заметки","Relationship type and notes")));for(const key of ["role","kind","notes"])extra.append(inputField(key,record[key]));grid.append(extra);
  box.append(para(L("Статус назначаете вы, а не программа. «Подтверждено» требует проверки самого доказательства.","You assign the status. “Confirmed” requires examining the actual evidence.")));
 }
 if(type==="entry"){
  grid.append(field(L("Человек","Person"),choose(people,record.personId,{blank:L("Выбрать человека","Choose person")}),"personId"));
  grid.append(field(L("Связь (необязательно)","Relationship (optional)"),choose(links,record.linkId,{blank:L("Запись о человеке","Person-level entry")}),"linkId"));
  for(const key of ["sourceName","outcome","notes"])grid.append(inputField(key,record[key]));
  const extra=node("details","j-advanced");extra.append(h("summary",L("Дополнительные сведения об источнике","Additional source details")));for(const key of entryFields.filter(k=>!["sourceName","outcome","notes"].includes(k)))extra.append(inputField(key,record[key]));grid.append(extra);
  box.append(para(L("Запишите также отрицательные результаты, диапазон кадров и сведения о непроверенных материалах.","Record negative results, frame ranges, and unchecked materials too.")));
 }
 form.append(grid);const submit=node("button","j-button j-primary",L("Сохранить запись","Save"));submit.type="submit";form.append(group(submit,btn(L("Отмена","Cancel"),()=>{if(!allowCloseEditor())return;editor=null;formDirty=false;renderEditor();})));box.append(form);
}
function treeCard(n,level=0){
 if(!n)return node("div","j-tree-empty",L("Неизвестный предок","Unknown ancestor"));
 const p=n.person||{},id=p.id;const wrap=node("div","j-tree-item");
 const card=node("div","j-tree-card"+(selected===id?" j-selected":""));const b=btn(p.name||id||L("Без имени","Unnamed"),()=>{if(selectPerson(id))jumpTo(document.getElementById("j-person-context"));},"j-person-button");
 card.append(b);if(p.birthDate||p.birthPlace)card.append(para([p.birthDate,p.birthPlace].filter(Boolean).join(" · ")));
 if(n.cycle||n.repeated||n.truncated)card.append(node("span","j-tag j-warning",n.cycle?L("Цикл","Cycle"):n.repeated?L("Повторная ветвь","Repeated ancestor"):L("Глубина ограничена","Depth limited")));
 wrap.append(card);
 if(n.cycle||n.repeated||(n.truncated&&!(n.parents||[]).length))return wrap;
 const parents=n.parents||[],branch=node("div","j-branches");branch.setAttribute("aria-label",L("Родительские ветви","Ancestor branches"));
 for(const item of parents){
  const child=node("div","j-branch");const l=item.link||{};
  const status=node("div","j-link-status j-status-"+(statuses.includes(l.status)?l.status:"hypothesis"));
  status.append(node("span","",tr(l.status||"hypothesis")),node("span","",l.role||tr(l.kind||"unknown")),btn(L("Связь","Link"),()=>editLink(l.id,id),"j-mini"));
  child.append(status,treeCard(item.node,level+1));branch.append(child);
 }
 for(let k=parents.length;k<2&&!n.truncated;k++){
  const gap=node("div","j-branch");const g=node("div","j-unknown");g.append(h("strong",L("Неизвестный родитель","Unknown parent")),btn(L("+ Добавить"," + Add"),()=>editLink(null,id),"j-mini"));gap.append(g);branch.append(gap);
 }
 wrap.append(branch);return wrap;
}
function renderTree(){
 const sec=node("section","j-panel");
 const header=node("div","j-panel-head");header.append(h("h2",L("Дерево предков","Ancestor tree")),btn(L("+ Человек"," + Person"),()=>editPerson(null),"j-button j-primary","j-add-person"));sec.append(header);
 const roots=state.people.map(p=>[p.id,p.name||p.id]);const selector=choose(roots,state.rootId,{blank:L("Выберите корень","Select root")});selector.id="j-root-select";selector.addEventListener("change",()=>{if(!change(()=>{K().setRoot(state,selector.value||null);selected=selector.value||null;}))selector.value=state.rootId||"";});
 const d=choose([["3","3"],["6","6"],["9","9"],["12","12"]],String(depth));d.id="j-depth";d.addEventListener("change",()=>{if(!allowCloseEditor()||!allowLabDiscard()){d.value=String(depth);return;}editor=null;formDirty=false;depth=Number(d.value);render();});
 const filters=node("div","j-controls");filters.append(field(L("Корень дерева","Root person"),selector),field(L("Поколения вверх","Generations up"),d));sec.append(filters,para(L("Неизвестные родители показаны пунктиром; статусы и типы связей определяет исследователь. Повторы и циклы останавливаются.","Unknown parents are dashed; the researcher assigns statuses and relationship types. Repeated branches and cycles stop.")));
 if(!state.rootId){sec.append(node("div","j-empty",L("Добавьте человека или загрузите GEDCOM. Затем выберите корень.","Add a person or import a GEDCOM, then select the root.")));return sec;}
 const canvas=node("div","j-tree-scroll");canvas.tabIndex=0;canvas.setAttribute("aria-label",L("Дерево, прокрутка по горизонтали","Tree, horizontal scrolling"));
 try{const result=K().tree(state,state.rootId,{maxDepth:depth,maxNodes:220});canvas.append(treeCard(result));}catch(e){canvas.append(para(codeOf(e),"j-error"));}
 sec.append(canvas,para(L("На телефоне прокручивайте дерево по горизонтали. Нажмите на имя, чтобы открыть журнал человека.","On mobile, scroll the tree sideways. Tap a name to open that person's journal.")));return sec;
}
function renderEntry(e){
 const box=node("article","j-entry");box.id="j-entry-context-"+e.id;const head=node("div","j-entry-head");head.append(h("h4",e.sourceName||L("Запись без названия","Untitled entry")),node("span","j-tag j-outcome-"+e.outcome,tr(e.outcome)));box.append(head,para((e.checkedDate||L("Дата не указана","No date"))+" · "+titlePerson(e.personId)+(e.linkId?" · "+L("Связь: ","Link: ")+titlePerson(getLink(e.linkId)?.parentId):"")));
 if(e.url){const u=String(e.url);try{const safe=K().safeURL(u);const url=safe?new URL(safe):null;if(url){const a=node("a","j-external",L("Открыть источник","Open source"));a.href=url.href;a.target="_blank";a.rel="noopener noreferrer";a.addEventListener("click",ev=>{if(!root.confirm(L("Открыть внешний сайт? Сайт получит адрес запроса и обычные сетевые данные браузера.","Open an external site? It receives the request and ordinary browser network data.")))ev.preventDefault();});box.append(a);}else box.append(para(u));}catch{box.append(para(u));}}
 const d=node("dl","j-details");
 for(const key of entryFields){if(["sourceName","checkedDate","outcome","url"].includes(key)||!e[key])continue;d.append(node("dt","",tr(key)),node("dd","",e[key]));}
 if(e.url)d.append(node("dt","",tr("url")),node("dd","",e.url));
 if(d.children.length)box.append(d);box.append(group(btn(L("Редактировать","Edit"),()=>editEntry(e.id,e.personId,e.linkId),"j-mini"),btn(L("Удалить","Delete"),()=>deleteEntry(e.id),"j-mini j-danger")));return box;
}
function renderContext(){
 const sec=node("section","j-panel");sec.id="j-person-context";sec.append(h("h2",L("Исследовательский журнал","Research journal")));
 if(!state.people.length){sec.append(para(L("Добавьте человека, чтобы фиксировать источники и поиски.","Add a person to record sources and searches.")));return sec;}
 if(!getPerson(selected))selected=state.rootId||state.people[0].id;
 const sel=choose(state.people.map(p=>[p.id,p.name||p.id]),selected);sel.id="j-person-select";sel.addEventListener("change",()=>{if(!selectPerson(sel.value))sel.value=selected||"";});sec.append(field(L("Выбранный человек","Selected person"),sel));
 const p=getPerson(selected);if(!p)return sec;
 const details=node("dl","j-details");for(const key of personFields){if(key==="name"||!p[key])continue;details.append(node("dt","",tr(key)),node("dd","",p[key]));}sec.append(h("h3",p.name||p.id));if(details.children.length)sec.append(details);
 sec.append(group(btn(L("Редактировать","Edit"),()=>editPerson(p.id)),btn(L("Сделать корнем","Set as root"),()=>change(()=>K().setRoot(state,p.id))),btn(L("Удалить человека","Delete person"),()=>deletePerson(p.id),"j-button j-danger")));
 const edges=state.links.filter(l=>l.childId===p.id);
 const attached=(state.evidence||[]).filter(e=>e.personId===p.id||edges.some(l=>l.id===e.linkId));
 sec.append(group(btn(L("Документы","Documents")+" ("+attached.length+")",()=>focusEvidence(p.id),"j-button j-primary","j-documents-person"),btn(L("План исследования","Research plan"),()=>focusResearch(p.id),"j-button","j-research-person")));
 sec.append(h("h3",L("Родительские утверждения","Parent assertions")));
 if(!edges.length)sec.append(para(L("Родители пока не установлены.","Parents are not yet established.")));
 for(const l of edges){const row=node("div","j-edge");row.id="j-link-context-"+l.id;row.append(h("strong",titlePerson(l.parentId)),node("span","j-tag j-status-"+(statuses.includes(l.status)?l.status:"hypothesis"),tr(l.status)),para([l.role,tr(l.kind),l.notes].filter(Boolean).join(" · ")),group(btn(L("Редактировать","Edit"),()=>editLink(l.id,p.id),"j-mini"),btn(L("Документы / доказательства","Documents / evidence")+" ("+(state.evidence||[]).filter(e=>e.linkId===l.id).length+")",()=>focusEvidence(p.id,l.id),"j-mini"),btn(L("План связи","Research this link"),()=>focusResearch(p.id,l.id),"j-mini"),btn(L("+ Источник / поиск","+ Source / search"),()=>editEntry(null,p.id,l.id),"j-mini"),btn(L("Удалить связь","Delete link"),()=>deleteLink(l.id),"j-mini j-danger")));if(l.statusReason)row.append(para(L("Обоснование: ","Reason: ")+l.statusReason));
  const warns=K().basisWarnings?.(state,l.id)||[];if(warns.length){const box=node("div","j-basis-warning");box.append(h("strong",L("Проверьте заполненность лаборатории","Review the evidence lab")),para(L("Это напоминание, а не оценка родства. Старые записи журнала могут содержать обоснование.","This is a reminder, not a judgement of kinship. Older journal entries may contain supporting information.")));for(const code of warns)box.append(para(basisText(code)));row.append(box);}sec.append(row);}
 sec.append(group(btn(L("+ Добавить родителя","+ Add parent"),()=>editLink(null,p.id),"j-button"),btn(L("+ Запись поиска","+ Research entry"),()=>editEntry(null,p.id),"j-button j-primary","j-add-entry")));
 const ep=state.entries.filter(e=>e.personId===p.id||edges.some(l=>l.id===e.linkId));
 sec.append(h("h3",L("Источники и поиски","Sources and searches")+" ("+ep.length+")"));
 if(!ep.length)sec.append(para(L("Здесь будут найденные источники, отрицательные результаты и задачи.","Sources, negative searches and next steps will appear here.")));
 else for(const e of ep.slice().sort((a,b)=>String(b.checkedDate||"").localeCompare(String(a.checkedDate||""))))sec.append(renderEntry(e));return sec;
}
function storageHas(){try{return root.localStorage.getItem(STORE)!==null;}catch{return false;}}
function saveLocal(){try{if(formDirty||labDirty()||researchDirty()){setNotice(L("Сначала сохраните форму или отмените редактирование.","Save the active form or cancel editing first."),true);return;}operation++;if(!root.confirm((storageHas()?L("Предыдущая локальная копия будет заменена. ","The previous local copy will be replaced. "):"")+L("Сохранить весь журнал (имена, источники и прежние данные из контрольных точек) в хранилище этого браузера? Другие пользователи этого профиля могут получить к нему доступ. Не сохраняйте на общем устройстве.","Save the entire journal (names, sources and earlier data in checkpoints) in this browser's storage? Other users of this browser profile may have access. Avoid shared devices.")))return;root.localStorage.setItem(STORE,K().toJSON(state));dirty=false;setNotice(L("Локальная копия сохранена в браузере.","Local browser copy saved."));render();}catch{setNotice(L("Локальное сохранение недоступно. Скачайте JSON.","Local save unavailable. Download JSON."),true);}}
function loadLocal(){if(!guardReplace())return;operation++;try{const saved=root.localStorage.getItem(STORE);if(saved===null)throw 0;state=K().fromJSON(saved);resetWorkspaceContext();selected=state.rootId;dirty=false;editor=null;formDirty=false;setNotice(L("Локальная копия восстановлена.","Local copy restored."));render();}catch{setNotice(L("Локальная копия недоступна или повреждена.","Local copy unavailable or damaged."),true);}}
function deleteLocal(){if(!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return;if(!root.confirm(L("Удалить сохранённую в браузере копию? Открытый журнал останется в памяти.","Delete the browser-stored copy? The current journal stays in memory.")))return;operation++;editor=null;formDirty=false;try{root.localStorage.removeItem(STORE);if(dataPresent())dirty=true;setNotice(L("Локальная копия удалена.","Local copy removed."));render();}catch{setNotice(L("Не удалось удалить локальную копию.","Could not remove local copy."),true);}}
function exportJSON(){if(formDirty||labDirty()||researchDirty()){setNotice(L("Сначала сохраните форму или отмените редактирование.","Save the active form or cancel editing first."),true);return;}if(!root.confirm(L("Скачать весь журнал? JSON содержит имена, идентификаторы, заметки и ссылки, включая прежние данные из контрольных точек. Храните файл приватно.","Download the full journal? JSON includes names, identifiers, notes and links, including earlier data in checkpoints. Keep it private.")))return;try{const url=URL.createObjectURL(new Blob([K().toJSON(state)],{type:"application/json;charset=utf-8"}));const a=node("a");a.href=url;a.download="kompas-journal.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);setNotice(L("JSON подготовлен к скачиванию. Убедитесь, что файл сохранён.","JSON prepared for download. Make sure the file was saved."));}catch{setNotice(L("Не удалось скачать JSON.","Could not download JSON."),true);}}
async function importFile(file,type){if(!file||!guardReplace())return;const token=++operation;try{const limit=type==="gedcom"?8:64;if(file.size>limit*1024*1024)throw new Error(L("Файл превышает лимит "+limit+" МиБ.","File exceeds "+limit+" MiB."));const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(token!==operation)return;if(labDirty()||researchDirty()){setNotice(L("Импорт отменён: открыта несохранённая форма исследования.","Import canceled: an unsaved research form is open."),true);return;}const next=type==="gedcom"?K().importGedcom(text):K().fromJSON(text);state=next;resetWorkspaceContext();selected=next.rootId||next.people[0]?.id||null;editor=null;formDirty=false;markDirty();render();if(type==="gedcom")setNotice(L("GEDCOM импортирован. Все связи — гипотезы, пока вы сами не изучите доказательства.","GEDCOM imported. Relationships are hypotheses until you examine the evidence."));}catch(e){setNotice(codeOf(e),true);}}
function fileAction(type,caption){const input=node("input");input.type="file";input.accept=type==="gedcom"?".ged,.gedcom,.txt,text/plain":".json,application/json";input.hidden=true;input.id="j-import-"+type;input.addEventListener("change",()=>{const f=input.files?.[0];input.value="";importFile(f,type);});const wrap=node("span");wrap.append(input,btn(caption,()=>input.click(),"j-button","j-import-btn-"+type));return wrap;}
function renderToolbar(){
 const sec=node("section","j-panel j-journal-header");sec.append(h("h1",L("Дерево и журнал исследований","Research tree & journal")),para(L("Собирайте утверждения о родстве и доказательства по каждой ветви. Журнал работает локально и не ищет записи автоматически.","Collect relationship claims and evidence branch by branch. This journal works locally and does not automatically search records.")));
 const opening=node("div","j-start-actions");
 opening.append(btn(L("Создать дерево","Create a tree"),()=>editPerson(null),"j-button j-primary","j-start-create"));
 const files=node("details","j-open-file");files.append(h("summary",L("Открыть свой файл","Open your file")),group(fileAction("gedcom",L("Импорт GEDCOM","Import GEDCOM")),fileAction("json",L("Открыть JSON","Open JSON"))));opening.append(files);
 opening.append(btn(L("Попробовать пример","Try an example"),()=>{if(!guardReplace())return;operation++;state=K().demo();resetWorkspaceContext();selected=state.rootId;editor=null;formDirty=false;markDirty();render();},"j-button","j-demo"));sec.append(opening);
 const actions=node("details","j-storage");actions.append(h("summary",L("Сохранение и управление","Save and manage")),group(btn(L("Скачать JSON","Download JSON"),exportJSON,"j-button j-primary","j-export"),btn(L("Очистить журнал","Clear journal"),()=>{if(!guardReplace())return;operation++;state=K().empty();resetWorkspaceContext();selected=null;editor=null;formDirty=false;dirty=false;setNotice(L("Журнал в памяти очищен. Сохранённая копия не удалена.","In-memory journal cleared. Stored copy not deleted."));render();},"j-button j-danger","j-clear")));sec.append(actions);
 const stored=storageHas();const privacy=node("div","j-storage");privacy.append(para(L("По умолчанию журнал только в памяти: закрытие страницы может потерять изменения. Локальное сохранение — отдельное действие, не синхронизируется между устройствами.","The journal is in memory by default: closing the page can lose changes. Browser save is a separate action and does not sync between devices.")),group(btn(L("Сохранить локально","Save locally"),saveLocal,"j-mini","j-save-local"),btn(L("Восстановить копию","Restore copy"),loadLocal,"j-mini","j-load-local"),btn(L("Удалить локальную копию","Delete local copy"),deleteLocal,"j-mini j-danger","j-delete-local")),node("span","j-muted",stored?L("В этом браузере есть сохранённая копия.","A saved copy exists in this browser."):L("Сохранённой копии нет.","No browser copy is stored.")));
 actions.append(privacy);
 const ww=state.importWarnings||[];
 if(ww.length){const box=node("details","j-storage");box.append(h("summary",L("Предупреждения импорта","Import warnings")+" ("+ww.length+")"),para(L("Проверьте вручную: предупреждения не подтверждают и не опровергают родство.","Review manually: warnings neither prove nor disprove kinship.")));const names={dangling_family_pointer:["Неразрешённый указатель семьи","Unresolved family pointer"],missing_family_reciprocal_link:["Указатель семьи без обратной связи","Family pointer without reciprocal link"],missing_individual_reciprocal_link:["Нет обратной ссылки у человека","Missing individual reciprocal link"],disputed_family_membership:["Оспариваемая запись о семье","Disputed family membership"],dangling_event_family_pointer:["Указатель события не разрешён","Unresolved event family pointer"],ancestry_cycle:["Обнаружен цикл","Ancestry cycle"]};for(const w of ww.slice(0,100))box.append(para((names[w.code]?L(...names[w.code]):w.code)+" · "+[w.recordId,w.targetId].filter(Boolean).join(" → ")));if(ww.length>100)box.append(para(L("Показаны первые 100; все предупреждения сохраняются в JSON.","First 100 shown; all warnings are retained in JSON.")));sec.append(box);}
 const n=node("div",error?"j-notice j-error":"j-notice",notice);n.id="j-notice";n.setAttribute("role","status");n.setAttribute("aria-live","polite");sec.append(n);return sec;
}
function render(){
 if(!main||!state)return;
 main.replaceChildren(renderToolbar(),searchDisclosure,renderTree());
 const work=node("div","j-work-grid");work.append(renderContext());const ed=node("section","j-panel j-editor");ed.id="j-editor";ed.hidden=true;work.append(ed);main.append(work);renderEditor();
 if(evidenceHost)evidenceHost.hidden=!state.people.length&&!(state.documents||[]).length;
 if(labMounted){const context=labPerson!==selected?{personId:selected||"",linkId:""}:undefined;labPerson=selected;root.KompasEvidenceLab?.sync?.(context,lang);}
 if(searchMounted)root.KompasSearchUI?.sync?.(lang);
 if(researchMounted){const context=researchPerson!==selected?{personId:selected||"",linkId:""}:undefined;researchPerson=selected;root.KompasResearchUI?.sync?.(context,lang);}

}
function mount(element=document.getElementById("journal-root")){
 if(!element)return;if(mounted&&element===host)return;
 host=element;main=node("div","j-main");resources=node("div","j-resource-root");resources.id="journal-resources";
 evidenceHost=node("div","j-evidence-root");evidenceHost.id="journal-evidence";
 const resourceDetails=node("details","j-panel j-resources-disclosure");resourceDetails.append(h("summary",L("Источники и инструменты","Sources and tools")),resources);
 researchDisclosure=node("details","j-panel j-research-disclosure");researchDisclosure.id="journal-research";
 researchHost=node("div","j-research-root");researchHost.id="journal-research-body";
 researchSummaryEl=h("summary",L("План исследования","Research navigator"));researchDisclosure.append(researchSummaryEl,researchHost);
 searchDisclosure=node("details","j-panel j-search-disclosure");searchDisclosure.id="journal-search";
 searchHost=node("div","j-search-root");searchHost.id="journal-search-body";
 searchSummaryEl=h("summary",L("Поиск и экспорт","Search and export"));searchDisclosure.append(searchSummaryEl,searchHost);
 host.replaceChildren(main,evidenceHost,researchDisclosure,resourceDetails);state=K().empty();mounted=true;render();
 if(root.KompasEvidenceLab?.mount){root.KompasEvidenceLab.mount(evidenceHost,{getState:()=>state,onMutation:labMutation,getContext:()=>({personId:selected||"",linkId:""})});labMounted=true;labPerson=selected;}

 if(root.KompasResearchUI?.mount){root.KompasResearchUI.mount(researchHost,{getState:()=>state,onMutation:researchMutation,getContext:()=>({personId:selected||"",linkId:""})});researchMounted=true;researchPerson=selected;}
 if(root.KompasSearchUI?.mount){root.KompasSearchUI.mount(searchHost,{getState:()=>state,onOpen:openSearchResult,canExport:canExportSearch});searchMounted=true;root.KompasSearchUI.sync?.(lang);}else searchDisclosure.hidden=true;
 if(root.KompasResources?.mount)root.KompasResources.mount(resources,lang);
}
function allowLanguageChange(){if(!allowCloseEditor()||!allowLabDiscard()||!allowResearchDiscard())return false;operation++;editor=null;formDirty=false;return true;}
function setLanguage(next){if(next!=="ru"&&next!=="en")return;if(lang===next)return;if(!allowLanguageChange())return;lang=next;if(mounted){render();const summary=resources.parentElement?.querySelector("summary");if(summary)summary.textContent=L("Источники и инструменты","Sources and tools");if(researchSummaryEl)researchSummaryEl.textContent=L("План исследования","Research navigator");if(searchSummaryEl)searchSummaryEl.textContent=L("Поиск и экспорт","Search and export");if(root.KompasResources?.setLanguage)root.KompasResources.setLanguage(next);}}
root.addEventListener?.("beforeunload",event=>{if(dirty||formDirty||labDirty()||researchDirty()){event.preventDefault();event.returnValue="";}});
root.KompasJournalUI={mount,setLanguage,allowLanguageChange};
})(globalThis);
