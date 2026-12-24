/* Science Gate · Prepare for Exam
   Teachers upload a study guide or revision sheet (PDF, Word, PowerPoint, HTML, image or text).
   It becomes an interactive guide: parts, tables you can sort and cover, flip cards for terms,
   self-check questions, charts, zoomable images, read aloud, and a progress bar per student.
   "AI" mode uses the site's teacher AI route (t/ai); "Quick" mode works in the browser with no AI. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const P={course:null,list:[],cur:null,busy:false};
const isT=()=>!!(typeof CRS!=="undefined"&&CRS.user&&CRS.user.t);
const uid=()=>String((typeof CAL!=="undefined"&&CAL.uid)||(typeof HS!=="undefined"&&HS.uid)||"guest");
const ckey=k=>String(k||"").toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,40);
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const toast=(m,bad)=>{if(typeof lxToast==="function")lxToast(m,bad);else alert(m);};
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>no(new Error("Could not load "+src));document.head.appendChild(s);});

/* ---------- storage (D1 scope through the Mawhiba worker) ---------- */
async function apiList(k){if(isT()){const r=await mwApi("t/scope/get",{k:"prep:"+k});return Array.isArray(r&&r.data)?r.data:[];}
  const r=await saatApi("preplist",{k});return Array.isArray(r.list)?r.list:[];}
async function apiGet(k,id){if(isT()){const r=await mwApi("t/scope/get",{k:"prepd:"+k+":"+id});return r&&r.data;}const r=await saatApi("prepget",{k,id});return r.data;}
async function apiSave(k,g){const s=JSON.stringify(g);if(s.length>490000)throw new Error("too_large");
  await mwApi("t/scope/save",{k:"prepd:"+k+":"+g.id,data:g});
  const L=await apiList(k),i=L.findIndex(x=>x.id===g.id),row={id:g.id,t:g.title,at:Date.now(),by:(CRS.user&&CRS.user.n)||"",n:(g.parts||[]).length,hide:i>=0?L[i].hide:0,src:g.src||"",grades:g.grades||[],units:g.units||[]};
  if(i>=0)L[i]=row;else L.unshift(row);await mwApi("t/scope/save",{k:"prep:"+k,data:L});P.list=L;}
async function apiIndex(k,L){await mwApi("t/scope/save",{k:"prep:"+k,data:L});P.list=L;}

/* ---------- reading files ---------- */
function shrink(src,maxW=900,q=.66){return new Promise(ok=>{const im=new Image();im.onload=()=>{const w=Math.min(maxW,im.naturalWidth||maxW),h=Math.round((im.naturalHeight||1)*w/(im.naturalWidth||1));const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);try{ok(c.toDataURL("image/jpeg",q));}catch(_){ok(null);}};im.onerror=()=>ok(null);im.src=src;});}
function cleanHtml(html){const t=document.createElement("template");t.innerHTML=html;t.content.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button").forEach(e=>e.remove());
  t.content.querySelectorAll("*").forEach(e=>[...e.attributes].forEach(a=>{const n=a.name.toLowerCase();if(n.startsWith("on")||n==="style"||n==="class"||n==="id"||((n==="href"||n==="src")&&/^\s*javascript:/i.test(a.value)))e.removeAttribute(a.name);}));return t;}
