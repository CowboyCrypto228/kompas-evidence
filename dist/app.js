(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const copy = {
    ru: {
      skip:"К основному содержимому",brandLabel:"Инструмент проверки родословных",local:"Локальная обработка",
      heroEye:"ПРОВЕРКА · СРАВНЕНИЕ · ИСТОЧНИКИ",heroTitle:"Сверяйте факты, а не догадки.",heroText:"Сравните две версии GEDCOM, найдите добавленные и удалённые родственные связи, проверьте ссылки на источники и получите понятный список для ручной проверки.",heroMark:"Было · Стало · Проверили",
      step1:"ШАГ 1",setupTitle:"Выберите две версии",setupText:"Исходный экспорт и его обновлённая копия. Файлы остаются в вашем браузере.",demo:"Попробовать демо",before:"Было",beforeDesc:"Исходная версия",after:"Стало",afterDesc:"Обновлённая версия",choose:"Выбрать файл",replace:"Заменить файл",noFile:"Не выбран",fileNote:"Текстовые GEDCOM в UTF-8, до 8 МБ каждый. PDF, ZIP и изображения не поддерживаются. С компьютера файл можно перетащить в нужную область.",stable:"Подтверждаю, что идентификаторы записей не менялись.",stableHelp:"Например, @I12@ в обеих версиях относится к одному и тому же человеку. Независимые экспорты и перенумерованные файлы могут дать ложные изменения.",audit:"Сравнить версии",clear:"Очистить",readyHint:"Выберите оба файла и подтвердите ID.",confirmHint:"Подтвердите, что идентификаторы записей не менялись.",allReady:"Готово к сравнению.",reading:"Читаем файл…",running:"Сравниваем записи…",fileTooLarge:"Файл превышает ограничение в 8 МБ.",dropMany:"Перетащите только один файл в эту область.",fileReadError:"Не удалось прочитать файл. Проверьте, что это текстовый GEDCOM в UTF-8.",demoMissing:"Встроенные примеры недоступны.",processed:"Сравнение завершено.",demoPrefix:"Демо · вымышленные данные",
      step2:"ШАГ 2",resultsTitle:"Результат сравнения",reviewYes:"Требуется проверка",reviewNo:"Нет выявленных изменений или предупреждений",evidenceWarning:"Ссылка на источник — не доказательство.",evidenceWarningText:"Даже правильно привязанную запись нужно проверить по документу. Приложение не решает, кто является настоящим родителем, и не подтверждает происхождение.",citationTitle:"Сигналы источников",citationDesc:"Распределение только по добавленным связям. Сигнал показывает структуру ссылки, а не достоверность документа.",people:"людей",shared:"совпадающих ID",versionUnknown:"версия не указана",metricAdded:"Добавлено связей",metricRemoved:"Удалено связей",metricUnchanged:"Сохранено связей",metricChanged:"Из сохранённых: контекст изменён",metricChronology:"Хронология (после)",metricDangling:"Неверные указатели (после)",
      linksTitle:"Родственные связи",linksDesc:"Найдите связь, раскройте детали и источники.",search:"Поиск",searchPlaceholder:"Имя, ID или название источника",kindLabel:"Изменение",signalLabel:"Источник",filterChanges:"Изменения и предупреждения",filterAll:"Все связи",filterAdded:"Добавленные",filterRemoved:"Удалённые",filterUnchanged:"Сохранённые",filterSignals:"Все сигналы",sigScoped:"Событие + семья",sigFamily:"Источник семьи",sigUnscoped:"Событие без уточнения",sigNone:"Нет разрешённой ссылки",onlyWarnings:"Только предупреждения",prev:"Назад",next:"Далее",page:"Страница",of:"из",found:"Найдено",links:"связей",noMatching:"Нет связей по выбранным фильтрам.",noRelationships:"Связи в сравниваемых файлах не найдены.",parent:"Родитель",child:"Ребёнок",unknownName:"Имя не указано",addedBadge:"Добавлено",removedBadge:"Удалено",unchangedBadge:"Сохранено",warningBadge:"Предупреждение",familyIds:"Семьи (ID)",qualifiers:"Характеристики связи",sourceList:"Указатели на источники",noneListed:"Нет разрешённых указателей на источник в анализируемых структурах.",pageRef:"Место в источнике",event:"Событие",beforeSignal:"Сигнал в исходном файле",birthYear:"Год рождения",warningTitle:"Предупреждения",basisBefore:"Сведения из исходного файла",basisAfter:"Сведения из обновлённого файла",untitledSource:"Источник без названия",defaultWarning:"Сигнал для ручной проверки",
      issuesTitle:"Целостность данных",issuesDesc:"Структурные проблемы исходной и обновлённой версий, а также сравнения.",issuesNone:"Структурных предупреждений не найдено (в проверяемом объёме).",cycle:"В обновлённом файле обнаружен цикл родственных связей. Проверьте семейные записи.",beforeCycle:"В исходном файле обнаружен цикл родственных связей.",snapshotBefore:"Было",snapshotAfter:"Стало",snapshotComparison:"Сравнение",record:"Запись",pointer:"Указатель",moreIssues:"Показать ещё",shown:"Показано",
      exportTitle:"Экспорт отчёта",exportDesc:"Скачайте результаты для дальнейшего анализа. Экспорт не содержит самих файлов GEDCOM.",summaryExport:"Сводка без имён",summaryExportDesc:"Количество связей и предупреждений без записей о людях. Сводка не гарантирует анонимность.",summaryJSON:"Скачать сводку JSON",detailExport:"Подробный отчёт",detailExportDesc:"Может содержать имена, идентификаторы и названия источников. Не публикуйте без проверки.",exportConfirm:"Я понимаю, что отчёт может содержать личные данные.",detailJSON:"JSON",detailCSV:"CSV",exportDone:"Файл отчёта передан браузеру для скачивания. Проверьте папку загрузок.",exportFailed:"Не удалось подготовить файл отчёта.", 
      aboutEye:"ОБ ИНСТРУМЕНТЕ",aboutTitle:"Ваши данные под вашим контролем",privacyTitle:"Работает локально",privacyText:"Приложение читает файлы в памяти браузера. Содержимое файлов не отправляется на сервер и не сохраняется приложением. Загруженный отчёт останется на вашем устройстве.",limitsTitle:"Что сравнивается",limitsText:"Базовые структуры GEDCOM 5.5.1 и 7: INDI, FAM, HUSB, WIFE, CHIL и ссылки SOUR. Сравнение на основе ID; это не полная проверка формата и не анализ ДНК.",manualTitle:"Человек принимает решение",manualText:"Сигналы цитирования и хронологии помогают выбрать записи для ручной проверки. Отсутствие предупреждений не доказывает точность родословной.",technicalTitle:"Как читать сигналы источников",helpScoped:"событие ребёнка с указанием этой семьи и найденной записью источника. Проверьте, к какому именно родителю относится документ.",helpFamily:"ссылка находится в записи семьи, но может относиться не ко всем её связям.",helpUnscoped:"обнаружена ссылка из события ребёнка без уточнения семьи.",helpNone:"не найден подходящий разрешённый указатель на источник. Это не означает, что исторического доказательства нет.",demoPrivacy:"Встроенный демо-набор полностью вымышлен.",footer:"Локальный инструмент исследователя · Не изменяет GEDCOM",identityNote:"В данных обнаружены возможные проблемы идентичности. Проверьте, что ID действительно стабильны и относятся к тем же людям.",versionLabel:"GEDCOM",
      privacyMarkers:"В файлах есть отметки ограничения доступа. Подробный отчёт всё равно может включать данные, к которым относятся эти отметки. Не делитесь им без отдельной проверки.",
      w_self_parent_link:"Человек указан родителем самого себя.",
      w_parent_birth_year_after_child:"Год рождения родителя позже года рождения ребёнка.",
      w_non_biological_or_qualified_link:"У связи есть уточнение (например, усыновление). Не считайте её автоматически биологическим родством.",
      w_disputed_relationship:"У связи есть статус оспариваемой или опровергнутой.",
      w_multiple_families_for_pair:"Эта пара записей связана более чем одной семьёй.",
      w_family_membership_changed:"У сохранённой связи изменился список семей.",
      w_citation_signal_changed:"У сохранённой связи изменился сигнал источника.",
      w_citation_details_changed:"У сохранённой связи изменились ссылки на источники.",
      w_relationship_qualifier_changed:"Изменились уточнения сохранённой связи.",
      i_missing_gedcom_version:"В заголовке не указана версия GEDCOM.",
      i_dangling_family_pointer:"Указатель семейной записи не находит запись человека.",
      i_dangling_individual_family_pointer:"Указатель в записи человека не находит запись семьи.",
      i_dangling_event_family_pointer:"Указатель события не находит запись семьи.",
      i_dangling_source_pointer:"Указатель SOUR не находит запись источника.",
      i_duplicate_family_link:"Повторяющаяся ссылка на семейную запись.",
      i_duplicate_family_member:"Повторяющийся участник семейной записи.",
      i_missing_family_reciprocal_link:"Связь указана у человека, но не подтверждена обратным указателем семьи.",
      i_missing_individual_reciprocal_link:"Связь указана в семье, но у человека нет обратного указателя.",
      i_more_than_two_family_parents:"В одной семье указано более двух родителей.",
      i_conflicting_birth_years:"У записи человека несколько конфликтующих годов рождения.",
      i_disputed_family_membership:"Указатель FAMC отмечен как оспариваемый или опровергнутый, но ребёнок не перечислен в семье. Проверьте утверждение; это не обязательно ошибка.",
      i_no_common_individual_ids:"В двух непустых файлах нет совпадающих ID людей.",
      i_possible_identity_edit:"У одного и того же ID изменились и имя, и год рождения; общего UID нет.",
      e_stable_ids_required:"Подтвердите стабильность ID.",
      e_invalid_input:"Входные данные не являются текстом GEDCOM.",
      e_input_too_large:"Файл слишком велик для обработки.",
      e_invalid_encoding:"Файл не является корректным текстом UTF-8.",
      e_invalid_syntax:"Обнаружена строка с некорректным синтаксисом GEDCOM.",
      e_invalid_nesting:"Некорректный уровень вложенности GEDCOM.",
      e_duplicate_record_id:"Повторяющийся идентификатор записи.",
      e_invalid_envelope:"Некорректные заголовок HEAD или завершение TRLR.",
      e_missing_record_id:"У записи отсутствует обязательный ID.",
      e_unsupported_encoding:"В заголовке объявлена неподдерживаемая кодировка. Нужен UTF-8.",
      e_unsupported_version:"Версия GEDCOM не поддерживается. Используйте 5.5.1 или 7.",
      e_conflicting_record_type:"Один и тот же ID принадлежит записям разных типов. Сравнение небезопасно.",
      e_conflicting_uid:"У одного ID разные UID. Проверьте, что идентификаторы не менялись.",
      e_moved_uid:"Один UID перешёл к другому ID. Сравнение невозможно без сопоставления записей.",
      e_duplicate_uid:"В файле обнаружен дублирующийся UID.",
      e_too_many_edges:"Слишком много родственных связей для обработки.",
      e_audit_too_complex:"Сравнение превышает безопасный лимит сложности. Попробуйте сравнить меньшую ветвь дерева с сохранёнными ID.",
      e_generic:"Не удалось сравнить версии. Проверьте формат файлов и стабильность ID.",line:"строка"
    },
    en: {
      skip:"Skip to main content",brandLabel:"Family tree audit tool",local:"Local processing",
      heroEye:"REVIEW · COMPARE · EVIDENCE",heroTitle:"Check facts, not assumptions.",heroText:"Compare two GEDCOM versions, find added and removed family links, inspect source references and get a clear list for manual review.",heroMark:"Before · After · Reviewed",
      step1:"STEP 1",setupTitle:"Select two versions",setupText:"The original export and its updated copy. Files stay in your browser.",demo:"Try the demo",before:"Before",beforeDesc:"Original version",after:"After",afterDesc:"Updated version",choose:"Choose file",replace:"Replace file",noFile:"No file selected",fileNote:"UTF-8 text GEDCOM files, up to 8 MB each. PDF, ZIP and images are not supported. On desktop, you can drop a file into its panel.",stable:"I confirm that record identifiers have not changed.",stableHelp:"For example, @I12@ in both versions refers to the same person. Independent exports or renumbered files may produce false changes.",audit:"Compare versions",clear:"Clear",readyHint:"Select both files and confirm their IDs.",confirmHint:"Confirm that record identifiers have not changed.",allReady:"Ready to compare.",reading:"Reading file…",running:"Comparing records…",fileTooLarge:"The file exceeds the 8 MB limit.",dropMany:"Drop only one file in this panel.",fileReadError:"Could not read the file. Check that it is a UTF-8 text GEDCOM.",demoMissing:"The built-in examples are unavailable.",processed:"Comparison complete.",demoPrefix:"Demo · fictional data",
      step2:"STEP 2",resultsTitle:"Comparison results",reviewYes:"Review required",reviewNo:"No changes or warnings detected",evidenceWarning:"A source reference is not proof.",evidenceWarningText:"Even a correctly linked record must be checked against the document. This tool does not determine actual parentage or confirm ancestry.",citationTitle:"Source signals",citationDesc:"Distribution of added links only. A signal describes reference structure, not document reliability.",people:"people",shared:"matching IDs",versionUnknown:"version unspecified",metricAdded:"Added links",metricRemoved:"Removed links",metricUnchanged:"Retained links",metricChanged:"Retained: context changed",metricChronology:"Chronology (after)",metricDangling:"Invalid pointers (after)",
      linksTitle:"Family links",linksDesc:"Find a link and expand its details and sources.",search:"Search",searchPlaceholder:"Name, ID or source title",kindLabel:"Change",signalLabel:"Source",filterChanges:"Changes + warnings",filterAll:"All links",filterAdded:"Added",filterRemoved:"Removed",filterUnchanged:"Retained",filterSignals:"All signals",sigScoped:"Event + family",sigFamily:"Family source",sigUnscoped:"Unscoped event",sigNone:"No resolved reference",onlyWarnings:"Warnings only",prev:"Previous",next:"Next",page:"Page",of:"of",found:"Found",links:"links",noMatching:"No links match the selected filters.",noRelationships:"No links found in the compared files.",parent:"Parent",child:"Child",unknownName:"Unnamed person",addedBadge:"Added",removedBadge:"Removed",unchangedBadge:"Retained",warningBadge:"Warning",familyIds:"Families (IDs)",qualifiers:"Relationship qualifiers",sourceList:"Source references",noneListed:"No resolved source references in the analyzed structures.",pageRef:"Source location",event:"Event",beforeSignal:"Signal in original file",birthYear:"Birth year",warningTitle:"Warnings",basisBefore:"Data from original file",basisAfter:"Data from updated file",untitledSource:"Untitled source",defaultWarning:"Manual review signal",
      issuesTitle:"Data integrity",issuesDesc:"Structural issues in the original and updated files and the comparison.",issuesNone:"No structural warnings found (within the checked scope).",cycle:"A relationship cycle was found in the updated file. Review the family records.",beforeCycle:"A relationship cycle was found in the original file.",snapshotBefore:"Before",snapshotAfter:"After",snapshotComparison:"Comparison",record:"Record",pointer:"Pointer",moreIssues:"Show more",shown:"Showing",
      exportTitle:"Export report",exportDesc:"Download the results for further analysis. The export does not include the original GEDCOM files.",summaryExport:"Summary without names",summaryExportDesc:"Link and warning counts without individual records. A summary is not guaranteed anonymous.",summaryJSON:"Download summary JSON",detailExport:"Detailed report",detailExportDesc:"May include names, identifiers and source titles. Do not publish without checking.",exportConfirm:"I understand that the report may contain personal data.",detailJSON:"JSON",detailCSV:"CSV",exportDone:"Download requested. Check your browser’s downloads.",exportFailed:"Could not prepare the report.",
      aboutEye:"ABOUT THE TOOL",aboutTitle:"Your data stays under your control",privacyTitle:"Runs locally",privacyText:"The app reads files in browser memory. File contents are not sent to a server or saved by the app. Downloaded reports remain on your device.",limitsTitle:"What gets compared",limitsText:"Core GEDCOM 5.5.1 and 7 structures: INDI, FAM, HUSB, WIFE, CHIL and SOUR references. This is ID-based comparison, not full format validation or DNA analysis.",manualTitle:"You make the decision",manualText:"Source and chronology signals help you choose which records to review. No warnings does not prove your family tree is accurate.",technicalTitle:"How to read source signals",helpScoped:"a child event identifies this family and has a resolved source record. Check which parent the document actually describes.",helpFamily:"the reference is in the family record but may not apply to every family link.",helpUnscoped:"a child event has a reference without specifying the family.",helpNone:"no suitable resolved source pointer was found. This does not mean historical evidence does not exist.",demoPrivacy:"The built-in demo uses entirely fictional data.",footer:"Local research tool · Does not modify GEDCOM",identityNote:"Possible identity issues were found. Verify that record IDs are stable and refer to the same people.",versionLabel:"GEDCOM",
      privacyMarkers:"The files contain access restriction markers. Detailed reports may still include the marked data. Do not share such reports without a separate review.",
      w_self_parent_link:"A person is listed as their own parent.",w_parent_birth_year_after_child:"The parent's birth year is later than the child's.",w_non_biological_or_qualified_link:"The relationship has a qualifier (for example, adoption). Do not assume biological parentage.",w_disputed_relationship:"The relationship is marked challenged or disproven.",w_multiple_families_for_pair:"This pair is linked in multiple families.",w_family_membership_changed:"The retained link has a changed list of families.",w_citation_signal_changed:"The retained link has a changed source signal.",w_citation_details_changed:"The retained link has changed source references.",w_relationship_qualifier_changed:"The retained link's qualifiers changed.",
      i_missing_gedcom_version:"GEDCOM version is missing in the header.",i_dangling_family_pointer:"The family pointer does not resolve to an individual record.",i_dangling_individual_family_pointer:"The individual's family pointer does not resolve.",i_dangling_event_family_pointer:"The event's family pointer does not resolve.",i_dangling_source_pointer:"The SOUR pointer does not resolve to a source record.",i_duplicate_family_link:"A family link is repeated.",i_duplicate_family_member:"A family member is repeated.",i_missing_family_reciprocal_link:"The link is recorded for an individual but has no reciprocal family pointer.",i_missing_individual_reciprocal_link:"The link is recorded in a family but the individual has no reciprocal pointer.",i_more_than_two_family_parents:"More than two parents are recorded in one family.",i_conflicting_birth_years:"An individual record contains conflicting birth years.",i_disputed_family_membership:"A challenged or disproven FAMC pointer is not listed as a child in the family. Review the assertion; it is not necessarily an error.",i_no_common_individual_ids:"No individual IDs overlap in the two nonempty files.",i_possible_identity_edit:"The same ID has a changed name and birth year, without a shared UID.",
      e_stable_ids_required:"Confirm that record IDs are stable.",e_invalid_input:"The input is not GEDCOM text.",e_input_too_large:"The file is too large to process.",e_invalid_encoding:"The file is not valid UTF-8 text.",e_invalid_syntax:"A GEDCOM line has invalid syntax.",e_invalid_nesting:"Invalid GEDCOM nesting level.",e_duplicate_record_id:"Duplicate record identifier.",e_invalid_envelope:"Invalid HEAD header or TRLR trailer.",e_missing_record_id:"A record lacks a required ID.",e_unsupported_encoding:"The header declares an unsupported encoding. Use UTF-8.",e_unsupported_version:"This GEDCOM version is unsupported. Use 5.5.1 or 7.",e_conflicting_record_type:"The same ID identifies different record types. Comparison is unsafe.",e_conflicting_uid:"The same ID has conflicting UIDs. Check that record IDs are stable.",e_moved_uid:"A UID moved to a different ID. Record matching is needed before comparison.",e_duplicate_uid:"A duplicate UID was found.",e_too_many_edges:"There are too many family links to process.",e_audit_too_complex:"The comparison exceeds the safe complexity limit. Try a smaller branch with preserved IDs.",e_generic:"Could not compare versions. Check the file format and stable IDs.",line:"line"
    }
  };
  const signalKeys = ["family_scoped_event_citation","family_citation_only","unscoped_event_citation","no_resolved_citation"];
  const signalLabels = ["sigScoped","sigFamily","sigUnscoped","sigNone"];
  const LIMIT=8*1024*1024, PAGE_SIZE=40, ISSUE_PAGE=60;
  let lang="ru", slots={before:null,after:null}, loading={before:false,after:false}, epochs={before:0,after:0}, operation=0, result=null, busy=false, demo=false, page=1, issueLimit=ISSUE_PAGE, lastError=null, exportMessage=null;
  let queryHandler;
  const t = key => copy[lang][key] || copy.en[key] || key;
  const num=n => new Intl.NumberFormat(lang).format(Number(n)||0);
  const labelSignal=s=>t(signalLabels[signalKeys.indexOf(s)]||"sigNone");
  const sentence = (key,fallback)=>copy[lang][key] || copy.en[key] || fallback;
  function el(tag, cls, value) {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(value!==undefined && value!==null) node.textContent=String(value);
    return node;
  }
  function bytes(size) {
    if(size<1024) return size+" B";
    if(size<1024*1024) return new Intl.NumberFormat(lang,{maximumFractionDigits:1}).format(size/1024)+" KB";
    return new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(size/(1024*1024))+" MB";
  }
  function resetResults() {
    result=null;page=1;issueLimit=ISSUE_PAGE;exportMessage=null;
    $("results").hidden=true; $("relationship-list").replaceChildren();$("issue-list").replaceChildren();
    $("export-confirm").checked=false; $("download-json").disabled=true;$("download-csv").disabled=true;
    $("export-status").textContent="";
  }
  function reportError(key,extra={}) {
    lastError={key,...extra}; drawError();
  }
  function clearError(){lastError=null;drawError();}
  function drawError(){
    const box=$("error-box");
    box.hidden=!lastError;
    if(!lastError){box.textContent="";return;}
    const labels=[];
    if(lastError.file==="before"||lastError.file==="after") labels.push(t(lastError.file));
    if(Number.isInteger(lastError.line)&&lastError.line>0) labels.push(t("line")+" "+num(lastError.line));
    const msg=t(lastError.key);
    box.textContent=(labels.length?labels.join(" · ")+": ":"")+msg;
  }
  function updateSlots() {
    for(const key of ["before","after"]){
      const slot=slots[key];
      $(""+key+"-card").classList.toggle("selected",!!slot);
      $(key+"-name").textContent=loading[key]?t("reading"):slot?slot.name:t("noFile");
      $(key+"-size").textContent=slot?bytes(slot.size):"";
      $(key+"-select").querySelector("[data-i18n]").textContent=t(slot?"replace":"choose");
      $(key+"-select").setAttribute("aria-label",t(slot?"replace":"choose")+" — "+t(key+"Desc"));
    }
    const ready=!!slots.before&&!!slots.after&&!loading.before&&!loading.after;
    $("audit-btn").disabled=busy||!ready||!$("stable-ids").checked;
    $("stable-ids").disabled=busy;
    $("setup-status").textContent=busy?t("running"):loading.before||loading.after?t("reading"):result?t("processed"):!ready?t("readyHint"):!$("stable-ids").checked?t("confirmHint"):t("allReady");
  }
  function resetFilters(){
    $("search-input").value="";$("kind-filter").value="changes";$("citation-filter").value="all";$("warnings-filter").checked=false;
  }
  function invalidating(){
    operation++; busy=false;resetResults();clearError();$("stable-ids").checked=false;resetFilters();demo=false;
  }
  async function readFile(key,file) {
    if(!file)return;
    invalidating();
    // Replace both demo inputs as soon as a real file is selected.
    if(slots.before?.demo||slots.after?.demo){
      slots.before=null;slots.after=null;
      for(const k of ["before","after"]) {epochs[k]++;loading[k]=false;if(k!==key)$(k+"-input").value="";}
    }
    const epoch=++epochs[key];slots[key]=null;loading[key]=true;updateSlots();
    if(file.size>LIMIT){
      loading[key]=false;reportError("fileTooLarge",{file:key});updateSlots();return;
    }
    try{
      const buffer=await file.arrayBuffer();
      const data=new TextDecoder("utf-8",{fatal:true}).decode(buffer);
      if(epoch!==epochs[key])return;
      slots[key]={text:data,name:file.name||"GEDCOM",size:file.size,demo:false};
      if(!data.trim()) {slots[key]=null;reportError("e_invalid_input",{file:key});}
    }catch(_){
      if(epoch!==epochs[key])return;
      reportError("fileReadError",{file:key});
    }finally{
      if(epoch===epochs[key]){loading[key]=false;updateSlots();}
    }
  }
  async function loadDemo(){
    invalidating();
    for(const key of ["before","after"]){epochs[key]++;loading[key]=false;$(key+"-input").value="";slots[key]=null;}
    if(!window.KompasDemo || typeof KompasDemo.before!=="string" || typeof KompasDemo.after!=="string"){
      reportError("demoMissing");updateSlots();return;
    }
    demo=true;
    for(const key of ["before","after"]){
      const text=KompasDemo[key];slots[key]={text,name:key+".demo.ged",size:new TextEncoder().encode(text).length,demo:true};
    }
    $("stable-ids").checked=true;updateSlots();
    await runAudit();
  }
  function reset(){
    invalidating();
    slots={before:null,after:null};
    for(const key of ["before","after"]){epochs[key]++;loading[key]=false;$(key+"-input").value="";}
    updateSlots();
  }
  async function runAudit(){
    if(busy||!slots.before||!slots.after||!$("stable-ids").checked||loading.before||loading.after)return;
    const op=++operation;
    clearError();resetResults();resetFilters();busy=true;updateSlots();
    // Yield so the in-progress status can be painted before synchronous analysis.
    await new Promise(resolve=>setTimeout(resolve,35));
    if(op!==operation)return;
    try{
      if(!window.KompasCore || typeof KompasCore.audit!=="function")throw new Error("missing engine");
      const next=KompasCore.audit(slots.before.text,slots.after.text,{stableIds:true});
      if(op!==operation)return;
      result=next;drawResults();$("results").hidden=false;$("results-title").focus({preventScroll:true});$("results").scrollIntoView({block:"start",behavior:"smooth"});
    }catch(error){
      // Do not display arbitrary exceptions or input content. Only map known safe error codes.
      if(op===operation){
        const key="e_"+String(error?.code||"generic");
        reportError(copy.en[key]?key:"e_generic",{file:error?.file,line:error?.line});
      }
    }finally{
      if(op===operation){busy=false;updateSlots();}
    }
  }
  function drawResults(){
    if(!result)return;
    const summary=result.summary,meta=result.metadata||{};
    const fmtVersion=v=>v?t("versionLabel")+" "+v:t("versionUnknown");
    $("result-context").textContent=(demo?t("demoPrefix")+" · ":"")+t("before")+": "+num(meta.beforePeople)+" "+t("people")+" ("+fmtVersion(meta.beforeVersion)+") · "+t("after")+": "+num(meta.afterPeople)+" "+t("people")+" ("+fmtVersion(meta.afterVersion)+") · "+num(meta.sharedPeople)+" "+t("shared");
    const badge=$("review-badge");badge.textContent=t(summary.reviewRequired?"reviewYes":"reviewNo");badge.classList.toggle("attention",!!summary.reviewRequired);
    const metrics=$("metrics");metrics.replaceChildren();
    const values=[
      ["metricAdded",summary.added,"added"],["metricRemoved",summary.removed,"removed"],["metricUnchanged",summary.unchanged,""],["metricChanged",summary.changedUnchangedRows||0,""],["metricChronology",summary.chronologyWarnings,"warning"],["metricDangling",summary.danglingPointers,"warning"]
    ];
    for(const [name,value,cls] of values){
      const node=el("div","metric "+cls);node.append(el("strong","",num(value)),el("span","",t(name)));metrics.append(node);
    }
    const bars=$("citation-bars");bars.replaceChildren();
    for(let i=0;i<signalKeys.length;i++){
      const count=summary.citationCounts[signalKeys[i]]||0;
      const line=el("div","citation-bar");
      const progress=el("progress","citation-progress "+["scoped","family","unscoped","none"][i]);
      progress.max=Math.max(1,summary.added);progress.value=count;progress.setAttribute("aria-label",t(signalLabels[i])+": "+num(count));
      line.append(el("span","",t(signalLabels[i])),progress,el("span","citation-count",num(count)));bars.append(line);
    }
    const alerts=[];
    if(result.issues.some(i=>i.code==="no_common_individual_ids"||i.code==="possible_identity_edit"))alerts.push(t("identityNote"));
    if(meta.beforePrivacyMarkers||meta.afterPrivacyMarkers)alerts.push(t("privacyMarkers"));
    $("identity-note").textContent=alerts.join(" ");$("identity-note").hidden=!alerts.length;
    drawRows();drawIssues();
  }
  function filteredRows(){
    if(!result)return [];
    const type=$("kind-filter").value, signal=$("citation-filter").value, warn=$("warnings-filter").checked;
    const q=$("search-input").value.trim().toLocaleLowerCase(lang);
    return result.rows.filter(row=>{
      const warnings=row.warnings||[];
      if(type==="changes"&&row.kind==="unchanged"&&!warnings.length)return false;
      if(type!=="changes"&&type!=="all"&&row.kind!==type)return false;
      if(signal!=="all"&&row.citationSignal!==signal)return false;
      if(warn&&!warnings.length)return false;
      if(q){
        const data=[row.childName,row.parentName,row.childId,row.parentId,...(row.familyIds||[]),...(row.citations||[]).flatMap(c=>[c.title,c.sourceId,c.page])];
        if(!data.some(v=>String(v||"").toLocaleLowerCase(lang).includes(q)))return false;
      }
      return true;
    });
  }
  function drawRows(){
    const list=$("relationship-list");list.replaceChildren();
    if(!result)return;
    const rows=filteredRows(), pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));page=Math.min(page,pages);
    $("list-count").textContent=t("found")+": "+num(rows.length)+" "+t("of")+" "+num(result.rows.length);
    $("pager").hidden=pages<=1;
    $("page-label").textContent=t("page")+" "+num(page)+" "+t("of")+" "+num(pages);
    $("prev-page").disabled=page<=1;$("next-page").disabled=page>=pages;
    if(!rows.length){list.append(el("div","empty",t(result.rows.length?"noMatching":"noRelationships")));return;}
    const frag=document.createDocumentFragment();
    for(const row of rows.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE))frag.append(renderRow(row));
    list.append(frag);
  }
  function renderRow(row){
    const details=el("details","relation");
    const summary=el("summary");
    const people=el("div","rel-people");
    const person=(role,name,id,year)=>{
      const p=el("div","rel-person");
      p.append(el("span","rel-role",t(role)),el("span","rel-name",name||t("unknownName")),el("span","rel-id",String(id||"")+(year!==null&&year!==undefined?" · "+year:"")));
      return p;
    };
    const connector=el("span","rel-connector","›");connector.setAttribute("aria-hidden","true");
    people.append(person("parent",row.parentName,row.parentId,row.parentBirthYear),connector,person("child",row.childName,row.childId,row.childBirthYear));
    const badges=el("div","rel-badges");
    badges.append(el("span","badge "+row.kind,t(row.kind+"Badge")),el("span","badge signal",labelSignal(row.citationSignal)));
    const warnings=row.warnings||[];
    if(warnings.length)badges.append(el("span","badge warning",t("warningBadge")+" · "+num(warnings.length)));
    const chevron=el("span","chevron");chevron.setAttribute("aria-hidden","true");
    summary.append(people,badges,chevron);details.append(summary);
    const content=el("div","rel-content");
    const inf=el("div","rel-info");
    inf.append(el("span","",t(row.kind==="removed"?"basisBefore":"basisAfter")));
    const families=el("div");families.append(el("strong","",t("familyIds")+": "),document.createTextNode((row.familyIds||[]).join(", ")||"—"));inf.append(families);
    if(row.previousCitationSignal&&row.previousCitationSignal!==row.citationSignal){
      const prior=el("div");prior.append(el("strong","",t("beforeSignal")+": "),document.createTextNode(labelSignal(row.previousCitationSignal)));inf.append(prior);
    }
    if((row.relationshipQualifiers||[]).length){
      const qualifierText=row.relationshipQualifiers.map(q=>q.familyId+": "+(q.values||[]).join(", ")).join(" · ");
      const qual=el("div");qual.append(el("strong","",t("qualifiers")+": "),document.createTextNode(qualifierText));inf.append(qual);
    }
    content.append(inf);
    if(warnings.length){
      const wl=el("ul","warning-list");
      for(const w of warnings)wl.append(el("li","",sentence("w_"+w,w)));
      content.append(el("h4","",t("warningTitle")),wl);
    }
    const citations=el("div","rel-citations");citations.append(el("h4","",t("sourceList")));
    if(!(row.citations||[]).length)citations.append(el("p","",t("noneListed")));
    else for(const citation of row.citations){
      const c=el("div","citation-row");
      c.append(el("strong","",citation.title||t("untitledSource")));
      const labels=[citation.sourceId,labelSignal(citation.scope),citation.familyId].filter(Boolean);
      if(citation.eventTag)labels.push(t("event")+": "+citation.eventTag);
      c.append(el("span","",labels.join(" · ")));
      if(citation.page)c.append(el("span","",t("pageRef")+": "+citation.page));
      citations.append(c);
    }
    content.append(citations);details.append(content);
    return details;
  }
  function drawIssues(){
    if(!result)return;
    const list=$("issue-list");list.replaceChildren();
    const cycle=$("integrity-cycle");
    const messages=[];
    if(result.summary.cycle)messages.push(t("cycle"));
    if(result.metadata?.beforeCycle)messages.push(t("beforeCycle"));
    cycle.textContent=messages.join(" ");cycle.hidden=!messages.length;
    const issues=result.issues||[];
    if(!issues.length)list.append(el("div","empty",t("issuesNone")));
    else for(const issue of issues.slice(0,issueLimit)){
      const row=el("div","issue");
      const snap=issue.snapshot==="before"?"snapshotBefore":issue.snapshot==="after"?"snapshotAfter":"snapshotComparison";
      const labels=[t(snap)];
      if(issue.recordId)labels.push(t("record")+": "+issue.recordId);
      if(issue.targetId)labels.push(t("pointer")+": "+issue.targetId);
      row.append(el("strong","",sentence("i_"+issue.code,issue.code)),el("span","",labels.join(" · ")));list.append(row);
    }
    const more=$("show-more-issues");more.hidden=issues.length<=issueLimit;more.textContent=t("moreIssues")+" ("+num(issueLimit)+" "+t("of")+" "+num(issues.length)+")";
  }
  function download(name,mime,data) {
    let url;
    try {
      url=URL.createObjectURL(new Blob([data],{type:mime}));
      const a=el("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
      // Some mobile browsers need a delay to perform the download.
      setTimeout(()=>URL.revokeObjectURL(url),12000);
      exportMessage="exportDone";
    } catch (_) {
      if(url)URL.revokeObjectURL(url);
      exportMessage="exportFailed";
    }
    $("export-status").textContent=t(exportMessage);
  }
  function exportSummary(){
    if(!result)return;
    // Explicit allowlist: no filenames, record IDs, names, or source titles.
    const s=result.summary,m=result.metadata||{};
    const payload={app:"Kompas Evidence",scope:"summary",added:s.added,removed:s.removed,retained:s.unchanged,changedRetained:s.changedUnchangedRows||0,sourceSignalsAdded:Object.fromEntries(signalKeys.map(k=>[k,s.citationCounts[k]||0])),chronologyWarningsAfter:s.chronologyWarnings,danglingPointersAfter:s.danglingPointers,cycleAfter:!!s.cycle,reviewRequired:!!s.reviewRequired,structuralIssues:(result.issues||[]).length,peopleBefore:m.beforePeople,peopleAfter:m.afterPeople,sharedPersonIds:m.sharedPeople};
    download("kompas-summary.json","application/json;charset=utf-8",JSON.stringify(payload,null,2));
  }
  function csvCell(value){
    let s=String(value??"");
    // Quote every field, guard spreadsheet formulas even after leading whitespace/control chars.
    if(/^[\s\u0000-\u001f\u007f\u200b\ufeff]*[=+\-@]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replace(/"/g,'""')+'"';
  }
  function exportDetails(format){
    if(!result||!$("export-confirm").checked)return;
    if(format==="json"){
      download("kompas-details.json","application/json;charset=utf-8",JSON.stringify({app:"Kompas Evidence",scope:"detailed",...result},null,2));return;
    }
    const header=["change","parent_id","parent_name","parent_birth_year","child_id","child_name","child_birth_year","family_ids","source_signal","citations_json","relationship_qualifiers_json","warnings"];
    const rows=result.rows.map(r=>[r.kind,r.parentId,r.parentName,r.parentBirthYear,r.childId,r.childName,r.childBirthYear,(r.familyIds||[]).join("; "),r.citationSignal,JSON.stringify(r.citations||[]),JSON.stringify(r.relationshipQualifiers||[]),(r.warnings||[]).join("; ")]);
    const csv=[header,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n");
    download("kompas-links.csv","text/csv;charset=utf-8","\ufeff"+csv);
  }
  // The independent workspaces retain their state when the view changes.
  let journalMounted=false,matchMounted=false;
  function workspaceLanguage(){
    if(!$("workspace-nav"))return;
    $("workspace-nav").setAttribute("aria-label",lang==="ru"?"Разделы приложения":"Application workspaces");
    $("journal-tab").textContent=lang==="ru"?"Дерево и журнал":"Tree and journal";
    $("audit-tab").textContent=lang==="ru"?"Проверка изменений":"Change audit";
    $("journal-root").setAttribute("aria-label",lang==="ru"?"Дерево и журнал":"Tree and journal");
    $("match-tab").textContent=lang==="ru"?"Сопоставление":"Identity matching";
    $("match-root").setAttribute("aria-label",lang==="ru"?"Сопоставление":"Identity matching");
    if(journalMounted && globalThis.KompasJournalUI?.setLanguage)globalThis.KompasJournalUI.setLanguage(lang);
    if(matchMounted && globalThis.KompasMatchUI?.setLanguage)globalThis.KompasMatchUI.setLanguage(lang);
  }
  function switchWorkspace(next) {
    if(!$("workspace-nav"))return;
    const journal=next==="journal", match=next==="match", audit=next==="audit";
    $("main").hidden=!audit;
    $("journal-root").hidden=!journal;
    $("match-root").hidden=!match;
    $("audit-tab").setAttribute("aria-pressed",String(audit));
    $("journal-tab").setAttribute("aria-pressed",String(journal));
    $("match-tab").setAttribute("aria-pressed",String(match));
    const skip=document.querySelector?.(".skip");
    if(skip)skip.setAttribute("href",journal?"#journal-root":match?"#match-root":"#main");
    if(journal&&!journalMounted){
      try{
        if(!globalThis.KompasJournalUI?.mount)throw new Error("journal unavailable");
        $("journal-root").replaceChildren();
        globalThis.KompasJournalUI.mount($("journal-root"));
        journalMounted=true;
        workspaceLanguage();
      }catch(_){
        const error=document.createElement("p");
        error.setAttribute("role","alert");
        error.textContent=lang==="ru"?"Не удалось открыть журнал. Обновите приложение.":"The journal could not be opened. Reload the application.";
        $("journal-root").replaceChildren(error);
      }
    }
    if(match&&!matchMounted){
      try {
        if(!globalThis.KompasMatchUI?.mount)throw new Error("matcher unavailable");
        $("match-root").replaceChildren();
        globalThis.KompasMatchUI.mount($("match-root"),lang);
        matchMounted=true;
      }catch(_){
        const error=document.createElement("p");
        error.setAttribute("role","alert");
        error.textContent=lang==="ru"?"Не удалось открыть сопоставление. Обновите приложение.":"Identity matching could not be opened. Reload the application.";
        $("match-root").replaceChildren(error);
      }
    }
  }
  function setLang(next){
    if(next!==lang && journalMounted && globalThis.KompasJournalUI?.allowLanguageChange && !globalThis.KompasJournalUI.allowLanguageChange())return;
    lang=next;document.documentElement.lang=next;
    $("lang-ru").setAttribute("aria-pressed",String(next==="ru"));$("lang-en").setAttribute("aria-pressed",String(next==="en"));
    for(const node of document.querySelectorAll("[data-i18n]"))node.textContent=t(node.dataset.i18n);
    for(const node of document.querySelectorAll("[data-i18n-placeholder]"))node.placeholder=t(node.dataset.i18nPlaceholder);
    $("before-input").setAttribute("aria-label",t("beforeDesc"));$("after-input").setAttribute("aria-label",t("afterDesc"));
    updateSlots();drawError();
    if(result)drawResults();
    if(exportMessage)$("export-status").textContent=t(exportMessage);
    workspaceLanguage();
  }
  for(const key of ["before","after"]){
    $(key+"-select").addEventListener("click",()=>$(key+"-input").click());
    $(key+"-input").addEventListener("change",event=>readFile(key,event.target.files?.[0]));
    const card=$(key+"-card");
    card.addEventListener("dragover",event=>{
      if(!Array.from(event.dataTransfer?.types||[]).includes("Files"))return;
      event.preventDefault();event.dataTransfer.dropEffect="copy";card.classList.add("drag-over");
    });
    card.addEventListener("dragleave",event=>{if(!card.contains(event.relatedTarget))card.classList.remove("drag-over");});
    card.addEventListener("drop",event=>{
      event.preventDefault();card.classList.remove("drag-over");
      const files=event.dataTransfer?.files;
      if(!files?.length)return;
      if(files.length!==1){reportError("dropMany",{file:key});return;}
      $(key+"-input").value="";readFile(key,files[0]);
    });
  }
  document.addEventListener("dragover",event=>{if(Array.from(event.dataTransfer?.types||[]).includes("Files"))event.preventDefault();});
  document.addEventListener("drop",event=>{if(event.dataTransfer?.files?.length)event.preventDefault();});
  $("stable-ids").addEventListener("change",()=>{if(!$("stable-ids").checked){operation++;busy=false;resetResults();}clearError();updateSlots();});
  $("demo-btn").addEventListener("click",loadDemo);$("clear-btn").addEventListener("click",reset);$("audit-btn").addEventListener("click",runAudit);
  $("lang-ru").addEventListener("click",()=>setLang("ru"));$("lang-en").addEventListener("click",()=>setLang("en"));
  $("search-input").addEventListener("input",()=>{clearTimeout(queryHandler);queryHandler=setTimeout(()=>{page=1;drawRows();},120);});
  for(const id of ["kind-filter","citation-filter","warnings-filter"])$(id).addEventListener("change",()=>{page=1;drawRows();});
  $("prev-page").addEventListener("click",()=>{page=Math.max(1,page-1);drawRows();$("list-count").scrollIntoView({block:"nearest"});});
  $("next-page").addEventListener("click",()=>{page++;drawRows();$("list-count").scrollIntoView({block:"nearest"});});
  $("show-more-issues").addEventListener("click",()=>{issueLimit+=ISSUE_PAGE;drawIssues();});
  $("export-confirm").addEventListener("change",()=>{$("download-json").disabled=!$("export-confirm").checked;$("download-csv").disabled=!$("export-confirm").checked;});
  $("download-summary").addEventListener("click",exportSummary);
  $("download-json").addEventListener("click",()=>exportDetails("json"));
  $("download-csv").addEventListener("click",()=>exportDetails("csv"));
  if($("workspace-nav")){
    $("journal-tab").addEventListener("click",()=>switchWorkspace("journal"));
    $("audit-tab").addEventListener("click",()=>switchWorkspace("audit"));
    $("match-tab").addEventListener("click",()=>switchWorkspace("match"));
  }
  setLang("ru");
  switchWorkspace("journal");
})();
