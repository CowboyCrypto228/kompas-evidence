/* Kompas Evidence: current-record search. No checkpoint search or network. */
(function(root,factory){
  "use strict";
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.KompasSearch=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
  "use strict";
  const TYPES=Object.freeze(["people","links","entries","documents","evidence","tasks","hypotheses"]);
  const LIMITS=Object.freeze({query:200,terms:20,page:100,snippet:240,title:240,field:8000,work:160_000_000});
  const CAPS={people:10000,links:20000,entries:20000,documents:10000,evidence:20000,tasks:10000,hypotheses:10000};
  // Explicit allowlists. Never inspect snapshots, arbitrary fields, or import warnings.
  const FIELDS=Object.freeze({
    people:["id","name","birthDate","birthPlace","deathDate","notes"],
    links:["id","childId","parentId","role","kind","status","statusReason","notes"],
    entries:["id","personId","linkId","sourceName","url","archive","fund","inventory","case","folio","frames","coverage","unchecked","checkedDate","outcome","quotation","notes","argumentsFor","argumentsAgainst","nextTask","query"],
    documents:["id","title","recordType","sourceName","url","archive","fund","inventory","case","folio","originalStatus","checkedDate","transcription","translation","notes"],
    evidence:["id","documentId","personId","linkId","fragment","quotation","argumentsFor","argumentsAgainst","frames","coverage","unchecked","notes"],
    tasks:["id","personId","linkId","hypothesisId","title","status","priority","modernPlace","historicalPlace","jurisdiction","parish","period","sourceName","coverage","unchecked","blockedReason","notes"],
    hypotheses:["id","personId","linkId","title","claim","status","argumentsFor","argumentsAgainst","nextStep","notes"]
  });
  const own=(v,k)=>Object.prototype.hasOwnProperty.call(v,k);
  const fail=(code,message)=>{const e=new Error(message);e.code=code;throw e;};
  // Literal substring search only: no phonetics, romanization, or identity inference.
  const fold=v=>v.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
  const compact=v=>v.replace(/\s+/gu," ").trim();
  function clip(v,n){
    if(v.length<=n)return v;
    let end=n-1;if(end>0&&/[\uD800-\uDBFF]/.test(v[end-1]))end--;
    return v.slice(0,end)+"…";
  }
  function displaySnippet(raw,needles){
    const text=compact(raw),normalized=fold(text);
    const positions=needles.map(v=>normalized.indexOf(v)).filter(v=>v>=0);
    // Context only; approximate offset when Unicode normalization changes length.
    const first=positions.length?Math.min(...positions):0;
    if(text.length<=LIMITS.snippet)return text;
    let start=Math.min(Math.max(0,first-60),Math.max(0,text.length-LIMITS.snippet+2));
    if(start&&/[\uDC00-\uDFFF]/.test(text[start]))start++;
    const lead=start?"…":"",room=LIMITS.snippet-lead.length;
    return lead+clip(text.slice(start),room);
  }
  function queryTerms(q){
    if(typeof q!=="string"||q.length>LIMITS.query||q.includes("\0"))fail("invalid_search_query","Search query must be text of up to 200 characters.");
    const terms=[...new Set(fold(q).trim().split(/\s+/u).filter(Boolean))];
    if(terms.length>LIMITS.terms)fail("search_too_many_terms","Use up to 20 search terms.");
    return terms;
  }
  function pageNumber(n,fallback,min,max){
    if(!Number.isSafeInteger(n))return fallback;
    return Math.max(min,Math.min(max,n));
  }
  function safeString(obj,key){
    if(!obj||!own(obj,key))return "";
    const value=obj[key];
    if(typeof value!=="string"||value.length>LIMITS.field||value.includes("\0"))fail("invalid_search_state","Search requires a validated journal.");
    return value;
  }
  function getRecords(state){
    if(!state||typeof state!=="object"||Array.isArray(state))fail("invalid_search_state","Search requires a journal object.");
    const lists={};
    for(const type of TYPES){
      const rows=own(state,type)?state[type]:[];
      if(!Array.isArray(rows)||rows.length>CAPS[type])fail("invalid_search_state","Search requires a validated journal.");
      for(const r of rows)if(!r||typeof r!=="object"||Array.isArray(r)||!safeString(r,"id").trim())fail("invalid_search_state","Search requires a validated journal.");
      lists[type]=rows;
    }
    return lists;
  }
  function search(state,query,options={}){
    if(!options||typeof options!=="object"||Array.isArray(options))fail("invalid_search_options","Invalid search options.");
    const type=options.type??"all";
    if(type!=="all"&&!TYPES.includes(type))fail("invalid_search_type","Unknown search record type.");
    const limit=pageNumber(options.limit,25,1,LIMITS.page),offset=pageNumber(options.offset,0,0,Number.MAX_SAFE_INTEGER);
    const terms=queryTerms(query);
    if(!terms.length)return {total:0,results:[],limit,offset};
    const lists=getRecords(state),maps={};
    for(const t of ["people","links","documents","hypotheses"])maps[t]=new Map(lists[t].map(r=>[r.id,r]));
    const personName=id=>safeString(maps.people.get(id),"name");
    const titleOf=(t,r,ctx)=>{
      if(t==="people")return safeString(r,"name")||r.id;
      if(t==="links")return (personName(r.childId)||r.childId)+" → "+(personName(r.parentId)||r.parentId);
      if(t==="entries")return safeString(r,"sourceName")||r.id;
      if(t==="evidence")return safeString(maps.documents.get(ctx.documentId),"title")||safeString(r,"fragment")||r.id;
      return safeString(r,"title")||r.id;
    };
    function context(t,r){
      const out={};
      if(t==="people"){out.personId=r.id;return out;}
      if(t==="documents"){out.documentId=r.id;return out;}
      if(t==="hypotheses")out.hypothesisId=r.id;
      if(t==="links"){out.linkId=r.id;out.personId=r.childId;return out;}
      for(const key of ["personId","linkId","documentId","hypothesisId"])if(safeString(r,key))out[key]=r[key];
      if(!out.personId&&out.linkId){const l=maps.links.get(out.linkId);if(l)out.personId=safeString(l,"childId");}
      return out;
    }
    let work=0,total=0;
    const results=[];
    const normalizedContext=new Map();
    function spend(n){
      work+=n;
      if(work>LIMITS.work)fail("search_too_complex","This search exceeds the local work limit. Narrow the record type or query.");
    }
    function contextFold(raw){
      if(normalizedContext.has(raw))return normalizedContext.get(raw);
      const value=fold(raw);
      if(normalizedContext.size<10000)normalizedContext.set(raw,value);
      return value;
    }
    function fieldsFor(t,r,ctx){
      const fields=[];
      const add=(key,value,related=false)=>{if(value)fields.push({key,value,related});};
      for(const key of FIELDS[t])add(key,safeString(r,key));
      if(t!=="people"){
        if(ctx.personId){add("relatedPersonId",ctx.personId,true);add("relatedPersonName",personName(ctx.personId),true);}
        const l=maps.links.get(ctx.linkId);
        if(l){
          const c=safeString(l,"childId"),p=safeString(l,"parentId");
          add("relatedChildId",c,true);add("relatedParentId",p,true);
          add("relatedChildName",personName(c),true);add("relatedParentName",personName(p),true);
        }
        if(t!=="documents"&&ctx.documentId)add("relatedDocumentTitle",safeString(maps.documents.get(ctx.documentId),"title"),true);
        if(t!=="hypotheses"&&ctx.hypothesisId)add("relatedHypothesisTitle",safeString(maps.hypotheses.get(ctx.hypothesisId),"title"),true);
      }
      return fields;
    }
    for(const t of (type==="all"?TYPES:[type]))for(const record of lists[t]){
      spend(1);
      const ctx=context(t,record),fields=fieldsFor(t,record,ctx),hits=new Set(),matching=[],keys=new Set();
      for(const f of fields){
        // Charge before normalization/token scans, including repeated associations.
        spend((f.value.length+1)*(terms.length+1));
        const hay=f.related?contextFold(f.value):fold(f.value);
        const found=terms.filter(term=>hay.includes(term));
        if(found.length){
          for(const term of found)hits.add(term);
          if(!keys.has(f.key)){keys.add(f.key);matching.push({field:f,found});}
        }
      }
      if(hits.size!==terms.length)continue;
      if(total>=offset&&results.length<limit){
        // Prefer a substantive direct match over ID/context-only information.
        const best=matching.find(x=>!x.field.related&&!/Id$|^id$/.test(x.field.key))||matching[0];
        const title=clip(compact(titleOf(t,record,ctx)),LIMITS.title);
        const snippet=best?displaySnippet(best.field.value,best.found):"";
        results.push({type:t,id:record.id,title,snippet,matchedFields:[...keys],...ctx});
      }
      total++;
    }
    return {total,results,limit,offset};
  }
  return Object.freeze({search,TYPES,LIMITS});
});