async function extract(file,msg){const name=file.name.toLowerCase(),buf=await file.arrayBuffer(),out={html:"",text:"",imgs:[],pages:[],kind:""};
  if(/\.pdf$/.test(name)){out.kind="pdf";msg("Reading the PDF…");const pdfjs=await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs");pdfjs.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs";
    const doc=await pdfjs.getDocument({data:buf}).promise,N=Math.min(doc.numPages,40);let html="";
    for(let i=1;i<=N;i++){msg(`Reading page ${i} of ${doc.numPages}…`);const p=await doc.getPage(i),tc=await p.getTextContent();
      const lines=[];let last=null,cur=null;tc.items.forEach(it=>{const y=Math.round(it.transform[5]),sz=Math.round(Math.hypot(it.transform[2],it.transform[3]));if(!cur||Math.abs(y-last)>3){cur={t:"",sz:0};lines.push(cur);last=y;}cur.t+=(cur.t&&!/\s$/.test(cur.t)&&!/^\s/.test(it.str)?" ":"")+it.str;cur.sz=Math.max(cur.sz,sz);});
      const L=lines.map(l=>({t:l.t.replace(/\s+/g," ").trim(),sz:l.sz})).filter(l=>l.t);const med=L.map(l=>l.sz).sort((a,b)=>a-b)[Math.floor(L.length/2)]||10;
      html+=`<h2>Page ${i}</h2>`+L.map(l=>l.sz>=med*1.3&&l.t.length<90?`<h3>${esc(l.t)}</h3>`:`<p>${esc(l.t)}</p>`).join("");
      const v0=p.getViewport({scale:1}),v=p.getViewport({scale:1000/v0.width}),cv=document.createElement("canvas");cv.width=Math.round(v.width);cv.height=Math.round(v.height);const x=cv.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,cv.width,cv.height);await p.render({canvasContext:x,viewport:v}).promise;out.pages.push(cv.toDataURL("image/jpeg",.6));}
    out.html=html;}
  else if(/\.docx$/.test(name)){out.kind="docx";msg("Reading the Word file…");if(!window.mammoth)await loadScript("https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js");const r=await window.mammoth.convertToHtml({arrayBuffer:buf});out.html=r.value;}
  else if(/\.pptx$/.test(name)){out.kind="pptx";msg("Reading the PowerPoint…");if(!window.JSZip)await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");
    const z=await JSZip.loadAsync(buf),sl=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]);let html="";
    for(const f of sl.slice(0,80)){const n=+f.match(/(\d+)\.xml/)[1],x=await z.file(f).async("string"),d=new DOMParser().parseFromString(x,"application/xml");
      const paras=[...d.getElementsByTagNameNS("*","p")].map(p=>[...p.getElementsByTagNameNS("*","t")].map(t=>t.textContent).join("")).map(s=>s.trim()).filter(Boolean);
      let imgs="";try{const rel=await z.file(`ppt/slides/_rels/slide${n}.xml.rels`).async("string");const ids=[...x.matchAll(/r:embed="([^"]+)"/g)].map(m=>m[1]);
        for(const id of ids.slice(0,3)){const m=rel.match(new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`))||rel.match(new RegExp(`Target="([^"]+)"[^>]*Id="${id}"`));if(!m||!/\.(png|jpe?g|gif)$/i.test(m[1]))continue;const p=("ppt/slides/"+m[1]).replace(/slides\/\.\.\//,"");const fz=z.file(p);if(!fz)continue;const b64=await fz.async("base64");imgs+=`<img src="data:image/${/png$/i.test(p)?"png":"jpeg"};base64,${b64}">`;}}catch(_){}
      if(paras.length||imgs)html+=`<h2>${esc(paras[0]||"Slide "+n)}</h2>`+paras.slice(1).map(p=>`<p>${esc(p)}</p>`).join("")+imgs;}
    out.html=html;}
  else if(/\.(html?|xhtml)$/.test(name)){out.kind="html";const t=new TextDecoder().decode(buf);const d=new DOMParser().parseFromString(t,"text/html");out.html=d.body?d.body.innerHTML:t;}
  else if(/\.(txt|md)$/.test(name)){out.kind="text";const t=new TextDecoder().decode(buf);out.html=t.split(/\n{2,}/).map(b=>{b=b.trim();const h=b.match(/^#{1,3}\s+(.*)/);return h?`<h2>${esc(h[1])}</h2>`:/^[-*]\s/m.test(b)?`<ul>${b.split(/\n/).map(l=>`<li>${esc(l.replace(/^[-*]\s*/,""))}</li>`).join("")}</ul>`:`<p>${esc(b)}</p>`;}).join("");}
  else if(/\.(png|jpe?g|webp|gif)$/.test(name)){out.kind="image";const url=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(file);});out.pages.push(await shrink(url,1200,.75));out.html="";}
  else throw new Error("Choose a PDF, Word (.docx), PowerPoint (.pptx), web page (.html), text or image file.");
  // images inside the HTML → shrunk list, referenced as img:N
  if(out.html){const t=cleanHtml(out.html);const ims=[...t.content.querySelectorAll("img")];for(const im of ims.slice(0,30)){const s=im.getAttribute("src")||"";if(/^data:image/.test(s)){msg(`Preparing picture ${out.imgs.length+1}…`);const sm=await shrink(s);if(sm){im.setAttribute("src","img:"+out.imgs.length);out.imgs.push(sm);continue;}}im.remove();}
    ims.slice(30).forEach(i=>i.remove());const box=document.createElement("div");box.appendChild(t.content.cloneNode(true));out.html=box.innerHTML;out.text=box.innerText||box.textContent||"";}
  if(out.kind==="image")out.imgs.push(out.pages[0]);
  return out;}

/* ---------- quick conversion (no AI) ---------- */
function quick(ex,title){const box=document.createElement("div");box.innerHTML=ex.html||"";const parts=[];let cur=null;
  const start=h=>{cur={h:h||title||"Study guide",blocks:[]};parts.push(cur);};
  const push=b=>{if(!cur)start(title);const last=cur.blocks[cur.blocks.length-1];if(b.type==="text"&&last&&last.type==="text"&&last.html.length<1800)last.html+=b.html;else cur.blocks.push(b);};
  const nodes=[...box.childNodes];
  const termRe=/^\s*([^:–—\-]{2,60}?)\s*[:–—]\s+(.{8,})$/;
  for(let i=0;i<nodes.length;i++){const n=nodes[i];if(n.nodeType!==1){const t=(n.textContent||"").trim();if(t)push({type:"text",html:`<p>${esc(t)}</p>`});continue;}
    const tag=n.tagName;
    if(/^H[1-3]$/.test(tag)){const t=n.textContent.trim();if(t){start(t);}continue;}
    if(tag==="TABLE"){const rows=[...n.querySelectorAll("tr")].map(r=>[...r.children].map(c=>c.textContent.replace(/\s+/g," ").trim()));if(rows.length){const head=n.querySelector("th")?rows.shift():rows.length>1?rows.shift():rows[0].map((_,j)=>"Column "+(j+1));push({type:"table",head,rows});}continue;}
    if(tag==="IMG"||n.querySelector?.("img")){[...(tag==="IMG"?[n]:n.querySelectorAll("img"))].forEach(im=>{const s=im.getAttribute("src")||"";if(/^img:\d+$/.test(s))push({type:"img",src:s,cap:im.getAttribute("alt")||""});});if(tag==="IMG"||!n.textContent.trim())continue;}
    if(tag==="UL"||tag==="OL"){const items=[...n.querySelectorAll(":scope>li")].map(li=>li.textContent.replace(/\s+/g," ").trim()).filter(Boolean);
      const terms=items.map(t=>t.match(termRe)).filter(Boolean);
      if(terms.length>=2&&terms.length>=items.length*.6)push({type:"terms",items:terms.map(m=>[m[1].trim(),m[2].trim()])});
      else if(items.length)push({type:tag==="OL"?"steps":"list",items});continue;}
    const txt=n.textContent.replace(/\s+/g," ").trim();if(!txt)continue;
    // question with options: "1. Question?" then lines "A) ..." in following paragraphs
    if(/\?\s*$/.test(txt)||/^(\d+[.)]|Q\d+)/.test(txt)){const opts=[];let j=i+1,ans=-1;while(j<nodes.length&&opts.length<6){const o=(nodes[j].textContent||"").replace(/\s+/g," ").trim();const m=o.match(/^\(?([A-Fa-f])[.)]\s*(.+)/);if(!m)break;const strong=nodes[j].querySelector&&nodes[j].querySelector("strong,b");if(strong||/\(correct\)|✓|✔/.test(o))ans=opts.length;opts.push(m[2].replace(/\(correct\)|✓|✔/g,"").trim());j++;}
      if(opts.length>=2){push({type:"mcq",q:txt,o:opts,a:ans});i=j-1;continue;}}
    const tm=txt.match(termRe);if(tm&&txt.length<260&&(n.querySelector?.("strong,b")||/^[A-Z]/.test(tm[1]))){const last=cur&&cur.blocks[cur.blocks.length-1];if(last&&last.type==="terms")last.items.push([tm[1].trim(),tm[2].trim()]);else push({type:"terms",items:[[tm[1].trim(),tm[2].trim()]]});continue;}
    push({type:"text",html:`<p>${esc(txt)}</p>`});}
  if(ex.pages.length&&ex.kind==="pdf"){parts.forEach(p=>{const m=p.h.match(/^Page (\d+)$/);if(m){p.page=+m[1]-1;}});}
  if(ex.kind==="image")parts.push({h:title||"Revision sheet",blocks:[{type:"img",src:"img:0",cap:""}]});
  // merge tiny parts
  const out=[];parts.forEach(p=>{if(!p.blocks.length&&out.length)return;const last=out[out.length-1];if(last&&last.blocks.length<2&&p.blocks.length<2&&!last.page){last.blocks.push({type:"text",html:`<h4>${esc(p.h)}</h4>`},...p.blocks);}else out.push(p);});
  out.forEach(p=>{const t=p.blocks.filter(b=>b.type==="text").map(b=>b.html.replace(/<[^>]+>/g," ")).join(" ").replace(/\s+/g," ").trim();p.sum=t.split(/(?<=[.!?])\s/)[0]?.slice(0,200)||"";});
  return {title,parts:out.slice(0,40),imgs:ex.imgs,pages:ex.kind==="pdf"?ex.pages.slice(0,12):[],mode:"quick"};}

