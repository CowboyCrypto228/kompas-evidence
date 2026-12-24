/* Search and export of current local journal records. No external requests or implicit persistence. */
(function(root){
"use strict";
let host,opts,lang="ru",query="",type="all",csvType="people",report=null,searched=false,offset=0,notice="",isBad=false,lastState;
const PAGE=20;
const L=(ru,en)=>lang==="ru"?ru:en, state=()=>opts.getState();
const category={
 all:["Все записи","All records"],people:["Люди","People"],links:["Родственные связи","Relationships"],entries:["Журнал поиска","Research log"],documents:["Документы","Documents"],evidence:["Фрагменты доказательств","Evidence fragments"],tasks:["Задачи","Tasks"],hypotheses:["Гипотезы","Hypotheses"],revisions:["Контрольные точки","Checkpoints"],checkpoints:["Контрольные точки","Checkpoints"],archivedPeople:["Люди в точках (с повторами)","People in checkpoints (with repeats)"],archivedRecords:["Записи в точках (с повторами)","Records in checkpoints (with repeats)"]
};
const fields={
 id:["Идентификатор","ID"],title:["Название","Title"],name:["Имя","Name"],birthDate:["Дата рождения","Birth date"],deathDate:["Дата смерти","Death date"],birthPlace:["Место рождения","Birth place"],notes:["Заметки","Notes"],personId:["Человек","Person"],personName:["Имя человека","Person name"],person:["Человек","Person"],linkId:["Связь","Relationship"],linkName:["Связь","Relationship"],childId:["Ребёнок","Child"],parentId:["Родитель","Parent"],childName:["Имя ребёнка","Child name"],parentName:["Имя родителя","Parent name"],child:["Ребёнок","Child"],parent:["Родитель","Parent"],role:["Роль","Role"],kind:["Тип","Type"],status:["Статус","Status"],statusReason:["Обоснование статуса","Status reason"],documentId:["Документ","Document"],documentTitle:["Название документа","Document title"],sourceName:["Источник","Source"],recordType:["Вид документа","Record type"],url:["Ссылка","URL"],archive:["Архив","Archive"],fund:["Фонд","Fund"],inventory:["Опись","Inventory"],case:["Дело","File"],folio:["Лист","Folio"],frames:["Кадры","Frames"],coverage:["Охват поиска","Coverage"],unchecked:["Не проверено","Unchecked"],checkedDate:["Дата проверки","Review date"],outcome:["Результат","Outcome"],quotation:["Цитата","Quotation"],transcription:["Расшифровка","Transcription"],translation:["Перевод","Translation"],originalStatus:["Оригинал","Original"],fragment:["Фрагмент","Fragment"],argumentsFor:["За","For"],argumentsAgainst:["Против","Against"],nextTask:["Следующая задача","Next task"],query:["Поисковый запрос","Search query"],modernPlace:["Современное место","Modern location"],historicalPlace:["Историческое место","Historical location"],jurisdiction:["Юрисдикция","Jurisdiction"],parish:["Приход","Parish"],period:["Период","Period"],blockedReason:["Причина блокировки","Blocker"],priority:["Приоритет","Priority"],claim:["Утверждение","Claim"],hypothesisId:["Гипотеза","Hypothesis"],hypothesisTitle:["Название гипотезы","Hypothesis title"],relatedPersonId:["ID связанного человека","Related person ID"],relatedChildId:["ID связанного ребёнка","Related child ID"],relatedParentId:["ID связанного родителя","Related parent ID"],relatedPersonName:["Имя связанного человека","Related person name"],relatedChildName:["Имя связанного ребёнка","Related child name"],relatedParentName:["Имя связанного родителя","Related parent name"],relatedDocumentTitle:["Название связанного документа","Related document title"],relatedHypothesisTitle:["Название связанной гипотезы","Related hypothesis title"],nextStep:["Следующий шаг","Next step"]
};
const types=Object.keys(category).filter(x=>["all","people","links","entries","documents","evidence","tasks","hypotheses"].includes(x));
const word=(dict,key)=>dict[key]?L(...dict[key]):String(key||"");
const node=(tag,cls="",value)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(value!==undefined)x.textContent=String(value);return x;};
const p=(value,cls="ksx-muted")=>node("p",cls,value);
function button(value,fn,id="",cls="ksx-button"){const x=node("button",cls,value);x.type="button";if(id)x.id=id;x.addEventListener("click",fn);return x;}
function label(text,control){const x=node("label","ksx-field");x.append(node("span","",text),control);return x;}
function group(...children){const x=node("div","ksx-actions");x.append(...children);return x;}
function selectType(id,value,allowAll){const x=node("select");x.id=id;for(const t of types.filter(t=>allowAll||t!=="all")){const o=node("option","",word(category,t));o.value=t;x.append(o);}x.value=value;return x;}
function format(n){return new Intl.NumberFormat(lang).format(Number(n)||0);}
function message(text,bad=false){notice=text;isBad=bad;const el=host?.querySelector("#ks-status");if(el){el.textContent=text;el.classList.toggle("ksx-error",bad);}}
function run(next=0){if(!query.trim()){report=null;searched=false;offset=0;message(L("Введите слово, имя или номер записи.","Enter a word, name or record ID."));draw();return;}
 try{const found=root.KompasSearch.search(state(),query,{type,limit:PAGE,offset:next});report=found;offset=found.offset??next;searched=true;lastState=state();message("");}
 catch(_){report=null;searched=false;offset=0;message(L("Не удалось выполнить поиск. Проверьте запрос (до 200 символов).","Search failed. Check the query (up to 200 characters)."),true);}draw();}
function hasContext(r){return !!(r.personId||r.linkId||r.documentId||["people","links","documents","tasks","hypotheses"].includes(r.type));}
function searchPanel(){
 const box=node("section","ksx-panel");box.append(node("h2","",""+L("Поиск по журналу","Search journal")),p(L("Поиск работает только с текущими записями этого журнала: контрольные точки не просматриваются. Интернет не используется.","Search only scans current records in this journal: checkpoints are not searched. No internet access.")));
 const input=node("input");input.id="ks-query";input.type="search";input.maxLength=200;input.value=query;input.placeholder=L("Имя, место, слово, архив…","Name, place, word, archive…");
 const select=selectType("ks-type",type,true), form=node("form","ksx-search-form");
 input.addEventListener("input",()=>{query=input.value;if(searched){report=null;searched=false;offset=0;const list=host?.querySelector("#ks-results");if(list)list.replaceChildren(p(L("Нажмите «Найти», чтобы выполнить новый поиск.","Press Find to run a new search.")));}});select.addEventListener("change",()=>{type=select.value;report=null;searched=false;offset=0;const list=host?.querySelector("#ks-results");if(list)list.replaceChildren(p(L("Нажмите «Найти», чтобы применить фильтр.","Press Find to apply the filter.")));});
 const submit=button(L("Найти","Find"),()=>{query=input.value;type=select.value;run(0);},"ks-search","ksx-button ksx-primary");form.addEventListener("submit",e=>{e.preventDefault();query=input.value;type=select.value;run(0);});
 form.append(label(L("Запрос","Query"),input),label(L("Тип записи","Record type"),select),submit);box.append(form);
 const results=node("div","ksx-results");results.id="ks-results";results.setAttribute("aria-live","polite");
 if(report&&searched){
  const rows=Array.isArray(report.results)?report.results:[],total=Number(report.total)||0,start=Number(report.offset??offset)||0;
  results.append(p(L("Найдено: ","Results: ")+format(total)+(rows.length?" · "+format(start+1)+"–"+format(start+rows.length):"")));
  for(const r of rows){const item=node("article","ksx-result"),head=node("div","ksx-result-head");head.append(node("strong","",r.title||L("Без названия","Untitled")),node("span","ksx-badge",word(category,r.type)));item.append(head);
   if(r.snippet)item.append(p(r.snippet,"ksx-snippet"));
   if(Array.isArray(r.matchedFields)&&r.matchedFields.length)item.append(p(L("Совпадения в полях: ","Matched fields: ")+r.matchedFields.map(k=>word(fields,k)).join(" · ")));
   if(hasContext(r)&&typeof opts.onOpen==="function")item.append(button(L("Открыть контекст","Open context"),()=>{try{const x=opts.onOpen(r);if(x===false)message(L("Переход отменён. Проверьте открытые формы.","Navigation cancelled. Check open forms."));}catch(_){message(L("Не удалось открыть запись.","Could not open record."),true);}},"","ksx-button ks-open"));
   else item.append(p(L("Показан фрагмент локальной записи. Связанный контекст не задан.","Excerpt of current record. No linked context is set.")));
   results.append(item);
  }
  if(!rows.length)results.append(p(L("Ничего не найдено. Попробуйте другое слово или тип записи.","No matches. Try another word or record type.")));
  if(total>PAGE){const prev=button(L("Назад","Previous"),()=>run(Math.max(0,start-PAGE)),"ks-prev"),next=button(L("Далее","Next"),()=>run(start+PAGE),"ks-next");prev.disabled=start===0;next.disabled=start+rows.length>=total;results.append(group(prev,next));}
 }else results.append(p(L("Введите запрос и нажмите «Найти».","Enter a query and press Find.")));
 box.append(results);return box;
}
function allowed(){try{if(typeof opts.canExport!=="function")return true;const answer=opts.canExport();if(answer===false){message(L("Сначала сохраните или закройте незавершённую форму.","Save or close unfinished forms first."),true);return false;}return true;}catch(_){message(L("Завершите открытое редактирование перед экспортом.","Finish open edits before exporting."),true);return false;}}
function download(filename,content,mime){
 try{const u=root.URL.createObjectURL(new root.Blob([content],{type:mime}));try{const a=node("a");a.href=u;a.download=filename;document.body.append(a);try{a.click();}finally{a.remove();}}finally{root.setTimeout(()=>root.URL.revokeObjectURL(u),15000);}message(L("Файл подготовлен к скачиванию. Убедитесь, что он сохранён.","Download prepared. Check that the file was saved."));}catch(_){message(L("Не удалось подготовить файл.","Could not prepare download."),true);}
}
function exportSummary(){if(!allowed())return;try{const content=root.KompasPrivacy.summary(state());download("kompas-summary.json",JSON.stringify(content,null,2),"application/json;charset=utf-8");}catch(_){message(L("Не удалось сформировать сводку.","Could not prepare summary."),true);}}
function exportCSV(){if(!allowed())return;if(!root.confirm(L("CSV содержит выбранные текущие записи, возможно имена и другие личные данные. Контрольные точки не включаются. Скачивать только для приватной работы?","CSV contains the selected current records, potentially including names and other personal data. Checkpoints are excluded. Download for private use?")))return;
 try{const content=root.KompasPrivacy.csv(state(),csvType);download("kompas-"+csvType+".csv",content,"text/csv;charset=utf-8");}catch(_){message(L("Не удалось сформировать CSV. Возможно, превышен лимит объёма.","Could not prepare CSV. The size limit may have been exceeded."),true);}}
function exportPanel(){
 const box=node("section","ksx-panel");box.append(node("h2","",""+L("Экспорт и приватность","Export and privacy")),p(L("Выберите формат под задачу. Приложение не отправляет эти данные на внешние сайты.","Choose a format for your needs. The app does not send these data to external sites.")));
 try{const inv=root.KompasPrivacy.inventory(state()), raw=inv.current||inv.currentCounts||inv.counts||inv.currentRecords||{}, counts=node("div","ksx-counts");for(const key of types.filter(t=>t!=="all")){const v=raw[key];if(typeof v==="number"&&Number.isFinite(v))counts.append(node("span","ksx-badge",word(category,key)+": "+format(v)));}
 if(counts.children.length)box.append(counts);
 const revisions=inv.checkpoints??inv.revisionCount??raw.revisions??state().revisions?.length??0;
 const revCount=typeof revisions==="number"?revisions:state().revisions?.length||0;
 box.append(p(L("Контрольные точки: ","Checkpoints: ")+format(revCount)+(revCount&&Number.isFinite(inv.archivedRecords)?L(" · Записей внутри точек (с повторами): "," · Records inside checkpoints (with repeats): ")+format(inv.archivedRecords)+(Number.isFinite(inv.archivedPeople)?L(" · Людей (с повторами): "," · People (with repeats): ")+format(inv.archivedPeople):""):"")+". "+L("Полный JSON и локальные копии могут содержать прежние данные даже после удаления текущей записи.","Full JSON and browser copies may contain earlier data even after a current record is deleted."),"ksx-warning"));
 }catch(_){box.append(p(L("Проверка состава данных недоступна.","Data inventory unavailable."),"ksx-warning"));}
 const summary=node("div","ksx-export-card");summary.append(node("h3","",L("Сводка без личных полей","Counts-only summary")),p(L("Только агрегированные числа и категории статусов. Нет имён, ID, текстов, ссылок и содержимого точек. Даже сводка не гарантирует анонимность.","Aggregate counts and status categories only. No names, IDs, text, links or checkpoint contents. Even a counts-only file cannot guarantee anonymity.")),button(L("Скачать сводку JSON","Download summary JSON"),exportSummary,"ks-export-summary","ksx-button ksx-primary"));box.append(summary);
 const csv=node("div","ksx-export-card");csv.append(node("h3","",L("Таблица CSV","CSV table")),p(L("Текущие записи выбранного типа. CSV может содержать личные данные; контрольные точки исключены. Это не полноценная резервная копия журнала.","Current records of the selected type. CSV may contain personal data; checkpoints are excluded. It is not a complete journal backup.")));
 const select=selectType("ks-csv-type",csvType,false);select.addEventListener("change",()=>{csvType=select.value;});const btn=button(L("Скачать CSV","Download CSV"),()=>{csvType=select.value;exportCSV();},"ks-export-csv","ksx-button ksx-primary");csv.append(group(label(L("Тип записей","Record type"),select),btn));box.append(csv);
 box.append(p(L("Для полного сохранения и восстановления используйте «Скачать JSON» в разделе «Сохранение и управление». Полный журнал включает контрольные точки и личные данные. Сохраняйте его только приватно.","For a complete backup and restore, use Download JSON in Save and manage. The full journal includes checkpoints and personal data; keep it private.")));
 return box;
}
function draw(){if(!host)return;host.replaceChildren(searchPanel(),exportPanel());const status=p(notice,isBad?"ksx-error":"ksx-muted");status.id="ks-status";status.setAttribute("role","status");status.setAttribute("aria-live","polite");host.append(status);}
function mount(container,options){if(!container||!options?.getState)return;host=container;opts=options;host.classList.add("kompas-search");lastState=state();draw();}
function sync(language){const priorLang=lang;if(language==="ru"||language==="en")lang=language;if(!host)return;const current=state(),changed=current!==lastState;lastState=current;if(changed&&searched){run(0);return;}if(changed||priorLang!==lang)draw();}
function setLanguage(language){if(language==="ru"||language==="en"){lang=language;draw();}}
function resetWorkspace(){query="";type="all";csvType="people";report=null;searched=false;offset=0;notice="";isBad=false;if(host){lastState=state();draw();}}
root.KompasSearchUI=Object.freeze({mount,sync,setLanguage,resetWorkspace});
})(globalThis);
