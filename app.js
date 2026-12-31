import * as pdfjs from "./lib/pdf.min.mjs";import{detect,toLines}from"./detect.js";import{match,keyOf,today,date}from"./match.js";
pdfjs.GlobalWorkerOptions.workerSrc=new URL("lib/pdf.worker.min.mjs",import.meta.url).href;
const $=i=>document.getElementById(i),el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e},wait=m=>new Promise(r=>setTimeout(r,m)),lib=p=>new URL("lib/"+p,import.meta.url).href;
let S=null,zoom=1,tool=null,sign=null,after=null,hist=[];
const busy=m=>{$("busy").hidden=!m;if(m)$("bmsg").textContent=m};
const narrow=()=>matchMedia("(max-width:860px)").matches,view=v=>{$("work").dataset.v=v;document.querySelectorAll("#tabs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v==v))};

async function open(bytes,name){busy("Opening the form…");$("err").textContent="";let doc;try{
  const sig=String.fromCharCode(...bytes.slice(0,4));
  if(sig!="%PDF"){const d=await PDFLib.PDFDocument.create(),png=bytes[0]==137,im=png?await d.embedPng(bytes):await d.embedJpg(bytes),k=Math.min(595/im.width,842/im.height),p=d.addPage([im.width*k,im.height*k]);p.drawImage(im,{x:0,y:0,width:im.width*k,height:im.height*k});bytes=await d.save()}
  doc=await pdfjs.getDocument({data:bytes.slice(),cMapUrl:lib("cmaps/"),cMapPacked:true,standardFontDataUrl:lib("standard_fonts/"),wasmUrl:lib("wasm/")}).promise}
 catch(e){busy();$("err").textContent=e.name=="PasswordException"?"This PDF has a password. Save a copy without the password, then open that copy.":"That file couldn’t be opened. Choose a PDF, JPG or PNG file.";return}
 try{const s={bytes,name,pages:[],fields:[],extra:[],qs:[]};
 for(let n=1;n<=doc.numPages;n++){busy(`Reading page ${n} of ${doc.numPages}…`);const page=await doc.getPage(n),vp=page.getViewport({scale:1}),k=2,v2=page.getViewport({scale:k}),c=el("canvas",{width:Math.round(v2.width),height:Math.round(v2.height)}),g=c.getContext("2d",{willReadFrequently:true});
  g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);await page.render({canvasContext:g,canvas:c,viewport:v2,annotationMode:pdfjs.AnnotationMode.ENABLE_FORMS}).promise;
  const tc=await page.getTextContent();let items=tc.items.filter(i=>i.str).map(i=>{const m=pdfjs.Util.transform(vp.transform,i.transform);return{s:i.str,x:m[4],y:m[5],w:i.width,h:Math.hypot(m[2],m[3])}});
  const an=(await page.getAnnotations()).filter(a=>a.subtype=="Widget"&&!a.hidden&&!a.pushButton&&a.fieldName);
  if(items.filter(i=>i.s.trim()).length<8&&!an.length){busy(`Page ${n} is a scan. Reading the words…`);try{items=await ocr(c,k);const B=detect(gray(g,c),c.width,c.height,k,[]).filter(f=>f.kind!="text");items=items.filter(i=>!B.some(b=>i.x+i.w/2>b.x-2&&i.x+i.w/2<b.x+b.w+2&&i.y-3>b.y-2&&i.y-3<b.y+b.h+3))}catch{s.noocr=true}}
  let lines=toLines(items);s.pages.push({n,vp,w:vp.width,h:vp.height,c});let F;
  if(an.length)F=an.filter(a=>!a.readOnly).map(a=>{const r=[...vp.convertToViewportPoint(a.rect[0],a.rect[1]),...vp.convertToViewportPoint(a.rect[2],a.rect[3])],x=Math.min(r[0],r[2]),y=Math.min(r[1],r[3]),w=Math.abs(r[2]-r[0]),h=Math.abs(r[3]-r[1]);return{x,y,w,h,acro:a.fieldName,tip:a.alternativeText,max:a.maxLen,comb:a.comb,multi:a.multiLine,kind:a.checkBox||a.radioButton?"tick":a.fieldType=="Ch"?"pick":"text",sig:a.fieldType=="Sig",radio:a.radioButton,on:a.buttonValue??a.exportValue,opts:a.options?.map(o=>o.displayValue),val:a.checkBox||a.radioButton?(a.fieldValue&&a.fieldValue!="Off"&&a.fieldValue==(a.buttonValue??a.exportValue)):Array.isArray(a.fieldValue)?a.fieldValue[0]:a.fieldValue||""}});
  else F=detect(gray(g,c),c.width,c.height,k,lines);
  if(an.length)label(F,lines);for(const f of F){f.page=n-1;f.val??=f.kind=="tick"?false:""}s.fields.push(...F);await wait(0)}
 S=s;hist=[];questions();$("fname").textContent=name;$("tools").hidden=$("work").hidden=false;$("start").hidden=true;$("story").value="";zoom=0;render();view("ask");
 const n=S.qs.filter(q=>!q.other).length;$("report").textContent=n?`Found ${n} question${n>1?"s":""} on ${S.pages.length} page${S.pages.length>1?"s":""}. Write about yourself above, or answer them one by one.`:(s.noocr?"The words on this scan couldn’t be read. ":"")+"No blanks were found on this form. Use Add text, Add tick and Signature to write on the page.";$("paper").scrollTop=0;$("ask").scrollTop=0}
 catch(e){console.error(e);$("err").textContent="This PDF couldn’t be read all the way through. Try saving it again as a new PDF, then open that."}finally{busy()}}
function gray(g,c){const d=g.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(c.width*c.height);for(let i=0,j=0;i<o.length;i++,j+=4)o[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;return o}
let ow;async function ocr(c,k){if(!ow){const T=(await import("./lib/ocr/tesseract.esm.min.js")).default;ow=await T.createWorker("eng",1,{workerPath:lib("ocr/worker.min.js"),corePath:lib("ocr/tesseract-core-simd-lstm.wasm.js"),langPath:lib("ocr/"),workerBlobURL:false,gzip:true})}
 const{data}=await ow.recognize(c,{},{blocks:true});return(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words.filter(w=>w.confidence>35).map(w=>({s:w.text,x:w.bbox.x0/k,y:l.bbox.y1/k-2,w:(w.bbox.x1-w.bbox.x0)/k,h:Math.min(14,(l.bbox.y1-l.bbox.y0)/k*.9)})))))}