/* ---------- AI conversion ---------- */
async function ai(ex,title,msg){msg("Claude is building the interactive guide… (about a minute)");
  const schema=`{"title":"","parts":[{"h":"part heading","sum":"one-sentence summary","obj":["what the student should be able to do"],"blocks":[
 {"type":"text","html":"<p>short explanation, <b>key words</b></p>"},
 {"type":"table","head":["",""],"rows":[["",""]]},
 {"type":"terms","items":[["term","meaning"]]},
 {"type":"list","items":[""]},{"type":"steps","items":[""]},
 {"type":"img","src":"img:0","cap":"caption"},
 {"type":"chart","kind":"bar|line","title":"","labels":[""],"series":[{"name":"","values":[0]}],"unit":""},
 {"type":"mcq","q":"","o":["","","",""],"a":0,"why":"why the answer is right"},
 {"type":"tip","html":"exam tip"}]}]}`;
  const prompt=`You turn a teacher's study guide / revision sheet into an interactive revision page for school students.
Keep ALL the content of the source (definitions, facts, numbers, tables, diagrams). Do not invent facts that are not in the source, except short self-check questions that test the source content.
Rules:
- Split into 3–12 logical parts with clear headings in the source's language (keep Arabic as Arabic, English as English).
- Every table in the source becomes a "table" block with the same cells.
- Lists of terms with meanings become "terms" blocks.
- Numeric data that suits a graph also becomes a "chart" block (keep the table too).
- Pictures from the source are referenced by their id (img:0, img:1, …) in "img" blocks, placed where they belong. There are ${ex.imgs.length} pictures.
- Add 2–4 "mcq" self-check questions per part, with "a" = index of the correct option and a short "why".
- Add one "tip" with an exam tip per part when useful.
- html may only use p, b, i, u, br, ul, ol, li, sub, sup.
Reply with only this JSON:
${schema}
Title: ${title}
SOURCE:
${(ex.text||"").slice(0,90000)}`;
  const images=[...(ex.pages.length?ex.pages:ex.imgs)].slice(0,8).map(d=>({type:"image/jpeg",data:String(d).split(",")[1]})).filter(x=>x.data);
  const r=window.SGAI?{text:await SGAI.call({prompt,images,json:1,max:16000})}:await mwApi("t/ai",{prompt,images,json:1,max:16000});
  let t=String(r.text||"").trim().replace(/^```(json)?/i,"").replace(/```$/,"");const a=t.indexOf("{"),b=t.lastIndexOf("}");const g=JSON.parse(t.slice(a,b+1));
  if(!g||!Array.isArray(g.parts)||!g.parts.length)throw new Error("bad_ai");
  g.title=g.title||title;g.imgs=ex.imgs;g.pages=[];g.mode="ai";return g;}

function fitSize(g){let s=JSON.stringify(g).length;while(s>480000&&g.pages&&g.pages.length){g.pages.pop();s=JSON.stringify(g).length;}
  while(s>480000&&g.imgs.length){let k=-1,m=0;g.imgs.forEach((x,i)=>{if(x&&x.length>m){m=x.length;k=i;}});if(k<0)break;g.imgs[k]=null;s=JSON.stringify(g).length;}return g;}

