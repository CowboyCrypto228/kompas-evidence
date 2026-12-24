/* Local scan viewer. Files never leave this browser session. */
(function(root){
"use strict";
const MAX=25*1024*1024, MAX_PIXELS=16_000_000, MAX_DIM=8192;
const levels=[50,75,100,125,150,200,250,300];
const words={
 ru:{title:"Просмотр скана",intro:"Откройте изображение документа и вручную перепишите нужный фрагмент в лабораторию. OCR и автоматического распознавания нет.",privacy:"Файл остаётся только в этой сессии. Он не записывается в JSON и не сохраняется автоматически. После закрытия страницы выберите его снова.",choose:"Выбрать изображение или PDF",formats:"PNG, JPEG, WebP, GIF, BMP или PDF · до 25 МиБ. SVG не поддерживается.",empty:"Скан не выбран.",loading:"Открываем локальный файл…",invalid:"Неподдерживаемый или повреждённый формат файла.",tooLarge:"Файл превышает 25 МиБ.",decode:"Не удалось открыть изображение. Попробуйте другой файл.",zoom:"Масштаб относительно размера окна",fit:"По размеру окна",rotate:"Повернуть на 90°",contrast:"Усилить контраст",clear:"Закрыть файл",pdf:"Открыть PDF в браузере",pdfNote:"PDF не отображается внутри приложения. Нажмите «Открыть PDF в браузере»; если это не сработает, используйте системный просмотрщик. Файл остаётся локальным.",gif:"Анимация GIF не воспроизводится; показан кадр.",limited:"Масштаб ограничен для безопасной обработки больших изображений.",scroll:"Скан можно прокручивать внутри этой области."},
 en:{title:"Scan viewer",intro:"Open a document image and manually transcribe the relevant excerpt in the lab. No OCR or automatic recognition.",privacy:"The file stays in this session only. It is not included in JSON and is not saved automatically. Select it again after closing the page.",choose:"Choose an image or PDF",formats:"PNG, JPEG, WebP, GIF, BMP or PDF · up to 25 MiB. SVG is not supported.",empty:"No scan selected.",loading:"Opening the local file…",invalid:"Unsupported or damaged file format.",tooLarge:"File exceeds 25 MiB.",decode:"Could not open the image. Try another file.",zoom:"Zoom relative to window fit",fit:"Fit to window",rotate:"Rotate 90°",contrast:"Increase contrast",clear:"Close file",pdf:"Open PDF in browser",pdfNote:"PDFs are not shown inside this app. Choose “Open PDF in browser”; if unavailable, use your device's viewer. The file stays local.",gif:"GIF animation is not played; one frame is displayed.",limited:"Zoom is limited to safely process large images.",scroll:"Scroll the scan within this area."}
};
let host, panel, lang="ru", source=null, url=null, image=null, serial=0, zoom=100, rotation=0, high=false, mode="empty", format="", filename="", message="", resizeObserver=null;
function el(tag,cls,txt){const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;}
function button(txt,fn){const b=el("button","ks-button",txt);b.type="button";b.addEventListener("click",fn);return b;}
function release(){serial++;if(url){URL.revokeObjectURL(url);url=null;}source=null;image=null;mode="empty";format="";filename="";message="";zoom=100;rotation=0;high=false;}
function sniff(b){
 const starts=(...n)=>n.every((v,i)=>b[i]===v);
 if(starts(137,80,78,71,13,10,26,10))return ["png","image/png"];
 if(starts(255,216,255))return ["jpeg","image/jpeg"];
 if(starts(71,73,70,56,55,97)||starts(71,73,70,56,57,97))return ["gif","image/gif"];
 if(starts(82,73,70,70)&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80)return ["webp","image/webp"];
 if(starts(66,77))return ["bmp","image/bmp"];
 if(starts(37,80,68,70,45))return ["pdf","application/pdf"];
 return null;
}
async function load(file){
 if(!file)return;
 release();const token=serial;
 if(file.size>MAX){message="tooLarge";render();return;}
 if(file.size<5){message="invalid";render();return;}
 mode="loading";render();
 try {
 const detected=sniff(new Uint8Array(await file.slice(0,16).arrayBuffer()));
 if(token!==serial)return;
 if(!detected){mode="empty";message="invalid";render();return;}
 const [kind,mime]=detected;
 // Reject a contradicted active content type instead of trusting an extension.
 const declared=(file.type||"").toLowerCase();
 if(declared&&declared!=="application/octet-stream"&&declared!==mime&&!(kind==="bmp"&&["image/x-ms-bmp","image/x-bmp"].includes(declared))){mode="empty";message="invalid";render();return;}
 source=file;format=kind;filename=file.name||"scan";
 url=URL.createObjectURL(new Blob([file],{type:mime}));
 if(kind==="pdf"){mode="pdf";render();return;}
 const img=new Image();
 img.onload=()=>{if(token!==serial)return;if(!img.naturalWidth||!img.naturalHeight){release();message="decode";render();return;}image=img;mode="image";render();};
 img.onerror=()=>{if(token!==serial)return;release();message="decode";render();};
 img.src=url;
 }catch(_){if(token!==serial)return;release();message="invalid";render();}
}
function paint(){
 if(mode!=="image"||!image||!panel)return;
 const c=panel.querySelector(".ks-canvas"), viewport=panel.querySelector(".ks-viewport"),note=panel.querySelector(".ks-limit");
 if(!c||!viewport)return;
 const swap=rotation%180!==0, iw=image.naturalWidth,ih=image.naturalHeight, rw=swap?ih:iw,rh=swap?iw:ih;
 const fit=Math.min(Math.max(160,viewport.clientWidth||640)-12,1200)/rw;
 const fitHeight=Math.min(640,Math.max(240,(root.innerHeight||700)*0.62))/rh;
 const desired=Math.min(fit,fitHeight,1)*zoom/100;
 const factor=Math.min(desired,MAX_DIM/rw,MAX_DIM/rh,Math.sqrt(MAX_PIXELS/(rw*rh)));
 const w=Math.max(1,Math.floor(rw*factor)),h=Math.max(1,Math.floor(rh*factor));
 if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
 c.classList.toggle("ks-high",high);
 try{const ctx=c.getContext("2d");ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(rotation*Math.PI/180);ctx.drawImage(image,-iw*factor/2,-ih*factor/2,iw*factor,ih*factor);ctx.restore();note.textContent=factor<desired*0.99?words[lang].limited:"";}catch(_){note.textContent=words[lang].decode;}
}
function render(){
 if(!panel)return;
 const t=words[lang];panel.replaceChildren();
 panel.append(el("h3","",t.title),el("p","ks-note",t.intro),el("p","ks-note",t.privacy));
 const input=el("input");input.type="file";input.accept=".png,.jpg,.jpeg,.webp,.gif,.bmp,.pdf,image/png,image/jpeg,image/webp,image/gif,image/bmp,application/pdf";input.hidden=true;
 input.addEventListener("change",()=>{const f=input.files?.[0];input.value="";load(f);});
 const controls=el("div","ks-actions");controls.append(input,button(t.choose,()=>input.click()));
 if(mode!=="empty"||message)controls.append(button(t.clear,()=>{release();render();}));
 panel.append(controls,el("p","ks-note",t.formats));
 const status=el("p",message?"ks-error":"ks-note",message?t[message]:mode==="loading"?t.loading:mode==="empty"?t.empty:filename);
 status.setAttribute("role","status");status.setAttribute("aria-live","polite");panel.append(status);
 if(mode==="pdf"){
 const link=el("a","ks-button",t.pdf);link.href=url;link.target="_blank";link.rel="noopener noreferrer";
 panel.append(el("p","ks-note",t.pdfNote),link);
 }
 if(mode==="image"){
 const tools=el("div","ks-actions ks-tools");
 const label=el("label","ks-field",t.zoom),sel=el("select");for(const n of levels){const o=el("option","",n===100?"100% · "+t.fit:n+"%");o.value=String(n);sel.append(o);}sel.value=String(zoom);sel.addEventListener("change",()=>{zoom=Number(sel.value);paint();});label.append(sel);
 const rotationBtn=button(t.rotate,()=>{rotation=(rotation+90)%360;paint();});
 const contrast=button(t.contrast,()=>{high=!high;contrast.setAttribute("aria-pressed",String(high));paint();});contrast.setAttribute("aria-pressed",String(high));
 tools.append(label,rotationBtn,contrast);panel.append(tools);
 const view=el("div","ks-viewport");view.tabIndex=0;view.setAttribute("aria-label",t.scroll);
 const canvas=el("canvas","ks-canvas");canvas.setAttribute("role","img");canvas.setAttribute("aria-label",filename);view.append(canvas);panel.append(view,el("p","ks-note ks-limit",""),el("p","ks-note",format==="gif"?t.gif:t.scroll));
 paint();
 }
}
function mount(container,language="ru"){
 if(!container)return;lang=language==="en"?"en":"ru";
 if(!panel){panel=el("section","ks-panel");panel.setAttribute("aria-label",words[lang].title);}
 if(host!==container||panel.parentNode!==container){host=container;container.append(panel);}
 if(root.ResizeObserver&&!resizeObserver){resizeObserver=new ResizeObserver(()=>paint());resizeObserver.observe(panel);}
 render();
}
function setLanguage(next){lang=next==="en"?"en":"ru";if(panel)panel.setAttribute("aria-label",words[lang].title);render();}
function clear(){release();render();}
root.addEventListener?.("pagehide",()=>{release();render();});root.addEventListener?.("resize",paint);
root.KompasScanViewer=Object.freeze({mount,setLanguage,clear});
})(globalThis);