// labels for PDFs that already have typing fields
function label(F,lines){const nice=s=>s.split(".").pop().replace(/\[\d+\]/g,"").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/[_-]+/g," ").trim();
 for(const f of F){let best=60,g="";for(const l of lines){let t=l.s.replace(/[_.]{3,}.*/,"").trim(),x1=l.x1;if(!t||t.length>90)continue;if(/_{3,}/.test(l.s))x1=Math.min(x1,f.x);let d=1e9;const row=l.y>f.y-2&&l.y<f.y+f.h+5;
   if(f.kind=="tick"&&row&&l.x>=f.x+f.w-3)d=l.x-f.x-f.w;else if(row&&x1<=f.x+4&&l.x<f.x)d=(f.x-x1)*.5;else if(f.kind!="tick"&&l.y<=f.y+3&&f.y-l.y<20&&l.x<f.x+f.w&&l.x1>f.x)d=8+f.y-l.y+Math.abs(l.x-f.x)*.1;if(d<best){best=d;g=t}}
  const nm=nice(f.acro),hard=/^(text|field|check ?box|undefined|topmost|\W|\d)*$/i.test(nm);f.label=((f.tip&&f.tip.length<140?f.tip:"")||(best<14&&g)||(!hard&&nm)||g||"Box").replace(/\s*[:?]?\s*$/,m=>m.includes("?")?"?":"");f.other=/employer|payer|witness|office use/i.test(f.acro+" "+(f.tip||""))&&!/employee/i.test(f.acro);
  if(f.kind=="tick"){let b=90;for(const l of lines){if(!/[?:]/.test(l.s)||l.y>f.y+f.h+3||l.x>f.x+2)continue;const d=Math.max(0,f.y-l.y)+(f.x-l.x)*.2;if(d<b&&l.s!=f.label){b=d;f.q=l.s}}if(f.radio&&f.on&&(f.label=="Box"||f.label==f.tip))f.label=String(f.on)}}}