/* ---------- the convert flow (used by upload and by "Make interactive" on any uploaded file) ---------- */
async function make(course,file,opts={}){const k=ckey(course);const dlg=modal(`<h3>✨ Make it interactive</h3><p class="psub">${esc(file.name)}</p>
  <label class="prepf">Title<input id="pmt" dir="auto" value="${esc(opts.title||file.name.replace(/\.[a-z0-9]+$/i,""))}"></label>
  <div class="prepchoice"><label><input type="radio" name="pmm" value="ai" checked> <b>With AI</b> <small>Claude reads the file and builds parts, tables, charts, flip cards and self-check questions.</small></label>
  <label><input type="radio" name="pmm" value="quick"> <b>Quick (no AI)</b> <small>Turns headings into parts, keeps tables, pictures, lists and any questions with options.</small></label></div>
  <div id="pmasg">${assignHtml(k,{grades:opts.grades||[],units:opts.units||(typeof prepHere==="function"?prepHere():[])})}</div>
  <p class="psub" id="pmmsg" aria-live="polite"></p><div class="prepbtns"><button class="pbtn" id="pmgo">Make interactive</button><button class="sbtn" data-close>Cancel</button></div>`);
  assignWire(dlg);dlg.classList.add("prepasg");
  return new Promise(done=>{dlg.querySelector("#pmgo").onclick=async()=>{const asg=assignRead(dlg.querySelector("#pmasg"));const msg=t=>{dlg.querySelector("#pmmsg").textContent=t;},title=dlg.querySelector("#pmt").value.trim()||file.name,mode=dlg.querySelector("[name=pmm]:checked").value;
    dlg.querySelector("#pmgo").disabled=true;try{const ex=await extract(file,msg);let g;
      if(mode==="ai"){try{g=await ai(ex,title,msg);}catch(e){const why=/no_key/.test(e.message)?"The AI is not switched on for this site yet (the admin adds the ANTHROPIC_API_KEY secret in Cloudflare).":/rate/.test(e.message)?"The AI limit for today is reached.":"The AI could not read this file.";msg(why+" Making the quick version instead…");g=quick(ex,title);g.note=why;}}
      else g=quick(ex,title);
      if(!g.parts.length)throw new Error("Nothing readable was found in this file.");
      g.id=opts.id||newId();g.src=file.name;g.at=Date.now();g.grades=asg.grades;g.units=asg.units;fitSize(g);msg("Saving…");await apiSave(k,g);dlg.close();toast("Interactive guide ready: "+g.title);done(g);
      if($("prepapp")&&$("prepapp").style.display==="flex")openGuide(k,g.id);else openPrep(k,g.id);}
    catch(e){msg(e.message==="too_large"?"This file is too big to keep. Split it into two files.":"Could not convert: "+e.message);dlg.querySelector("#pmgo").disabled=false;}};
    dlg.addEventListener("close",()=>done(null));});}

function modal(html){const d=document.createElement("dialog");d.className="prepdlg";d.innerHTML=html;document.body.appendChild(d);d.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>d.close());d.addEventListener("close",()=>setTimeout(()=>d.remove(),50));d.showModal();return d;}


/* ---------- assigning a guide to grades and to units / modules / chapters ---------- */
const curric=k=>{try{return typeof prepCurric==="function"?prepCurric(k):[];}catch(_){return [];}};
const gradesAll=()=>{try{return typeof prepGrades==="function"?prepGrades():[];}catch(_){return [];}};
function flatC(L,out=[]){L.forEach(n=>{out.push(n);flatC(n.c||[],out);});return out;}
function unitNames(k,ids){const F=flatC(curric(k));return (ids||[]).map(id=>(F.find(n=>n.id===id)||{}).t).filter(Boolean);}
function assignHtml(k,g){const G=gradesAll(),T=curric(k),gs=g.grades||[],us=new Set(g.units||[]);
  const node=(n,d)=>`<li><label class="pau"><input type="checkbox" value="${esc(n.id)}" ${us.has(n.id)?"checked":""}> <span dir="auto">${esc(n.t)}</span></label>${(n.c||[]).length?`<details${(n.c||[]).some(x=>us.has(x.id)||flatC(x.c||[]).some(y=>us.has(y.id)))?" open":""}><summary>${n.c.length} inside</summary><ul>${n.c.map(x=>node(x,d+1)).join("")}</ul></details>`:""}</li>`;
  return `<fieldset class="pasg"><legend>🎓 Which grades see it? <span class="psub">(none ticked = all grades)</span></legend><div class="pagr">${G.map(x=>`<label class="pchip"><input type="checkbox" name="pag" value="${esc(x)}" ${gs.includes(x)?"checked":""}> ${esc(x)}</label>`).join("")}</div></fieldset>
  ${T.length?`<fieldset class="pasg"><legend>📚 Which units, modules, chapters or sections is it for? <span class="psub">(optional)</span></legend><input class="pafind" placeholder="Search the curriculum…" dir="auto"><ul class="patree">${T.map(n=>node(n,0)).join("")}</ul></fieldset>`:""}`;}
