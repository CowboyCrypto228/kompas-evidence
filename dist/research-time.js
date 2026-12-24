/* Local chronology and recorded research coverage. No identity or proof inference. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.KompasResearchTime=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const MONTHS="JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");
  function parseDate(value){
    if(typeof value!=="string"||value.length>64)return null;
    const s=value.trim().toUpperCase();let y,m=null,d=null,match;
    if((match=/^(\d{4})$/.exec(s)))y=Number(match[1]);
    else if((match=/^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s))){
      y=Number(match[1]);m=Number(match[2]);d=match[3]===undefined?null:Number(match[3]);
    }else if((match=/^(?:(\d{1,2}) )?([A-Z]{3}) (\d{4})$/.exec(s))){
      y=Number(match[3]);m=MONTHS.indexOf(match[2])+1;d=match[1]===undefined?null:Number(match[1]);
    }else return null;
    if(y<1||y>9999||m!==null&&(m<1||m>12))return null;
    const leap=y%4===0&&(y%100!==0||y%400===0);
    if(d!==null&&(d<1||d>[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1]))return null;
    return {year:y,month:m,day:d};
  }
  // Only warn when the entire earlier event's possible date interval ends before
  // the entire later event's interval begins. Partial dates are not exact birthdays.
  function before(a,b){
    if(!a||!b)return false;
    if(a.year!==b.year)return a.year<b.year;
    if(a.month===null||b.month===null)return false;
    if(a.month!==b.month)return a.month<b.month;
    return a.day!==null&&b.day!==null&&a.day<b.day;
  }
  function analyze(state,personId){
    const people=state?.people||[],links=state?.links||[],entries=state?.entries||[],docs=state?.documents||[],evidence=state?.evidence||[];
    const personMap=new Map(people.map(p=>[p.id,p])),linkMap=new Map(links.map(l=>[l.id,l]));
    const selected=personId===undefined||personId===null||personId===""?null:personId;
    const events=[],issues=[],eventDates=new WeakMap(),docContext=new Map(),scope=e=>!selected||e.personId===selected||[linkMap.get(e.linkId)?.childId,linkMap.get(e.linkId)?.parentId].includes(selected);
    function event(kind,personId,recordId,date,title,place="",linkId=""){
      if(typeof date!=="string"||!date.trim())return;
      const parsed=parseDate(date);
      const row={kind,personId,recordId,date,year:parsed?.year??null,place,title,linkId};eventDates.set(row,parsed);events.push(row);
    }
    for(const p of people){
      if(selected&&p.id!==selected)continue;
      event("birth",p.id,p.id,p.birthDate,p.name,p.birthPlace);
      event("death",p.id,p.id,p.deathDate,p.name);
      if(before(parseDate(p.deathDate),parseDate(p.birthDate)))issues.push({code:"death_before_birth",personId:p.id});
    }
    for(const link of links){
      if(selected&&![link.childId,link.parentId].includes(selected))continue;
      const c=personMap.get(link.childId),p=personMap.get(link.parentId);
      if(!c||!p)continue;
      const cb=parseDate(c.birthDate),pb=parseDate(p.birthDate),pd=parseDate(p.deathDate);
      if(before(cb,pb))issues.push({code:"claimed_parent_younger_than_child",personId:c.id,otherPersonId:p.id,linkId:link.id});
      if(link.kind==="biological"&&cb&&pd&&cb.year-pd.year>1)issues.push({code:"biological_parent_death_before_child",personId:c.id,otherPersonId:p.id,linkId:link.id,params:{yearGap:cb.year-pd.year}});
    }
    for(const e of entries)if(scope(e)){
      event("research_check",e.personId||linkMap.get(e.linkId)?.childId||"",e.id,e.checkedDate,e.sourceName,"",e.linkId||"");
    }
    for(const a of evidence)if(scope(a)){
      // One check event per unique document, not one per evidence attachment.
      if(!docContext.has(a.documentId))docContext.set(a.documentId,{personId:selected||a.personId||linkMap.get(a.linkId)?.childId||"",linkId:a.linkId||""});
    }
    for(const d of docs){
      if(selected&&!docContext.has(d.id))continue;
      const context=docContext.get(d.id)||{};
      event("document_check",context.personId||"",d.id,d.checkedDate,d.title,"",context.linkId||"");
    }
    // Historical events first, research record dates separate. Unknown dates last.
    events.sort((a,b)=>{
      const group=x=>x.kind==="birth"||x.kind==="death"?0:1;
      if(group(a)!==group(b))return group(a)-group(b);
      const da=eventDates.get(a),db=eventDates.get(b);
      if(!da&&!db)return 0;if(!da)return 1;if(!db)return -1;
      return da.year-db.year||(da.month??0)-(db.month??0)||(da.day??0)-(db.day??0);
    });
    const tasks={todo:0,in_progress:0,blocked:0,done:0},outcomes={positive:0,negative:0,conflict:0,blocked:0,planned:0};
    for(const t of state?.tasks||[])if(scope(t)&&Object.prototype.hasOwnProperty.call(tasks,t.status))tasks[t.status]++;
    for(const e of entries)if(scope(e)&&Object.prototype.hasOwnProperty.call(outcomes,e.outcome))outcomes[e.outcome]++;
    const historicalEvents=events.filter(e=>e.kind==="birth"||e.kind==="death").length;
    return {events,issues,summary:{historicalEvents,researchChecks:events.length-historicalEvents,unknownDateEvents:events.filter(e=>e.year===null).length,issues:issues.length,tasks,outcomes}};
  }
  return Object.freeze({parseDate,analyze});
});