const ASK={first:"What is your first name?",surname:"What is your surname (family name)?",other:"Do you have a middle name?",name:"What is your full name?",email:"What is your email address?",dob:"What is your date of birth?",phone:"What is your phone number?",suburb:"What suburb or town do you live in?",state:"Which state or territory?",post:"What is your postcode?",address:"What is your address?",tfn:"What is your tax file number (TFN)?",sign:"Your signature",prev:"Have you changed your name? If yes, what was it before?",date:"What date are you signing?",bsb:"What is your BSB?",acc:"What is your account number?",accname:"What name is on the account?",emname:"Who is your emergency contact?",emphone:"What is your emergency contact’s phone number?",job:"What is your job or position?"};
function questions(){const Q=[];for(const f of S.fields){if(f.kind=="tick"){const q=f.q&&Q.find(q=>q.kind=="tick"&&q.key==f.q&&q.page==f.page&&!!q.other==!!f.other)||f.radio&&Q.find(q=>q.kind=="tick"&&q.f[0].acro==f.acro);if(q){q.f.push(f);continue}
    Q.push({kind:"tick",key:f.q,page:f.page,other:f.other,f:[f],t:f.q||"Does this apply to you?"});continue}
   const k=f.sig?"sign":keyOf(f.label);f.k=k;Q.push({kind:k=="sign"?"sign":f.kind,k,page:f.page,other:f.other,f:[f],t:/\?$/.test(f.label)&&k!="sign"?f.label:f.label=="Box"?"What goes in this box?":ASK[k]&&f.label.length<48?ASK[k]:f.label,sub:ASK[k]&&f.label.length<48&&!/\?$/.test(f.label)?f.label:""})}
 for(const q of Q)if(q.kind=="tick"){q.t=q.t.replace(/\s*:\s*$/,"").replace(/^\d{1,2}[.)]?\s+/,"").replace(/^i am an?$/i,"Which one are you?");const L=q.f.map(f=>f.label.toLowerCase());q.one=q.f.length>1&&(q.f[0].radio||/only one|one only|are you|title|which|basis/i.test(q.t+" "+q.key)||L.some(l=>/^(yes|no)\b/.test(l)))}
 S.qs=Q;const box=$("qs");box.replaceChildren();const oth=Q.filter(q=>q.other);Q.filter(q=>!q.other).forEach(q=>box.append(card(q)));
 if(oth.length)box.append(el("details",{},el("summary",{textContent:`Not for you: ${oth.length} blank${oth.length>1?"s":""} for the employer or office`}),...oth.map(card)));sync()}
function card(q){const id="q"+S.qs.indexOf(q),d=el("div",{className:"q"});q.el=d;const sm=el("small",{textContent:[q.sub&&`On the form: “${q.sub}”`,S.pages.length>1&&"Page "+(q.page+1)].filter(Boolean).join(" · ")});
 if(q.kind=="tick"){d.append(el("span",{className:"l",textContent:q.t,id}));const c=el("div",{className:"ch",role:"group"});c.setAttribute("aria-labelledby",id);q.btn=q.f.map(f=>{const b=el("button",{textContent:f.label});b.onclick=()=>{snap();const v=!f.val;if(q.one)q.f.forEach(o=>o.val=false);f.val=v;show(q);sync()};c.append(b);return b});d.append(c)}
 else if(q.kind=="sign"){d.append(el("span",{className:"l",textContent:q.t}));q.btn=[el("button",{textContent:"Draw signature"})];q.btn[0].onclick=()=>askSign(v=>{snap();q.f[0].img=v;show(q);sync()});d.append(q.btn[0])}
 else{d.append(el("label",{htmlFor:id,textContent:q.t}));const f=q.f[0];q.in=q.kind=="pick"&&f.opts?el("select",{id},el("option",{value:"",textContent:"Choose"}),...f.opts.map(o=>el("option",{textContent:o,value:o}))):f.multi?el("textarea",{id,rows:3}):el("input",{id,autocomplete:"off",placeholder:/^(dob|date|effective)$/.test(q.k)?"DD/MM/YYYY":""});q.in.onfocus=()=>{snap();show(q)};q.in.oninput=()=>{f.val=q.in.value;sync()};q.in.onchange=()=>{if(/^(dob|date|effective)$/.test(q.k)){f.val=date(q.in.value)||q.in.value;sync()}};d.append(q.in);
  if(q.k=="date"){const b=el("button",{textContent:"Today"});b.style.marginTop="6px";b.onclick=()=>{snap();f.val=today();show(q);sync()};d.append(b)}}
 if(sm.textContent)d.append(sm);return d}