function assignWire(box){const f=box.querySelector(".pafind");if(f)f.oninput=()=>{const q=f.value.trim().toLowerCase();box.querySelectorAll(".patree li").forEach(li=>{const own=li.querySelector(":scope>label").textContent.toLowerCase();const hit=!q||own.includes(q)||li.textContent.toLowerCase().includes(q);li.style.display=hit?"":"none";if(q&&hit)li.querySelectorAll(":scope>details").forEach(d=>d.open=true);});};}
function assignRead(box){return {grades:[...box.querySelectorAll("[name=pag]:checked")].map(x=>x.value),units:[...box.querySelectorAll(".patree input:checked")].map(x=>x.value)};}
async function assignDlg(k,id){const r=P.list.find(x=>x.id===id);if(!r)return;const d=modal(`<h3>🎯 Assign “${esc(r.t)}”</h3><div id="pasbox">${assignHtml(k,r)}</div><p class="psub" id="pasmsg"></p><div class="prepbtns"><button class="pbtn" id="pasok">Save</button><button class="sbtn" data-close>Cancel</button></div>`);d.classList.add("prepasg");
  assignWire(d);d.querySelector("#pasok").onclick=async()=>{const a=assignRead(d);d.querySelector("#pasmsg").textContent="Saving…";try{const g=await apiGet(k,id);if(g){Object.assign(g,a);await apiSave(k,g);}else{await apiIndex(k,P.list.map(x=>x.id===id?{...x,...a}:x));}d.close();listView(k);toast("Assignment saved");}catch(e){d.querySelector("#pasmsg").textContent="Could not save: "+e.message;}};}
/* ---------- viewer ---------- */
const pk=(k,id)=>"prep:"+uid()+":"+k+":"+id;
const getP=(k,id)=>{try{return JSON.parse(localStorage.getItem(pk(k,id))||"{}");}catch(_){return {};}};
const setP=(k,id,v)=>{try{localStorage.setItem(pk(k,id),JSON.stringify(v));}catch(_){}};
function shell(){let a=$("prepapp");if(a)return a;a=document.createElement("div");a.id="prepapp";a.setAttribute("role","dialog");a.setAttribute("aria-label","Prepare for Exam");
  a.innerHTML=`<div class="prepwin"><div class="prephd"><b id="prepttl">🎯 Prepare for Exam · الاستعداد للاختبار</b><span class="prepsp"></span><button class="sbtn" id="prepback" hidden>← All guides</button><button class="sbtn" id="prepx" aria-label="Close">✕ Close</button></div><div class="prepbody" id="prepbody"></div></div>`;
  document.body.appendChild(a);$("prepx").onclick=()=>{a.style.display="none";document.body.classList.remove("prepopen");speechSynthesis?.cancel?.();};$("prepback").onclick=()=>listView(P.course);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&a.style.display==="flex"&&!document.querySelector("dialog[open]"))$("prepx").click();});return a;}
async function openPrep(course,gid){const k=ckey(course);P.course=k;const a=shell();a.style.display="flex";document.body.classList.add("prepopen");
  $("prepbody").innerHTML=`<p class="psub">Loading…</p>`;try{P.list=await apiList(k);}catch(_){P.list=[];}if(gid)return openGuide(k,gid);listView(k);}
function listView(k){$("prepback").hidden=true;const T=isT(),myg=(typeof CRS!=="undefined"&&CRS.user&&CRS.user.g)||"",here=new Set(typeof prepHere==="function"?prepHere():[]);
  const L=P.list.filter(x=>T||!x.hide).filter(x=>T||!(x.grades||[]).length||(x.grades||[]).includes(myg)).map(x=>({...x,_here:(x.units||[]).some(u=>here.has(u))})).sort((a,b)=>(b._here-a._here)),nm=(typeof COURSES!=="undefined"&&COURSES[k]&&COURSES[k].t)||k;
  $("prepttl").textContent="🎯 Prepare for Exam · "+nm;
  $("prepbody").innerHTML=`<div class="preplist">
   <p class="psub">${T?"Upload a study guide or revision sheet (PDF, Word, PowerPoint, web page, text or picture). It becomes an interactive guide for your students: parts, tables, charts, flip cards, pictures and self-check questions. Use 👁/🚫 to show or hide a guide.":"Interactive study guides and revision sheets from your teacher. Work through each part, test yourself, and tick it when you understand it."}</p>
   ${T?`<div class="prepup"><label class="pbtn">📤 Upload a study guide or revision sheet<input type="file" id="prepfile" hidden accept=".pdf,.docx,.pptx,.html,.htm,.txt,.md,.png,.jpg,.jpeg,.webp"></label></div>`:""}
   <div class="prepgrid">${L.length?L.map(x=>{const p=getP(k,x.id),dn=Object.keys(p.done||{}).length,pc=x.n?Math.round(dn/x.n*100):0;return `<div class="prepcard${x.hide?" hid":""}"><button class="prepopen" data-g="${esc(x.id)}"><span class="prepic">📘</span><b dir="auto">${esc(x.t)}</b><small>${x.n} parts${T?"":` · ${pc}% done`}${x.hide?" · 🚫 hidden from students":""}</small>${x._here?`<span class="ptag here">📍 For this lesson / unit</span>`:""}${(x.grades||[]).length||(x.units||[]).length?`<span class="ptags">${(x.grades||[]).map(gr=>`<span class="ptag">🎓 ${esc(gr)}</span>`).join("")}${unitNames(k,x.units).slice(0,3).map(u=>`<span class="ptag" dir="auto">📚 ${esc(u.length>40?u.slice(0,38)+"…":u)}</span>`).join("")}${(x.units||[]).length>3?`<span class="ptag">+${x.units.length-3}</span>`:""}</span>`:(T?`<span class="ptag dim">All grades · whole course</span>`:"")}${T?"":`<span class="prepbar"><i style="width:${pc}%"></i></span>`}</button>
     ${T?`<span class="prepact"><button class="ssb" data-ph="${esc(x.id)}" title="${x.hide?"Show to students":"Hide from students"}">${x.hide?"🚫":"👁"}</button><button class="ssb" data-pa="${esc(x.id)}" title="Assign to grades and units">🎯</button><button class="ssb" data-pr="${esc(x.id)}" title="Rename">✏️</button><button class="ssb del" data-pd="${esc(x.id)}" title="Delete">✕</button></span>`:""}</div>`;}).join(""):`<p class="psub">${T?"No guides yet.":"Your teacher has not added a study guide yet."}</p>`}</div></div>`;
  const b=$("prepbody");b.querySelectorAll("[data-g]").forEach(x=>x.onclick=()=>openGuide(k,x.dataset.g));
  const f=$("prepfile");if(f)f.onchange=()=>{const fl=f.files[0];if(fl)make(k,fl);f.value="";};
  b.querySelectorAll("[data-ph]").forEach(x=>x.onclick=async()=>{const L=P.list.map(y=>y.id===x.dataset.ph?{...y,hide:y.hide?0:1}:y);await apiIndex(k,L);listView(k);});
  b.querySelectorAll("[data-pa]").forEach(x=>x.onclick=()=>assignDlg(k,x.dataset.pa));
  b.querySelectorAll("[data-pr]").forEach(x=>x.onclick=async()=>{const r=P.list.find(y=>y.id===x.dataset.pr);const t=prompt("New title:",r.t);if(!t)return;const g=await apiGet(k,r.id);if(g){g.title=t;await apiSave(k,g);}listView(k);});
  b.querySelectorAll("[data-pd]").forEach(x=>x.onclick=async()=>{const r=P.list.find(y=>y.id===x.dataset.pd);if(!confirm(`Delete “${r.t}”?`))return;await mwApi("t/scope/save",{k:"prepd:"+k+":"+r.id,data:null});await apiIndex(k,P.list.filter(y=>y.id!==r.id));listView(k);});}
