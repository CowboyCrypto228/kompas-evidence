/* Kompas Evidence: deliberately manual, local-only identity reconciliation. */
(function(root){
"use strict";
const K=()=>root.KompasMatch,MAX=8*1024*1024,PAGE=15;
let host,lang="ru",mounted=false,slots={before:null,after:null},epochs={before:0,after:0},operation=0,loading={before:false,after:false},busy=false,result=null,mapping=[],selected="",query="",mode="all",page=1,manualQuery="",manualId="",report=null,reportLimit=40,notice=["",""],bad=false;
const L=(r,e)=>lang==="ru"?r:e;
const n=(tag,cls="",text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x;};
const p=(t,cls="km-muted")=>n("p",cls,t);
const b=(text,fn,id,cls="km-button")=>{const x=n("button",cls,text);x.type="button";if(id)x.id=id;x.addEventListener("click",fn);return x;};
const actions=(...items)=>{const x=n("div","km-actions");x.append(...items);return x;};
const label=(text,el)=>{const x=n("label","km-field");x.append(n("span","",text),el);return x;};
const panel=title=>{const x=n("section","km-panel");if(title)x.append(n("h2","",title));return x;};
const name=person=>person?.name||person?.id||L("Без имени","Unnamed");
const find=(side,id)=>result?.[side+"People"]?.find(x=>x.id===id);
const describe=person=>[name(person),person?.birthDate||person?.birthYear,person?.birthPlace,person?.id].filter(Boolean).join(" · ");
const fmt=v=>new Intl.NumberFormat(lang).format(Number(v)||0);
const errors=Object.freeze({invalid_mapping:["Проверьте идентификаторы и уникальность сопоставления.","Check mapping IDs and uniqueness."],mapping_file_mismatch:["Файл сопоставления относится к другим исходным файлам.","Mapping belongs to different input files."],invalid_json:["Некорректный JSON.","Invalid JSON."],duplicate_mapping:["Каждого человека можно сопоставить только один раз.","Each person can be mapped only once."],match_too_complex:["Файлы слишком сложны для локального сопоставления. Попробуйте меньшие выборки.","Files are too complex for local matching. Try smaller subsets."],match_too_many_people:["Допускается до 10 000 человек в каждом файле.","Up to 10,000 people per file are supported."],match_field_too_large:["Поле записи превышает допустимый размер.","A record field is too large."]});
const err=e=>Object.hasOwn(errors,e?.code)?errors[e.code]:["Не удалось выполнить действие. Проверьте формат файлов или выбранные пары.","Action could not be completed. Check file formats or selected pairs."];
function profileDetails(person){
 const detail=n("details","km-profile");detail.append(n("summary","",L("Все варианты в файле","All values in file")));
 for(const [key,title] of [["nameVariants",L("Имена","Names")],["birthDates",L("Даты рождения","Birth dates")],["birthPlaces",L("Места рождения","Birth places")],["uids","UID"]]){if(person?.[key]?.length)detail.append(p(title+": "+person[key].join(" · ")));}
 return detail;
}
function status(t,isBad=false){notice=t;bad=isBad;const x=host?.querySelector("#km-status");if(x){x.textContent=L(...notice);x.classList.toggle("km-error",isBad);x.classList.toggle("km-muted",!isBad);}}
function clearReview(){result=null;mapping=[];selected="";page=1;manualId="";manualQuery="";report=null;reportLimit=40;query="";mode="all";}
function guard(){return !mapping.length||root.confirm(L("Заменить исходные файлы? Текущие ручные сопоставления исчезнут из памяти. Сначала можно скачать JSON.","Replace input files? Current manually confirmed pairs will be lost. Export the mapping first if needed."));}
function rerender(){if(!host)return;draw();}
function invalidate(){operation++;busy=false;clearReview();}
async function read(side,file){
 if(!file||!guard())return;invalidate();const token=++epochs[side];slots[side]=null;loading[side]=true;status(["",""]);rerender();
 try{
  if(file.size>MAX)throw new Error("size");
  const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
  if(token!==epochs[side])return;if(!text.trim())throw new Error("empty");slots[side]={text,name:file.name||"GEDCOM",size:file.size};
 }catch(_){if(token===epochs[side])status(["Не удалось прочитать файл UTF-8 (до 8 МиБ).","Could not read UTF-8 file (up to 8 MiB)."],true);}
 finally{if(token===epochs[side]){loading[side]=false;rerender();}}
}
function clear(){if(!guard())return;invalidate();for(const side of ["before","after"]){epochs[side]++;slots[side]=null;loading[side]=false;}status(["Файлы и сопоставление очищены.","Files and mapping cleared."]);rerender();}
function demo(){if(!guard())return;const d=root.KompasMatchDemo;if(!d||typeof d.before!=="string"||typeof d.after!=="string"){status(["Пример недоступен.","Example unavailable."],true);return;}invalidate();for(const side of ["before","after"]){epochs[side]++;loading[side]=false;slots[side]={text:d[side],name:side+".example.ged",size:new TextEncoder().encode(d[side]).length};}rerender();analyze();}
async function analyze(){
 if(busy||!slots.before||!slots.after||loading.before||loading.after)return;
 if(result&&!guard())return;
 const op=++operation;clearReview();busy=true;status(["Ищем варианты сопоставления локально…","Finding candidate matches locally…"]);rerender();
 await new Promise(resolve=>setTimeout(resolve,30));
 if(op!==operation)return;
 try{result=K().analyze(slots.before.text,slots.after.text);selected=result.beforePeople?.[0]?.id||"";status(["Готово. Ни одна пара не выбрана автоматически.","Ready. No pair has been selected automatically."]);}
 catch(e){status(err(e),true);}
 finally{if(op===operation){busy=false;rerender();}}
}
function fileBox(side,title){
 const card=n("div","km-file");const input=n("input");input.type="file";input.hidden=true;input.accept=".ged,.gedcom,.txt,text/plain";input.id="km-"+side+"-input";
 input.addEventListener("change",()=>{const f=input.files?.[0];input.value="";read(side,f);});
 card.append(n("h3","",title),p(loading[side]?L("Читаем…","Reading…"):slots[side]?.name||L("Файл не выбран","No file selected")),input,b(L("Выбрать GEDCOM","Choose GEDCOM"),()=>input.click(),"km-"+side+"-choose"));return card;
}
function download(filename,data){
 try{const url=URL.createObjectURL(new Blob([typeof data==="string"?data:JSON.stringify(data,null,2)],{type:"application/json;charset=utf-8"}));const a=n("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);status(["Файл подготовлен к скачиванию.","Download prepared."]);}
 catch(_){status(["Не удалось скачать файл.","Could not download file."],true);}
}
function exportMap(){if(!result)return;if(!root.confirm(L("Скачать приватное сопоставление? JSON содержит идентификаторы записей и контрольные отпечатки файлов. Храните его вместе с соответствующими файлами.","Download private mapping? JSON includes record IDs and file check signatures. Keep it with the corresponding files.")))return;try{download("kompas-mapping.json",K().exportMapping(result,mapping));}catch(e){status(err(e),true);}}
async function importMap(file){
 if(!file||!result)return;if(mapping.length&&!root.confirm(L("Заменить текущее сопоставление?","Replace the current mapping?")))return;
 const op=++operation,current=result;
 try{if(file.size>MAX)throw new Error("size");const t=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(op!==operation||current!==result)return;const next=K().importMapping(result,t);mapping=next;report=null;status(["Сопоставление восстановлено. Проверьте пары вручную.","Mapping restored. Review confirmed pairs manually."]);rerender();}
 catch(e){if(op===operation)status(err(e),true);}
}
function mappingChange(beforeId,afterId){
 const before=find("before",beforeId),after=find("after",afterId);if(!before||!after)return;
 const occupied=mapping.find(x=>x.afterId===afterId&&x.beforeId!==beforeId);
 if(occupied){status(["Этот человек уже сопоставлен с другой записью. Сначала отмените ту пару.","That person is already matched to another record. Revoke that pair first."],true);return;}
 if(!root.confirm(L("Подтвердить, что это один человек?\n","Confirm that these are the same person?\n")+describe(before)+"\n"+describe(after)))return;
 try{const next=K().validateMapping(result,[...mapping.filter(x=>x.beforeId!==beforeId),{beforeId,afterId}]);mapping=next;operation++;report=null;reportLimit=40;status(["Пара подтверждена пользователем. Это не доказывает родство.","Pair confirmed by user. This does not prove kinship."]);rerender();}
 catch(e){status(err(e),true);}
}
function revoke(beforeId){mapping=mapping.filter(x=>x.beforeId!==beforeId);operation++;report=null;status(["Сопоставление отменено.","Match revoked."]);rerender();}
const codes={
 shared_uid:["Совпадает UID","Shared UID"],exact_name:["Совпадает написание имени","Exact name match"],normalized_name:["Совпадает нормализованное имя","Normalized name match"],same_name_tokens:["Совпадают части имени","Same name tokens"],shared_name_token:["Общая часть имени","Shared name token"],exact_birth_date:["Совпадает дата рождения","Exact birth date"],same_birth_year:["Совпадает год рождения","Same birth year"],near_birth_year:["Близкие годы рождения","Nearby birth years"],same_birth_place:["Совпадает место рождения","Same birth place"],shared_relative_name:["Совпадает имя родственника","Shared relative name"],conflicting_uid:["Разные UID","Conflicting UIDs"],conflicting_birth_year:["Разные годы рождения","Conflicting birth years"],conflicting_birth_date:["Разные даты рождения","Conflicting birth dates"],different_birth_place:["Разные места рождения","Different birth places"]
};
function codeLabel(code){const q=codes[code];return q?L(...q):String(code||"").replace(/_/g," ");}
function reviewControls(){
 const block=panel(L("2. Сопоставьте людей вручную","2. Review people manually"));
 block.append(p(L("Оценка лишь сортирует варианты по признакам; это не вероятность и не доказательство тождества. Сравните даты, места и семью. Сопоставление не объединяет и не меняет файлы.","Score only ranks candidates by factors; it is not a probability or identity proof. Compare dates, places and relatives. Mapping does not merge or change files.")));
 const confirmed=new Set(mapping.map(x=>x.beforeId));const search=n("input");search.type="search";search.id="km-before-search";search.value=query;search.placeholder=L("Имя или ID","Name or ID");
 const select=n("select");select.id="km-filter";for(const [v,t] of [["all",L("Все","All")],["unresolved",L("Не сопоставлены","Unmatched")],["confirmed",L("Подтверждены","Confirmed")]]){const o=n("option","",t);o.value=v;select.append(o);}select.value=mode;
 select.addEventListener("change",()=>{mode=select.value;page=1;rerender();});search.addEventListener("change",()=>{query=search.value;page=1;rerender();});
 block.append(n("strong","",L("Подтверждённые пары: ","Confirmed pairs: ")+fmt(mapping.length)+" / "+fmt(result.beforePeople?.length)));
 block.append(actions(label(L("Поиск в первом файле","Search in first file"),search),label(L("Фильтр","Filter"),select),b(L("Найти","Find"),()=>{query=search.value;page=1;rerender();},"km-before-find")));
 const q=query.trim().toLocaleLowerCase(lang),rows=(result.beforePeople||[]).filter(x=>(mode==="all"||((mode==="confirmed")===confirmed.has(x.id)))&&(!q||describe(x).toLocaleLowerCase(lang).includes(q)));
 const pages=Math.max(1,Math.ceil(rows.length/PAGE));page=Math.min(page,pages);const list=n("div","km-people");
 for(const [localIndex,person] of rows.slice((page-1)*PAGE,page*PAGE).entries()){const match=mapping.find(x=>x.beforeId===person.id);const item=b(describe(person)+(match?" ✓":""),()=>{selected=person.id;manualQuery="";manualId="";rerender();},"km-person-"+localIndex, "km-person"+(selected===person.id?" km-active":""));item.setAttribute("aria-pressed",String(selected===person.id));list.append(item);}
 if(!rows.length)list.append(p(L("Нет записей по фильтру.","No records match this filter.")));
 block.append(list);
 if(pages>1){const prev=b("‹",()=>{page--;rerender();},"km-prev");prev.disabled=page<=1;const next=b("›",()=>{page++;rerender();},"km-next");next.disabled=page>=pages;block.append(actions(prev,p(page+" / "+pages),next));}
 return block;
}
function candidatePanel(){
 const block=panel(L("Выбранный человек","Selected person")),before=find("before",selected);
 if(!before){block.append(p(L("Выберите запись из первого файла.","Select a record from the first file.")));return block;}
 block.append(n("h3","",describe(before)),profileDetails(before));
 const mapped=mapping.find(x=>x.beforeId===selected);
 if(mapped)block.append(p(L("Вы подтвердили: ","You confirmed: ")+describe(find("after",mapped.afterId)),"km-confirmed"),b(L("Отменить пару","Revoke pair"),()=>revoke(selected),"km-revoke"));
 const suggested=result.suggestions?.find(x=>x.beforeId===selected);const candidates=suggested?.candidates||[];
 if(suggested?.truncated)block.append(p(L("Список предложений ограничен. Вы можете выбрать любого человека вручную.","Candidate list is limited. You can choose anyone manually.")));
 if(!candidates.length)block.append(p(L("Нет предложенных кандидатов. Можно выбрать запись вручную.","No candidates suggested. You may select a person manually.")));
 const cards=n("div","km-candidates");
 for(const [candidateIndex,item] of candidates.slice(0,5).entries()){
  const after=find("after",item.afterId);if(!after)continue;
  const card=n("article","km-candidate");card.append(n("h4","",describe(after)),n("strong","",L("Баллы сортировки: ","Ranking points: ")+String(item.score??"—")),profileDetails(after));
  if((item.factors||[]).length){const ul=n("ul","km-factors");for(const f of item.factors){const w=Number(f.weight);ul.append(n("li","",codeLabel(f.code)+(Number.isFinite(w)?" ("+(w>=0?"+":"")+w+")":"")));}card.append(ul);}
  if((item.conflicts||[]).length){const ul=n("ul","km-conflicts");for(const c of item.conflicts){const code=typeof c==="string"?c:c?.code;ul.append(n("li","",codeLabel(code)));}card.append(n("strong","",L("Противоречия — проверьте вручную","Conflicts — review manually")),ul);}
  const used=mapping.find(x=>x.afterId===item.afterId),button=b(used?.beforeId===selected?L("Подтверждено","Confirmed"):used?L("Сопоставлен с другой записью","Matched elsewhere"):L("Это один и тот же человек","Same person"),()=>mappingChange(selected,item.afterId),"km-candidate-confirm-"+candidateIndex,"km-button km-primary");button.disabled=!!used;card.append(button);cards.append(card);
 }
 block.append(cards);
 const manual=n("details","km-manual");manual.append(n("summary","",L("Выбрать другого человека вручную","Choose another person manually")));
 const search=n("input");search.type="search";search.id="km-after-search";search.value=manualQuery;search.placeholder=L("Имя или точный ID","Name or exact ID");
 const choices=n("select");choices.id="km-after-select";const blank=n("option","",L("Выберите человека","Choose a person"));blank.value="";choices.append(blank);
 function drawOptions(){manualQuery=search.value;const q=manualQuery.trim().toLocaleLowerCase(lang);choices.replaceChildren(blank);for(const person of (result.afterPeople||[]).filter(x=>!q||describe(x).toLocaleLowerCase(lang).includes(q)).slice(0,100)){const o=n("option","",describe(person));o.value=person.id;choices.append(o);}choices.value=manualId;}
 drawOptions();search.addEventListener("input",drawOptions);choices.addEventListener("change",()=>manualId=choices.value);
 manual.append(label(L("Поиск во втором файле (до 100 результатов)","Search second file (up to 100 results)"),search),label(L("Человек из второго файла","Person in second file"),choices),b(L("Подтвердить выбранную пару","Confirm selected pair"),()=>{if(choices.value)mappingChange(selected,choices.value);},"km-confirm-manual","km-button km-primary"));block.append(manual);return block;
}
function audit(){
 const block=panel(L("3. Сравните только подтверждённые пары","3. Compare confirmed pairs only"));
 block.append(p(L("Связь сравнивается только если обе конечные записи сопоставлены. Несопоставленные пары исключены, а не считаются добавленными или удалёнными. Результат не подтверждает биологическое родство.","A link is compared only when both endpoint records are matched. Unmatched endpoints are excluded, not counted as added or removed. This does not establish biological kinship.")));
 const run=b(L("Рассчитать изменения","Calculate changes"),()=>{try{report=K().auditConfirmed(result,mapping);reportLimit=40;rerender();}catch(e){status(err(e),true);}},"km-audit","km-button km-primary");block.append(run);
 if(!report)return block;
 const fields=[["confirmed",L("Подтверждённые пары людей","Confirmed person pairs")],["added",L("Добавленные связи","Added links")],["removed",L("Удалённые связи","Removed links")],["retained",L("Сохранённые связи","Retained links")],["excludedBefore",L("Исключены из первого файла","Excluded before")],["excludedAfter",L("Исключены из второго файла","Excluded after")]];
 const metrics=n("div","km-metrics");for(const [key,title] of fields){const x=n("div","km-metric");x.append(n("strong","",fmt(report.summary?.[key])),p(title));metrics.append(x);}block.append(metrics);
 const rows=report.rows||[];for(const row of rows.slice(0,reportLimit)){const kind={added:L("Добавлено","Added"),removed:L("Удалено","Removed"),retained:L("Сохранено","Retained")}[row.kind]||row.kind;block.append(p(kind+" · "+(row.childName||row.childBeforeId||row.childAfterId||"")+" → "+(row.parentName||row.parentBeforeId||row.parentAfterId||""),"km-row"));}
 if(rows.length>reportLimit)block.append(b(L("Показать ещё","Show more"),()=>{reportLimit+=40;rerender();}));
 block.append(b(L("Скачать сводку без имён","Download counts only"),()=>{const summary={};for(const [key] of fields)summary[key]=Number(report.summary?.[key])||0;download("kompas-matched-summary.json",{scope:"user-confirmed subset",summary,note:"Counts only; not proof of identity or kinship."});},"km-export-summary"));return block;
}
function draw(){
 host.replaceChildren();const intro=panel(L("Сопоставление независимых GEDCOM","Match independent GEDCOM files"));
 intro.append(p(L("Если экспорт перенумеровал записи, не сравнивайте их по одинаковым ID. Выберите две версии и подтвердите пары людей сами. Файлы обрабатываются в памяти этого браузера, не загружаются и не изменяются.","If an export changed record IDs, do not compare by ID equality. Select two versions and confirm person pairs yourself. Files stay in browser memory; nothing is uploaded or changed.")));
 const files=n("div","km-file-grid");files.append(fileBox("before",L("Первый файл","First file")),fileBox("after",L("Второй файл","Second file")));intro.append(files);
 const run=b(L("Найти возможные совпадения","Find possible matches"),analyze,"km-analyze","km-button km-primary");run.disabled=busy||!slots.before||!slots.after||loading.before||loading.after;
 intro.append(actions(run,b(L("Вымышленный пример","Fictional example"),demo,"km-demo"),b(L("Очистить","Clear"),clear,"km-clear")));
 const note=n("p",bad?"km-error":"km-muted",L(...notice));note.id="km-status";note.setAttribute("role","status");note.setAttribute("aria-live","polite");intro.append(note);host.append(intro);
 if(!result)return;
 if(result.metadata?.truncatedBefore||result.metadata?.skippedBlocks)host.append(p(L("Некоторые предложения ограничены по объёму. Это не исключает другие возможные совпадения; доступен ручной выбор.","Some suggestions were limited for performance. Other matches are still possible; manual selection is available.")));
 if((result.issues||[]).length)host.append(p(L("Предупреждения о структуре входных файлов: ","Input structure warnings: ")+fmt(result.issues.length)+L(". Проверьте исходные файлы."," . Review the original files.")));
 const area=n("div","km-review");area.append(reviewControls(),candidatePanel());host.append(area,audit());
 const filesPanel=panel(L("Сохраняйте работу локально","Keep work locally"));filesPanel.append(p(L("Приватный JSON с сопоставлениями предназначен для этих двух файлов. Контрольные отпечатки помогают обнаружить случайную подмену файлов, но не доказывают их подлинность. При закрытии страницы несохранённая работа может быть потеряна.","Private mapping JSON is intended for these two files. Check signatures help detect accidental file substitution but do not authenticate them. Closing the page may lose unsaved review work.")));
 const input=n("input");input.type="file";input.accept=".json,application/json";input.hidden=true;input.id="km-mapping-input";input.addEventListener("change",()=>{const f=input.files?.[0];input.value="";importMap(f);});
 filesPanel.append(actions(b(L("Скачать сопоставление JSON","Download mapping JSON"),exportMap,"km-export-map"),input,b(L("Восстановить сопоставление","Restore mapping"),()=>input.click(),"km-import-map")));host.append(filesPanel);
}
function mount(container,language="ru"){if(!container)return;if(mounted&&host===container){setLanguage(language);return;}host=container;lang=language==="en"?"en":"ru";host.classList.add("kompas-matching");mounted=true;draw();}
function setLanguage(next){if(!["ru","en"].includes(next)||next===lang)return;lang=next;rerender();}
root.addEventListener?.("beforeunload",event=>{if(mapping.length){event.preventDefault();event.returnValue="";}});
root.KompasMatchUI=Object.freeze({mount,setLanguage});
})(globalThis);