const done=q=>q.f.some(f=>f.kind=="tick"?f.val:f.img||String(f.val).trim());
function sync(){for(const q of S.qs){if(q.in&&q.in.value!=q.f[0].val)q.in.value=q.f[0].val;if(q.kind=="tick")q.btn.forEach((b,i)=>b.setAttribute("aria-pressed",!!q.f[i].val));if(q.kind=="sign")q.btn[0].textContent=q.f[0].img?"Change signature":"Draw signature"}
 const m=S.qs.filter(q=>!q.other),n=m.filter(done).length;$("count").textContent=m.length?`${n} of ${m.length} answered`:"";$("next").hidden=n==m.length;paint()}
function show(q,go=true){document.querySelectorAll(".on").forEach(e=>e.classList.remove("on"));q.el.classList.add("on");for(const f of q.f)f.hot?.classList.add("on");if(go&&!(narrow()&&$("work").dataset.v=="ask"))q.f[0].hot?.scrollIntoView({block:"center",inline:"nearest",behavior:"smooth"})}

// where each letter goes, in page points
function cells(f){return f.rows}
export function place(f){const o=[];if(f.kind=="tick"){if(f.val)o.push({t:"X",x:f.x+f.w/2,y:f.y+f.h/2,s:Math.min(f.h*.95,f.w*1.1,15),c:1});return o}
 let v=String(f.val||"").trim();if(!v)return o;
 if(f.kind=="comb"){v=v.toUpperCase();const R=f.rows,k=f.k,L=R[0].length;if(["dob","date","effective"].includes(k))v=(date(v)||v).replace(/\D/g,"").replace(L==6?/^(....)..(..)$/:/$^/,"$1$2");else if(["tfn","abn","phone","post","bsb","acc","emphone","bphone"].includes(k))v=v.replace(/^\+61 ?/,"0").replace(/[^\dA-Z]/g,"");
  const parts=[];let r=v;for(let i=0;i<R.length;i++){const n=R[i].length;if(r.length<=n||i==R.length-1){parts.push(r);r=""}else{let c=r.lastIndexOf(" ",n);if(c<1||/@/.test(r))c=n;parts.push(r.slice(0,c));r=r.slice(c).trimStart()}}
  parts.forEach((p,i)=>[...p].slice(0,R[i].length).forEach((ch,j)=>{const b=R[i][j];if(ch!=" ")o.push({t:ch,x:b.x+b.w/2,y:b.y+b.h/2,s:Math.min(b.h*.72,b.w*1.05,13),c:1})}));f.over=parts.some((p,i)=>p.length>R[i].length);return o}
 if(f.comb&&f.max){[...v].slice(0,f.max).forEach((ch,j)=>o.push({t:ch,x:f.x+f.w/f.max*(j+.5),y:f.y+f.h/2,s:Math.min(12,f.h*.75),c:1}));return o}
 let s=Math.min(12,Math.max(7,f.h*.72));const mc=place.m??=document.createElement("canvas").getContext("2d"),wd=(t,z)=>{mc.font=z+"px Helvetica,Arial,sans-serif";return mc.measureText(t).width};
 if((f.multi||f.h>30)&&wd(v,s)>f.w-6||v.includes("\n")){for(s=11;s>6;s-=.5){const ls=[];for(const p of v.split("\n")){let l="";for(const w of p.split(" ")){if(l&&wd(l+" "+w,s)>f.w-6){ls.push(l);l=w}else l=l?l+" "+w:w}ls.push(l)}if(ls.length*s*1.25<=f.h||s<=6.5){ls.forEach((t,i)=>o.push({t,x:f.x+3,y:f.y+2+s*.62+i*s*1.25,s}));return o}}}
 while(s>5&&wd(v,s)>f.w-4)s-=.5;f.over=wd(v,s)>f.w;o.push({t:v,x:f.x+3,y:f.y+f.h/2,s});return o}