function srcOf(g,s){const m=String(s||"").match(/^img:(\d+)$/);return m?g.imgs[+m[1]]:null;}
function chart(b){const S=(b.series||[]).filter(s=>Array.isArray(s.values)),L=b.labels||[];if(!S.length||!L.length)return "";const W=560,H=260,pl=44,pb=40,pt=18,max=Math.max(1,...S.flatMap(s=>s.values.map(Number).filter(isFinite))),C=["#1f6fb2","#2d8f6f","#c0702c","#7a4fb5"];
  const x=i=>pl+(W-pl-10)*(L.length===1?.5:i/(L.length-1)),y=v=>pt+(H-pt-pb)*(1-v/max),bw=(W-pl-10)/L.length/(S.length+.6);
  let g=`<line x1="${pl}" y1="${H-pb}" x2="${W-6}" y2="${H-pb}" stroke="#9aa9b6"/>`;for(let t=0;t<=4;t++){const v=max*t/4;g+=`<line x1="${pl}" x2="${W-6}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e9ef"/><text x="${pl-6}" y="${y(v)+4}" text-anchor="end" font-size="11" fill="#53687a">${+v.toFixed(2)}</text>`;}
  L.forEach((l,i)=>{const cx=b.kind==="line"?x(i):pl+(W-pl-10)*(i+.5)/L.length;g+=`<text x="${cx}" y="${H-pb+16}" text-anchor="middle" font-size="11" fill="#33495a">${esc(String(l).slice(0,14))}</text>`;});
  S.forEach((s,k)=>{if(b.kind==="line"){g+=`<polyline fill="none" stroke="${C[k%4]}" stroke-width="2.5" points="${s.values.map((v,i)=>x(i)+","+y(+v||0)).join(" ")}"/>`+s.values.map((v,i)=>`<circle cx="${x(i)}" cy="${y(+v||0)}" r="4.5" fill="${C[k%4]}" stroke="#fff" stroke-width="2"><title>${esc(s.name||"")} · ${esc(L[i])}: ${v}${esc(b.unit||"")}</title></circle>`).join("");}
    else s.values.forEach((v,i)=>{const cx=pl+(W-pl-10)*i/L.length+bw*(k+.3);g+=`<rect x="${cx}" y="${y(+v||0)}" width="${bw*.9}" height="${Math.max(0,H-pb-y(+v||0))}" rx="3" fill="${C[k%4]}"><title>${esc(s.name||"")} · ${esc(L[i])}: ${v}${esc(b.unit||"")}</title></rect>`;});});
  const leg=S.length>1?`<div class="prepleg">${S.map((s,k)=>`<span><i style="background:${C[k%4]}"></i>${esc(s.name||"")}</span>`).join("")}</div>`:"";
  return `<figure class="prepchart">${b.title?`<figcaption>${esc(b.title)}</figcaption>`:""}<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(b.title||"Chart")}">${g}</svg>${leg}</figure>`;}