function render(){const box=$("pages");box.replaceChildren();if(!zoom)zoom=Math.max(.45,Math.min(1.7,(($("paper").clientWidth||innerWidth)-(narrow()?22:44))/Math.max(...S.pages.map(p=>p.w))));
 for(const p of S.pages){const d=el("div",{className:"pg"});d.style.width=p.w*zoom+"px";d.style.height=p.h*zoom+"px";d.append(p.c);p.el=d;d.onclick=e=>{if(!tool){sel();return}if(e.target.closest(".x"))return;const r=d.getBoundingClientRect();drop(p,(e.clientX-r.left)/zoom,(e.clientY-r.top)/zoom)};box.append(d)}
 for(const f of S.fields){const b=el("button",{className:"f",tabIndex:-1,title:f.label});b.setAttribute("aria-label",f.label);const w=Math.max(f.w,8),h=Math.max(f.h,8);b.style.cssText=`left:${f.x*zoom}px;top:${f.y*zoom}px;width:${w*zoom}px;height:${h*zoom}px`;f.hot=b;b.onclick=e=>{if(tool)return;e.stopPropagation();const q=S.qs.find(q=>q.f.includes(f));if(q.kind=="tick"){q.btn[q.f.indexOf(f)].click();return}if(q.kind=="sign"){q.btn[0].click();return}if(q.other)q.el.closest("details").open=true;if(narrow())view("ask");show(q,false);q.el.scrollIntoView({block:"center"});q.in.focus({preventScroll:true})};S.pages[f.page].el.append(b)}
 S.extra.forEach(drawExtra);paint()}
function paint(only){if(!S.pages[0].el)return;for(const f of S.fields){if(only&&f!=only)continue;f.ink?.forEach(e=>e.remove());f.ink=[];f.hot.classList.toggle("oth",!!f.other);const pg=S.pages[f.page].el;
  if(f.img){const i=el("img",{src:f.img.src,className:"w",alt:""}),b=fit(f);i.style.cssText=`left:${b.x*zoom}px;top:${b.y*zoom}px;width:${b.w*zoom}px`;pg.append(i);f.ink.push(i)}
  else for(const c of place(f)){const s=el("span",{className:"w"+(only?" new":""),textContent:c.t});s.style.cssText=`left:${c.x*zoom}px;top:${c.y*zoom}px;font-size:${c.s*zoom}px;transform:translate(${c.c?"-50%":"0"},-50%)`;pg.append(s);f.ink.push(s)}
  f.hot.classList.toggle("has",f.ink.length>0)}}
const fit=f=>{const r=f.img.w/f.img.h,H=Math.max(f.h,24),w=Math.min(f.w,H*r),h=w/r;return{x:f.x+2,y:f.y+f.h-h,w,h}};

// the main button: read the plain words, then write the form
async function fill(){const t=$("story").value.trim();view(narrow()?"paper":"ask");if(narrow())render();snap();const{out,left}=t?match(t,S.fields):{out:new Map,left:[]},hold=[];
 for(const q of S.qs)if(q.one&&q.f.some(f=>out.has(f)))q.f.forEach(f=>f.val=false);
 for(const[f,v]of out){let x=v;if(f.kind=="pick"){x=f.opts?.find(o=>o.toLowerCase()==String(v).toLowerCase())??f.opts?.find(o=>o.toLowerCase().startsWith(String(v).toLowerCase().slice(0,3)));if(!x)continue}hold.push([f,x])}
 for(const f of S.fields)if(f.k&&!f.other&&!out.has(f)&&!f.val&&f.kind!="tick"&&["name","email","phone","dob","tfn"].includes(f.k)){const o=S.fields.find(o=>o!=f&&o.k==f.k&&!o.other&&(out.get(o)||o.val));if(o)hold.push([f,out.get(o)||o.val])}
 const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;$("fill").disabled=true;for(const[f,v]of hold){f.val=v;paint(f);if(!calm){f.hot.scrollIntoView({block:"nearest",inline:"nearest"});await wait(Math.min(110,2200/hold.length))}}$("fill").disabled=false;sync();
 const m=S.qs.filter(q=>!q.other&&!done(q)),R=[];R.push(hold.length?`Filled ${hold.length} place${hold.length>1?"s":""}. Check each one on the form.`:t?"Nothing in that matched this form. Try “My surname is …” or answer the questions below.":m.length?"Write about yourself above first, or answer the questions below.":"Every question has an answer.");
 if(left.length)R.push("Couldn’t place: "+left.slice(0,5).map(s=>`“${s.slice(0,60)}”`).join(", ")+".");if(m.length&&hold.length)R.push("Still empty: "+m.slice(0,6).map(q=>q.sub||q.t.replace(/\?$/,"")).join("; ")+(m.length>6?`; and ${m.length-6} more`:"")+".");
 const ov=S.fields.filter(f=>f.over&&f.val);if(ov.length)R.push("Too long for the boxes: "+ov.map(f=>f.label).join(", ")+".");$("report").textContent=R.join("\n");$("hint").textContent=narrow()?R[0]:""}
$("fill").onclick=fill;$("next").onclick=()=>{const q=S.qs.find(q=>!q.other&&!done(q));if(!q)return;show(q);q.el.scrollIntoView({block:"center"});(q.in||q.btn[0]).focus({preventScroll:true})};

// undo
function snap(){const j=JSON.stringify([S.fields.map(f=>f.val),S.extra.map(({el,...e})=>e)]),im=S.fields.map(f=>f.img);if(hist.at(-1)?.j!=j)hist.push({j,im})}
$("undo").onclick=()=>{let h;const now=JSON.stringify([S.fields.map(f=>f.val),S.extra.map(({el,...e})=>e)]);while((h=hist.pop())&&h.j==now&&h.im.every((x,i)=>x==S.fields[i].img));if(!h)return;const[v,x]=JSON.parse(h.j);S.fields.forEach((f,i)=>{f.val=v[i];f.img=h.im[i]});S.extra=x;render();sync()};

// free writing on the page
function setTool(t){tool=tool==t?null:t;document.querySelectorAll("[data-t]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.t==tool));document.querySelectorAll(".pg").forEach(p=>p.classList.toggle("place",!!tool));document.querySelectorAll(".f").forEach(f=>f.style.pointerEvents=tool?"none":"");$("hint").textContent=tool?"Tap the page where it should go.":""}
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{if(b.dataset.t=="sign"&&tool!="sign")askSign(v=>{sign=v;setTool("sign")});else setTool(b.dataset.t)});
function drop(p,x,y){snap();const t=tool,e=t=="text"?{k:t,page:p.n-1,x,y:y-6,s:11,t:""}:t=="tick"?{k:t,page:p.n-1,x:x-5,y:y-6,s:13,t:"X"}:{k:t,page:p.n-1,x:x-60,y:y-20,w:120,h:120*sign.h/sign.w,src:sign.src};S.extra.push(e);setTool(null);drawExtra(e);sel(e);if(t=="text")e.el.querySelector("[contenteditable]").focus()}
function sel(e){S.extra.forEach(o=>o.el?.classList.toggle("sel",o==e));S.extra=S.extra.filter(o=>{if(o!=e&&o.k=="text"&&!o.t.trim()){o.el?.remove();return false}return true})}
function drawExtra(e){e.el?.remove();const d=el("div",{className:"x"}),pos=()=>{d.style.left=e.x*zoom+"px";d.style.top=e.y*zoom+"px";if(e.k=="sign")d.style.width=e.w*zoom+"px";else d.style.fontSize=e.s*zoom+"px"};e.el=d;let body;
 if(e.k=="sign")body=el("img",{src:e.src,alt:"Signature"});else{body=el("span",{textContent:e.t});if(e.k=="text"){body.contentEditable="plaintext-only";body.setAttribute("role","textbox");body.setAttribute("aria-label","Text on the page");body.style.cssText="display:inline-block;min-width:1em;outline:0;cursor:text";body.oninput=()=>e.t=body.textContent}}
 const b=(t,l,f)=>{const q=el("button",{textContent:t});q.setAttribute("aria-label",l);q.onclick=v=>{v.stopPropagation();f()};return q},sz=m=>()=>{if(e.k=="sign"){e.w*=m;e.h*=m}else e.s=Math.max(5,e.s*m);pos()};
 d.append(body,el("div",{className:"d"},b("−","Smaller",sz(.88)),b("+","Bigger",sz(1.14)),b("Delete","Delete",()=>{snap();S.extra=S.extra.filter(o=>o!=e);d.remove()})));
 d.onclick=v=>v.stopPropagation();d.onpointerdown=v=>{if(v.target.closest(".d"))return;sel(e);const x=v.clientX,y=v.clientY,a=e.x,c=e.y;let mv=false;d.onpointermove=m=>{if(!mv&&Math.hypot(m.clientX-x,m.clientY-y)<4)return;if(!mv){mv=true;snap();d.setPointerCapture(v.pointerId)}e.x=a+(m.clientX-x)/zoom;e.y=c+(m.clientY-y)/zoom;pos()};d.onpointerup=d.onpointercancel=()=>{d.onpointermove=null}};
 pos();S.pages[e.page].el.append(d)}

// signature
const pad=$("pad"),pg=pad.getContext("2d",{willReadFrequently:true});let dn=false,inked=false;const pt=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]};
pad.onpointerdown=e=>{dn=true;pad.setPointerCapture(e.pointerId);pg.lineWidth=9;pg.lineCap=pg.lineJoin="round";pg.strokeStyle=$("ink").value=="blue"?"#1130a8":"#000";pg.beginPath();pg.moveTo(...pt(e))};pad.onpointermove=e=>{if(dn){pg.lineTo(...pt(e));pg.stroke();inked=true}};pad.onpointerup=pad.onpointercancel=()=>dn=false;
const clr=()=>{pg.clearRect(0,0,pad.width,pad.height);inked=false};function askSign(cb){after=cb;clr();$("sd").showModal()}$("sclr").onclick=clr;$("scan").onclick=()=>$("sd").close();
$("sok").onclick=()=>{if(!inked)return;const d=pg.getImageData(0,0,pad.width,pad.height).data;let a=1e9,b=0,c=1e9,e=0;for(let y=0;y<pad.height;y++)for(let x=0;x<pad.width;x++)if(d[(y*pad.width+x)*4+3]){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);e=Math.max(e,y)}const w=b-a+13,h=e-c+13,o=el("canvas",{width:w,height:h});o.getContext("2d").drawImage(pad,a-6,c-6,w,h,0,0,w,h);$("sd").close();after({src:o.toDataURL(),w,h})};