const safe=h=>{const t=cleanHtml(String(h||""));t.content.querySelectorAll("*").forEach(e=>{if(!/^(P|B|I|U|BR|UL|OL|LI|SUB|SUP|STRONG|EM|H4|SPAN|TABLE|TR|TD|TH|TBODY|THEAD)$/.test(e.tagName))e.replaceWith(...e.childNodes);});const d=document.createElement("div");d.appendChild(t.content);return d.innerHTML;};
function block(g,b,pi,bi){switch(b.type){
  case"text":return `<div class="pbtext" dir="auto">${safe(b.html)}</div>`;
  case"tip":return `<div class="pbtip" dir="auto">💡 ${safe(b.html)}</div>`;
  case"list":return `<ul class="pblist" dir="auto">${(b.items||[]).map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`;
  case"steps":return `<ol class="pbsteps" dir="auto" data-steps>${(b.items||[]).map((x,i)=>`<li${i?" hidden":""}>${esc(x)}</li>`).join("")}</ol>${(b.items||[]).length>1?`<button class="sbtn" data-next>Show next step ▸</button>`:""}`;
  case"table":return `<div class="pbtbl"><div class="pbtt"><small>Click a heading to sort · 🙈 covers a column so you can test yourself</small></div><table dir="auto"><thead><tr>${(b.head||[]).map((h,j)=>`<th><span data-sort="${j}">${esc(h)} ⇅</span> <button class="cov" data-cov="${j}" title="Cover this column">🙈</button></th>`).join("")}</tr></thead><tbody>${(b.rows||[]).map(r=>`<tr>${r.map((c,j)=>`<td data-c="${j}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  case"terms":return `<div class="pbterms">${(b.items||[]).map(t=>`<button class="pbflip" aria-pressed="false"><span class="f" dir="auto">${esc(t[0])}</span><span class="b" dir="auto">${esc(t[1])}</span></button>`).join("")}</div><small class="psub">Tap a card to see the meaning.</small>`;
  case"img":{const s=srcOf(g,b.src);return s?`<figure class="pbimg"><img src="${s}" alt="${esc(b.cap||"Picture from the study guide")}" loading="lazy" data-zoom>${b.cap?`<figcaption dir="auto">${esc(b.cap)}</figcaption>`:""}</figure>`:"";}
  case"chart":return chart(b);
  case"mcq":{const known=Number.isInteger(b.a)&&b.a>=0;return `<div class="pbq" data-a="${known?b.a:-1}"><p dir="auto"><b>✍️ Check yourself:</b> ${esc(b.q)}</p><div class="pbo">${(b.o||[]).map((o,i)=>`<button class="pbopt" data-i="${i}" dir="auto"><i>${"ABCDEF"[i]}</i> ${esc(o)}</button>`).join("")}</div><p class="pbfb" aria-live="polite" hidden></p>${b.why?`<p class="pbwhy" hidden dir="auto">${esc(b.why)}</p>`:""}</div>`;}
  default:return "";}}
async function openGuide(k,id){$("prepbody").innerHTML=`<p class="psub">Loading…</p>`;let g;try{g=await apiGet(k,id);}catch(e){g=null;}if(!g){$("prepbody").innerHTML=`<p class="psub">This guide could not be opened.</p>`;return;}
  P.cur=g;$("prepback").hidden=false;$("prepttl").textContent="📘 "+g.title;const st=getP(k,id);st.done=st.done||{};st.q=st.q||{};
  const nq=g.parts.reduce((a,p)=>a+(p.blocks||[]).filter(b=>b.type==="mcq"&&Number.isInteger(b.a)&&b.a>=0).length,0);
  const prog=()=>{const d=Object.keys(st.done).length,ok=Object.values(st.q).filter(v=>v===1).length;return `<div class="prepprog"><span>${d} of ${g.parts.length} parts understood</span><span class="prepbar"><i style="width:${Math.round(d/g.parts.length*100)}%"></i></span>${nq?`<span>✍️ ${ok}/${nq} correct</span>`:""}</div>`;};
  $("prepbody").innerHTML=`<div class="prepg"><nav class="prepnav" aria-label="Parts">${g.parts.map((p,i)=>`<a href="#pp${i}" data-pp="${i}" class="${st.done[i]?"ok":""}">${st.done[i]?"✓":i+1}. ${esc(p.h)}</a>`).join("")}</nav>
   <div class="prepmain">${(g.grades||[]).length||(g.units||[]).length?`<p class="ptags">${(g.grades||[]).map(gr=>`<span class="ptag">🎓 ${esc(gr)}</span>`).join("")}${unitNames(k,g.units).map(u=>`<span class="ptag" dir="auto">📚 ${esc(u)}</span>`).join("")}</p>`:""}<div id="prepprog">${prog()}</div>${g.note&&isT()?`<p class="psub prepnote">ℹ️ ${esc(g.note)}</p>`:""}
   ${g.parts.map((p,i)=>`<section class="preppart" id="pp${i}" data-pi="${i}"><header><span class="ppn">${i+1}</span><div><h3 dir="auto">${esc(p.h)}</h3>${p.sum?`<p class="psub" dir="auto">${esc(p.sum)}</p>`:""}</div><button class="sbtn" data-say="${i}" title="Read this part aloud">🔊</button><button class="sbtn" data-ask="${i}" title="Ask the AI to explain this part simply">🤖 Explain</button></header><div class="pbai" id="pbai${i}" hidden dir="auto"></div>
     ${(p.obj||[]).length?`<div class="pbobj"><b>🎯 By the end of this part you can:</b><ul>${p.obj.map(o=>`<li dir="auto">${esc(o)}</li>`).join("")}</ul></div>`:""}
     ${(p.blocks||[]).map((b,bi)=>block(g,b,i,bi)).join("")}
     ${p.page!=null&&g.pages&&g.pages[p.page]?`<details class="pbpage"><summary>📄 See the original page</summary><img src="${g.pages[p.page]}" alt="Original page ${p.page+1}" data-zoom loading="lazy"></details>`:""}
     <label class="ppdone"><input type="checkbox" data-done="${i}" ${st.done[i]?"checked":""}> I understand this part</label></section>`).join("")}
   <div class="prepend"><button class="sbtn" id="prepprint">🖨 Print</button>${isT()?`<button class="sbtn" id="prepredo">🔁 Make interactive again from a new file</button>`:""}</div></div></div>`;
  const B=$("prepbody"),save=()=>{setP(k,id,st);$("prepprog").innerHTML=prog();};
  B.querySelectorAll("[data-done]").forEach(c=>c.onchange=()=>{const i=c.dataset.done;if(c.checked)st.done[i]=1;else delete st.done[i];save();const a=B.querySelector(`[data-pp="${i}"]`);a.classList.toggle("ok",c.checked);a.firstChild.textContent=(c.checked?"✓":(+i+1))+". ";});
  B.querySelectorAll("[data-pp]").forEach(a=>a.onclick=e=>{e.preventDefault();B.querySelector("#pp"+a.dataset.pp).scrollIntoView({behavior:"smooth",block:"start"});});
  B.querySelectorAll(".pbflip").forEach(f=>f.onclick=()=>{const on=f.classList.toggle("on");f.setAttribute("aria-pressed",on);});
  B.querySelectorAll("[data-next]").forEach(b=>b.onclick=()=>{const ol=b.previousElementSibling,h=ol.querySelector("li[hidden]");if(h)h.hidden=false;if(!ol.querySelector("li[hidden]"))b.remove();});
  B.querySelectorAll(".pbtbl").forEach(t=>{const tb=t.querySelector("tbody");t.querySelectorAll("[data-sort]").forEach(h=>{let dir=1;h.onclick=()=>{const j=+h.dataset.sort,rows=[...tb.rows];rows.sort((a,b)=>{const x=a.cells[j]?.textContent||"",y=b.cells[j]?.textContent||"",nx=parseFloat(x),ny=parseFloat(y);return (isFinite(nx)&&isFinite(ny)?nx-ny:x.localeCompare(y))*dir;});dir=-dir;rows.forEach(r=>tb.appendChild(r));};});
    t.querySelectorAll("[data-cov]").forEach(b=>b.onclick=()=>{const j=b.dataset.cov,on=b.classList.toggle("on");t.querySelectorAll(`td[data-c="${j}"]`).forEach(c=>c.classList.toggle("covered",on));});
    t.addEventListener("click",e=>{const c=e.target.closest("td.covered");if(c)c.classList.add("peek");});});
  B.querySelectorAll(".pbq").forEach(q=>{const a=+q.dataset.a,key=q.closest("[data-pi]").dataset.pi+":"+[...q.parentNode.querySelectorAll(".pbq")].indexOf(q);
    q.querySelectorAll(".pbopt").forEach(o=>o.onclick=()=>{const i=+o.dataset.i,fb=q.querySelector(".pbfb"),wy=q.querySelector(".pbwhy");
      if(a<0){fb.hidden=false;fb.textContent="Your teacher did not mark an answer for this question. Check it in the guide.";return;}
      q.querySelectorAll(".pbopt").forEach(x=>x.classList.remove("ok","no"));o.classList.add(i===a?"ok":"no");fb.hidden=false;fb.textContent=i===a?"✓ Correct!":"✗ Not quite. Try again.";
      if(i===a){q.querySelectorAll(".pbopt")[a].classList.add("ok");if(wy)wy.hidden=false;}if(!(key in st.q))st.q[key]=i===a?1:0;else if(i===a&&st.q[key]!==1&&st.q[key]!==2)st.q[key]=2;save();});});
  B.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{if(!window.speechSynthesis)return;speechSynthesis.cancel();const sec=b.closest("section"),txt=sec.innerText.replace(/🔊|✍️|💡|🎯/g,"");const u=new SpeechSynthesisUtterance(txt.slice(0,6000));if(/[\u0600-\u06FF]/.test(txt))u.lang="ar-SA";speechSynthesis.speak(u);});
  B.querySelectorAll("[data-ask]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.ask,sec=b.closest("section"),box=$("pbai"+i);box.hidden=false;box.textContent="🤖 Thinking…";
    try{if(!window.SGAI)throw new Error("AI not available");const t=await SGAI.call({system:"You are a kind tutor for school students. Explain simply in the same language as the text (Arabic or English), in at most 8 short lines, with one everyday example and one quick question to check understanding. Plain text only.",prompt:sec.innerText.slice(0,6000),max:900});box.textContent=t;}
    catch(e){box.innerHTML=e.code==="no_ai"||/no_ai/.test(e.message)?'No AI account yet. <button class="sbtn" type="button">🤖 Connect my AI account</button>':"The AI could not answer: "+esc(e.message);const x=box.querySelector("button");if(x)x.onclick=()=>SGAI.setup();}});
  B.querySelectorAll("[data-zoom]").forEach(im=>im.onclick=()=>{const d=modal(`<img src="${im.src}" alt="" style="max-width:100%;max-height:80vh;display:block;margin:auto"><div class="prepbtns"><button class="sbtn" data-close>Close</button></div>`);d.classList.add("zoom");});
  $("prepprint").onclick=()=>{B.querySelectorAll(".pbflip").forEach(f=>f.classList.add("on"));B.querySelectorAll("li[hidden],.pbwhy").forEach(x=>x.hidden=false);window.print();};
  const r=$("prepredo");if(r)r.onclick=()=>{const f=document.createElement("input");f.type="file";f.accept=".pdf,.docx,.pptx,.html,.htm,.txt,.md,.png,.jpg,.jpeg,.webp";f.onchange=()=>{if(f.files[0])make(k,f.files[0],{id,title:g.title,grades:g.grades,units:g.units});};f.click();};}

/* ---------- the "Prepare for Exam" bar in every course ---------- */
function barTick(){const cv=$("coursesview");if(!cv||cv.style.display!=="block"||typeof CRS==="undefined"||!CRS.cur||!CRS.user)return;const k=CRS.cur;if(typeof COURSES!=="undefined"&&COURSES[k]&&COURSES[k].hub)return;
  const host=$("crsbody");if(!host||host.querySelector("#prepbarx"))return;const d=document.createElement("div");d.id="prepbarx";d.className="prepbarx";
  d.innerHTML=`<button class="prepgo" type="button"><span class="prepic">🎯</span><span><b>Prepare for Exam</b><small>الاستعداد للاختبار · study guides and revision sheets${isT()?" · upload and make interactive":""}</small></span><i>→</i></button>`;
  d.querySelector("button").onclick=()=>openPrep(k);host.prepend(d);}
setInterval(barTick,800);
window.PREP={open:openPrep,make,extract,quick};
})();