// voice
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec;if(!SR)$("mic").hidden=true;
$("mic").onclick=()=>{if(rec){rec.stop();return}const r=rec=new SR;r.lang="en-AU";r.continuous=true;r.interimResults=false;r.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){const t=e.results[i][0].transcript.trim();$("story").value=($("story").value.trim()+" "+t[0].toUpperCase()+t.slice(1)+".").trim()}};
 r.onerror=e=>$("report").textContent={"not-allowed":"The microphone is blocked. Allow it in your browser, then try again.",network:"Voice isn’t working in this browser. Try Chrome, or type instead."}[e.error]||"I didn’t hear anything. Try again, or type instead.";r.onend=()=>{rec=null;$("mic").textContent="Speak";$("mic").classList.remove("rec")};
 try{r.start();$("mic").textContent="Stop";$("mic").classList.add("rec");$("report").textContent="Listening. Your browser sends speech to its maker to turn it into words, so type private numbers instead."}catch{rec=null}};

// save
export async function build(){const{PDFDocument,StandardFonts,rgb,degrees}=PDFLib,d=await PDFDocument.load(S.bytes,{updateMetadata:false}),font=await d.embedFont(StandardFonts.Helvetica),blue=$("ink").value=="blue",color=blue?rgb(.067,.188,.66):rgb(0,0,0),P=d.getPages();
 const text=async(p,c)=>{const vp=p.vp,pg=P[p.n-1],rot=degrees(vp.rotation);let ok=true;try{font.encodeText(c.t)}catch{ok=false}
   if(ok){const w=font.widthOfTextAtSize(c.t,c.s),[x,y]=vp.convertToPdfPoint(c.x-(c.c?w/2:0),c.y+c.s*.355);pg.drawText(c.t,{x,y,size:c.s,font,color,rotate:rot})}
   else{const k=6,cv=el("canvas"),g=cv.getContext("2d"),ft=`${c.s*k}px "Noto Sans Devanagari","Nirmala UI",Arial,sans-serif`;g.font=ft;cv.width=Math.ceil(g.measureText(c.t).width)+4;cv.height=Math.ceil(c.s*k*1.6);g.font=ft;g.fillStyle=blue?"#1130a8":"#000";g.textBaseline="middle";g.fillText(c.t,2,cv.height/2);await img(p,cv.toDataURL(),c.x-(c.c?cv.width/k/2:0),c.y-cv.height/k/2,cv.width/k,cv.height/k)}};
 const img=async(p,src,x,y,w,h)=>{const[a,b]=p.vp.convertToPdfPoint(x,y+h);P[p.n-1].drawImage(await d.embedPng(src),{x:a,y:b,width:w,height:h,rotate:degrees(p.vp.rotation)})};
 const acro=S.fields.some(f=>f.acro),form=acro&&d.getForm(),late=[];if(acro)try{form.deleteXFA()}catch{}
 for(const f of S.fields){const p=S.pages[f.page];if(f.img){const b=fit(f);late.push(()=>img(p,f.img.src,b.x,b.y,b.w,b.h));continue}
  if(f.acro){try{const q=form.getField(f.acro),v=String(f.val??"");if(f.kind=="tick"){if(f.radio){if(f.val){const g=S.fields.filter(o=>o.acro==f.acro),o=q.getOptions();q.select(o.includes(String(f.on))?String(f.on):o[g.indexOf(f)])}}else f.val?q.check():q.uncheck()}else if(f.kind=="pick"){if(v)q.select(v)}else if(!f.sig){if(v)font.encodeText(v.replace(/\n/g," "));q.setText(v)}continue}catch(e){}}
  for(const c of place(f))late.push(()=>text(p,c))}
 if(acro){try{form.updateFieldAppearances(font)}catch{}
  // some apps save a second copy of each field on the page itself, so keep both the same
  const{PDFName:N,PDFDict:D}=PDFLib;for(const pg of P){const A=pg.node.Annots();if(!A)continue;for(let i=0;i<A.size();i++){const w=A.lookup(i);if(!(w instanceof D)||w.get(N.of("Subtype"))!=N.of("Widget"))continue;const t=w.lookup(N.of("T"));if(!t?.decodeText)continue;const q=form.getFieldMaybe(t.decodeText()),o=q?.acroField.getWidgets()[0]?.dict;if(!o||o==w)continue;for(const k of["V","AP","AS"]){const v=o.get(N.of(k))??(k=="V"?q.acroField.dict.get(N.of("V")):undefined);if(v)w.set(N.of(k),v);else if(k=="V")w.delete(N.of(k))}}}}
 for(const e of S.extra){const p=S.pages[e.page];late.push(()=>e.k=="sign"?img(p,e.src,e.x,e.y,e.w,e.h):e.t.trim()&&text(p,{t:e.t,x:e.x,y:e.y+e.s/2,s:e.s}))}
 for(const f of late)await f();return d.save({updateFieldAppearances:false})}
$("save").onclick=async()=>{busy("Saving…");try{const u=URL.createObjectURL(new Blob([await build()],{type:"application/pdf"})),a=el("a",{href:u,download:S.name.replace(/\.\w+$/,"")+" - filled.pdf"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);const m=S.qs.filter(q=>!q.other&&!done(q)).length;$("report").textContent="Saved to your downloads. Open it and check every answer before you send it."+(m?` ${m} question${m>1?"s are":" is"} still empty.`:"");$("hint").textContent="Saved to your downloads."}catch(e){console.error(e);$("report").textContent=/encrypt/i.test(e)?"This PDF is locked against changes, so it can’t be saved here. Print it to a new PDF, then open that copy.":"The form couldn’t be saved. Undo your last change and try again."}busy()};

// opening files
const load=async f=>{if(!f)return;if(f.size>6e7){$("err").textContent="That file is over 60 MB. Choose a smaller one.";return}await open(new Uint8Array(await f.arrayBuffer()),f.name)};
$("pick").onclick=()=>$("file").click();$("file").onchange=e=>{load(e.target.files[0]);e.target.value=""};$("open2").onclick=()=>{if(!S.fields.some(f=>f.val||f.img)&&!S.extra.length||confirm("Open another form? Answers you haven’t saved will be lost."))$("file").click()};
addEventListener("dragover",e=>{e.preventDefault();$("drop").classList.add("over")});addEventListener("dragleave",()=>$("drop").classList.remove("over"));addEventListener("drop",e=>{e.preventDefault();$("drop").classList.remove("over");if($("work").hidden)load(e.dataTransfer.files[0])});
addEventListener("beforeunload",e=>{if(S&&(S.fields.some(f=>f.val||f.img)||S.extra.length))e.preventDefault()});
$("ink").onchange=()=>$("pages").classList.toggle("blue",$("ink").value=="blue");$("in").onclick=()=>{zoom=Math.min(3,zoom*1.2);render()};$("out").onclick=()=>{zoom=Math.max(.35,zoom/1.2);render()};document.querySelectorAll("#tabs button").forEach(b=>b.onclick=()=>{view(b.dataset.v);if(b.dataset.v=="paper"){zoom=0;render()}});
$("sample").onclick=async()=>{const r=await fetch("sample-form.pdf");await open(new Uint8Array(await r.arrayBuffer()),"Sample club form.pdf");$("story").value="My name is Alex Morgan. I live at 12 Banksia Street, Fannie Bay NT 0820. I was born on 4 June 1998. My phone is 0400 000 000 and my email is alex@example.com. I am a casual player. I do not have a medical condition. My favourite position is goalkeeper. Emergency contact Sam Morgan 0400 111 222. Signed today."};
window.__app={open,fill,build,get S(){return S}};
