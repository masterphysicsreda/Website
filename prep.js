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
  const L=await apiList(k),i=L.findIndex(x=>x.id===g.id),row={id:g.id,t:g.title,at:Date.now(),by:(CRS.user&&CRS.user.n)||"",n:(g.parts||[]).reduce((a,p)=>a+((p.qs||[]).length||0),0)||(g.parts||[]).length,hide:i>=0?L[i].hide:0,src:g.src||"",grades:g.grades||[],units:g.units||[]};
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

/* ---------- quick conversion (no AI): keep only the questions, the glossary, and their pictures and tables ---------- */
const NOISE=/(teacher|supervisor|principal|head of|coordinator|prepared by|المعلم|المعلمة|معلم المادة|المشرف|المشرفة|مدير|مديرة|وكيل|إعداد|اعداد|school|schools|مدارس|مدرسة|al[- ]?anjal|الأنجال|ministry|وزارة|student'?s? name|name\s*[:：]|الاسم\s*[:：]|اسم الطالب|class\s*[:：]|الفصل\s*[:：]|الشعبة|date\s*[:：]|التاريخ|grade\s*[:：]|الصف\s*[:：]|signature|التوقيع|page \d+|صفحة \d+|copyright|all rights|©|www\.|https?:\/\/|good luck|بالتوفيق|مع تمنياتي)/i;
const QNUM=/^\s*(?:(?:q(?:uestion)?|س|سؤال)\s*)?[\(\[]?(\d{1,3}|[٠-٩]{1,3})\s*[\)\].:\-–]\s*(.+)/i;
const OPT=/^\s*[\(\[]?([a-fA-Fأ-ي]|[A-F])\s*[\)\].:\-–]\s*(.+)/;
const OPTL=/^\s*[\(\[]?([a-fA-F]|[أبجده])\s*[\)\].\-–]\s*/;
function quick(ex,title){const box=document.createElement("div");box.innerHTML=ex.html||"";
  // flatten into lines; tables and pictures stay as objects
  const items=[];const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3){const t=c.textContent.replace(/\s+/g," ").trim();if(t)items.push({t:"x",s:t,b:false});continue}if(c.nodeType!==1)continue;const tag=c.tagName;
      if(tag==="TABLE"){const rows=[...c.querySelectorAll("tr")].map(r=>[...r.children].map(x=>x.textContent.replace(/\s+/g," ").trim()));if(rows.length)items.push({t:"tab",rows});continue}
      if(tag==="IMG"){const s=c.getAttribute("src")||"";if(/^img:\d+$/.test(s))items.push({t:"img",src:s});continue}
      if(/^H[1-4]$/.test(tag)){const t=c.textContent.replace(/\s+/g," ").trim();if(t)items.push({t:"h",s:t});continue}
      if(/^(P|LI|DIV|TD|SPAN)$/.test(tag)&&!c.querySelector("p,li,table,img,h1,h2,h3,h4,div")){const t=c.textContent.replace(/\s+/g," ").trim();if(t)items.push({t:"x",s:t,b:!!c.querySelector("b,strong,u,mark")||/[✓✔]|\(correct\)|\(صح\)/i.test(t),bt:[...c.querySelectorAll("b,strong")].map(x=>x.textContent.trim()).join(" ")});continue}
      walk(c)}};walk(box);
  // drop header/footer lines (names of teachers, supervisors, school, logo) and logo pictures
  const N=items.length,imgs=items.filter(x=>x.t==="img").map(x=>x.src),seen={};ex.imgs.forEach((d,i)=>{const k=(d||"").slice(-200);seen[k]=(seen[k]||0)+1;});
  const isLogo=(it,idx)=>{const n=+it.src.split(":")[1],d=ex.imgs[n]||"";return idx<4||idx>N-4||seen[d.slice(-200)]>1;};
  const L=items.filter((it,idx)=>{if(it.t==="img")return !isLogo(it,idx);if(it.t==="x"||it.t==="h")return !(it.s.length<110&&NOISE.test(it.s));return true;});
  const parts=[],gl=[];let cur=null,q=null,n=0;
  const mod=h=>{cur={id:"m"+parts.length,h:h||title||"Questions",qs:[]};parts.push(cur);};
  const finish=()=>{if(!q)return;if(!cur)mod();
    if(q.o.length>=2){const a=q.o.findIndex(o=>o.right);q.o=q.o.map(o=>o.t);if(q.o.length===2&&q.o.every(o=>/^(true|false|صح|خطأ|صواب)$/i.test(o)))cur.qs.push({id:"q"+(n++),k:"tf",q:q.q,a:a<0?undefined:/true|صح|صواب/i.test(q.o[a]),img:q.img,table:q.table,_u:a<0});else cur.qs.push({id:"q"+(n++),k:"mcq",q:q.q,o:q.o,a,img:q.img,table:q.table});}
    else if(/_{3,}|\.{5,}|…{2,}/.test(q.q))cur.qs.push({id:"q"+(n++),k:"open",q:q.q.replace(/_{3,}|\.{5,}|…{2,}/g," ____ "),model:q.ans||"",img:q.img,table:q.table});
    else if(/\(\s*\)|true or false|صح أم خطأ|صح او خطأ|ضع علامة/i.test(q.q))cur.qs.push({id:"q"+(n++),k:"mcq",q:q.q.replace(/\(\s*\)/g,"").trim(),o:["True","False"],a:-1,fix:1,img:q.img,table:q.table});
    else cur.qs.push({id:"q"+(n++),k:"open",q:q.q,model:q.ans||"",img:q.img,table:q.table});
    q=null;};
  L.forEach(it=>{
    if(it.t==="h"){finish();if(!/^page \d+$/i.test(it.s))mod(it.s);return}
    if(it.t==="img"){if(q&&!q.img&&q.o.length===0)q.img=it.src;else if(q&&!q.img)q.img=it.src;return}
    if(it.t==="tab"){const R=it.rows.filter(r=>r.some(Boolean));
      if(R.length>=2&&R[0].length===2&&/term|word|المصطلح|الكلمة|concept/i.test(R[0][0])){R.slice(1).forEach(r=>r[0]&&r[1]&&gl.push([r[0],r[1]]));return}
      if(q&&!q.table)q.table={head:R[0],rows:R.slice(1)};return}
    const t=it.s;const mq=t.match(QNUM),mo=t.match(OPT);
    if(q&&mo&&(OPTL.test(t))&&t.length<260){// options; several may share one line: "a) x  b) y  c) z"
      const parts2=t.split(/\s(?=[\(\[]?[a-fA-Fأبجده]\s*[\)\]]\s)/);parts2.forEach(p=>{const m=p.match(OPT);if(m){const txt=m[2].replace(/[✓✔]|\(correct\)|\(صح\)/gi,"").trim();q.o.push({t:txt,right:it.b&&(!it.bt||it.bt.includes(txt.slice(0,12)))||/[✓✔]|\(correct\)/i.test(p)});}});return}
    if(mq&&t.length>6){finish();q={q:mq[2].trim(),o:[]};return}
    if(q&&/^(answer|ans|الإجابة|الجواب)\s*[:：]/i.test(t)){q.ans=t.replace(/^[^:：]+[:：]\s*/,"");const L2=q.o.findIndex(o=>o.t&&q.ans.includes(o.t.slice(0,15)));if(L2>=0)q.o[L2].right=true;else{const lt=q.ans.match(/^\(?([a-fA-Fأبجده])\)?/);if(lt){const k="abcdefأبجده".indexOf(lt[1].toLowerCase())%6;if(q.o[k])q.o[k].right=true;}}return}
    const tm=t.match(/^\s*([^:：–—]{2,50}?)\s*[:：–—]\s+(.{8,})$/);if(tm&&!q&&t.length<240&&it.b){gl.push([tm[1].trim(),tm[2].trim()]);return}
    if(q&&q.o.length===0&&t.length<300)q.q+=" "+t;});
  finish();
  return {mode:"practice",title,parts:parts.filter(p=>p.qs.length),glossary:gl,imgs:ex.imgs,subtitle:"Practice questions"};}

/* ---------- AI conversion ---------- */
async function ai(ex,title,msg){msg("Claude is reading the questions… (about a minute)");
  const schema=`{"title":"","glossary":[["term","meaning"]],"parts":[{"h":"module / topic name","qs":[
 {"k":"mcq","q":"question","o":["","","",""],"a":0,"hint":"","exp":"why"},
 {"k":"tf","q":"statement","a":true,"cor":"correction if false","exp":""},
 {"k":"match","q":"Match …","pairs":[["left item",0]],"opts":["right item 0","right item 1"]},
 {"k":"num","q":"calculation","fields":[{"l":"Molarity","v":0.5,"unit":"M","tol":0.02}],"exp":"worked solution"},
 {"k":"fill","q":"text with ____ for each blank","blanks":[["answer","other accepted spelling"]]},
 {"k":"open","q":"question","model":"model answer","keys":["key word|synonym","second key idea"]}
 ],"img":"img:0","table":{"head":[""],"rows":[[""]]}}]}`;
  const prompt=`You turn a teacher's revision sheet / study guide / worksheet into an interactive PRACTICE for school students.
Take ONLY the academic content:
- every QUESTION in the file (multiple choice, true/false, matching, calculations, fill in the blank, short answer), with its picture or table if it has one;
- the glossary: key terms with their meanings that appear in the file.
Leave out completely: headers and footers, school name, logos, names of teachers, supervisors or principals, student name/class/date lines, marks boxes, instructions about the exam paper, page numbers.
Rules:
- Keep each question's wording and language (Arabic stays Arabic). Do not invent new questions.
- Use the answer if the file gives it; otherwise solve the question carefully and put the reasoning in "exp".
- "a" in mcq is the index of the correct option. tf "a" is true or false.
- Numbers for "num": the exact numeric answer; "tol" relative tolerance (0.02 = 2%).
- Pictures: the file has ${ex.imgs.length} pictures (img:0 … img:${Math.max(0,ex.imgs.length-1)}). Attach a picture to a question with "img" only when the question needs it (a diagram, graph, figure). Never use logos or decorations.
- Tables that belong to a question go in "table".
- Group the questions into modules by topic or by the sections of the file.
Reply with only this JSON:
${schema}
Title of the file: ${title}
SOURCE:
${(ex.text||"").slice(0,90000)}`;
  const images=[...(ex.pages.length?ex.pages:ex.imgs)].slice(0,8).map(d=>({type:"image/jpeg",data:String(d).split(",")[1]})).filter(x=>x.data);
  const r=window.SGAI?{text:await SGAI.call({prompt,images,json:1,max:16000})}:await mwApi("t/ai",{prompt,images,json:1,max:16000});
  let t=String(r.text||"").trim().replace(/^```(json)?/i,"").replace(/```$/,"");const a=t.indexOf("{"),b=t.lastIndexOf("}");const g=JSON.parse(t.slice(a,b+1));
  if(!g||!Array.isArray(g.parts)||!g.parts.some(p=>(p.qs||[]).length))throw new Error("bad_ai");
  let n=0;g.parts.forEach((p,i)=>{p.id="m"+i;p.qs=(p.qs||[]).filter(q=>q&&q.q&&q.k).map(q=>(q.id="q"+(n++),q));});
  g.title=g.title||title;g.imgs=ex.imgs;g.mode="practice";g.subtitle="Practice questions";return g;}

function fitSize(g){let s=JSON.stringify(g).length;while(s>480000&&g.pages&&g.pages.length){g.pages.pop();s=JSON.stringify(g).length;}
  while(s>480000&&g.imgs.length){let k=-1,m=0;g.imgs.forEach((x,i)=>{if(x&&x.length>m){m=x.length;k=i;}});if(k<0)break;g.imgs[k]=null;s=JSON.stringify(g).length;}return g;}

/* ---------- the convert flow (used by upload and by "Make interactive" on any uploaded file) ---------- */
async function make(course,file,opts={}){const k=ckey(course);const dlg=modal(`<h3>✨ Make it interactive</h3><p class="psub">${esc(file.name)}</p>
  <label class="prepf">Title<input id="pmt" dir="auto" value="${esc(opts.title||file.name.replace(/\.[a-z0-9]+$/i,""))}"></label>
  <div class="prepchoice"><label><input type="radio" name="pmm" value="ai" checked> <b>With AI</b> <small>Claude reads the file, keeps every question (and its picture or table) and the glossary, leaves out headers, names and logos, and adds the answers.</small></label>
  <label><input type="radio" name="pmm" value="quick"> <b>Quick (no AI)</b> <small>Finds numbered questions and their options in the file; you can then mark the answers and add questions in “Add or edit questions”.</small></label></div>
  <div id="pmasg">${assignHtml(k,{grades:opts.grades||[],units:opts.units||(typeof prepHere==="function"?prepHere():[])})}</div>
  <p class="psub" id="pmmsg" aria-live="polite"></p><div class="prepbtns"><button class="pbtn" id="pmgo">Make interactive</button><button class="sbtn" data-close>Cancel</button></div>`);
  assignWire(dlg);dlg.classList.add("prepasg");
  return new Promise(done=>{dlg.querySelector("#pmgo").onclick=async()=>{const asg=assignRead(dlg.querySelector("#pmasg"));const msg=t=>{dlg.querySelector("#pmmsg").textContent=t;},title=dlg.querySelector("#pmt").value.trim()||file.name,mode=dlg.querySelector("[name=pmm]:checked").value;
    dlg.querySelector("#pmgo").disabled=true;try{const ex=await extract(file,msg);let g;
      if(mode==="ai"){try{g=await ai(ex,title,msg);}catch(e){const why=/no_key/.test(e.message)?"The AI is not switched on for this site yet (the admin adds the ANTHROPIC_API_KEY secret in Cloudflare).":/rate/.test(e.message)?"The AI limit for today is reached.":"The AI could not read this file.";msg(why+" Making the quick version instead…");g=quick(ex,title);g.note=why;}}
      else g=quick(ex,title);
      if(!g.parts.length||!g.parts.some(p=>(p.qs||p.blocks||[]).length))throw new Error("No questions were found in this file. Try “With AI”, or add the questions yourself with “Add or edit questions”.");
      g.id=opts.id||newId();g.src=file.name;g.at=Date.now();g.grades=asg.grades;g.units=asg.units;if(g.mode==="practice"){const used=new Set();g.parts.forEach(pp=>pp.qs.forEach(q=>{const m=String(q.img||"").match(/^img:(\d+)$/);if(m)used.add(+m[1]);}));const mp={},im=[];(g.imgs||[]).forEach((d,i)=>{if(used.has(i)){mp[i]=im.length;im.push(d);}});g.parts.forEach(pp=>pp.qs.forEach(q=>{const m=String(q.img||"").match(/^img:(\d+)$/);if(m)q.img="img:"+mp[+m[1]];}));g.imgs=im;}fitSize(g);msg("Saving…");await apiSave(k,g);dlg.close();toast("Interactive guide ready: "+g.title);done(g);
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
   <p class="psub">${T?"Upload a study guide or revision sheet (PDF, Word, PowerPoint, web page, text or picture). Only its questions are kept (with their pictures, graphs and tables) plus the glossary; headers, footers, names and logos are removed. It becomes an interactive practice: modules, hints, a second chance, a customized exam, flashcards and a report. You can add or edit questions of any type. Use 👁/🚫 to show or hide a guide.":"Practice questions from your teacher's study guides and revision sheets. Choose a guide, answer the questions module by module, and check your report."}</p>
   ${T?`<div class="prepup"><label class="pbtn">📤 Upload a study guide or revision sheet<input type="file" id="prepfile" hidden accept=".pdf,.docx,.pptx,.html,.htm,.txt,.md,.png,.jpg,.jpeg,.webp"></label> <button class="sbtn" id="prepnew">✏️ Write questions myself</button></div>`:""}
   <div class="prepgrid">${L.length?L.map(x=>{const pq=(()=>{try{return JSON.parse(localStorage.getItem("prepq:"+uid()+":"+k+":"+x.id)||"{}")}catch(_){return {}}})(),dn=Object.values(pq.s||{}).filter(v=>v==="correct").length,pc=x.n?Math.min(100,Math.round(dn/x.n*100)):0;return `<div class="prepcard${x.hide?" hid":""}"><button class="prepopen" data-g="${esc(x.id)}"><span class="prepic">📘</span><b dir="auto">${esc(x.t)}</b><small>${x.n} questions${T?"":` · ${pc}% done`}${x.hide?" · 🚫 hidden from students":""}</small>${x._here?`<span class="ptag here">📍 For this lesson / unit</span>`:""}${(x.grades||[]).length||(x.units||[]).length?`<span class="ptags">${(x.grades||[]).map(gr=>`<span class="ptag">🎓 ${esc(gr)}</span>`).join("")}${unitNames(k,x.units).slice(0,3).map(u=>`<span class="ptag" dir="auto">📚 ${esc(u.length>40?u.slice(0,38)+"…":u)}</span>`).join("")}${(x.units||[]).length>3?`<span class="ptag">+${x.units.length-3}</span>`:""}</span>`:(T?`<span class="ptag dim">All grades · whole course</span>`:"")}${T?"":`<span class="prepbar"><i style="width:${pc}%"></i></span>`}</button>
     ${T?`<span class="prepact"><button class="ssb" data-ph="${esc(x.id)}" title="${x.hide?"Show to students":"Hide from students"}">${x.hide?"🚫":"👁"}</button><button class="ssb" data-pa="${esc(x.id)}" title="Assign to grades and units">🎯</button><button class="ssb" data-pr="${esc(x.id)}" title="Rename">✏️</button><button class="ssb del" data-pd="${esc(x.id)}" title="Delete">✕</button></span>`:""}</div>`;}).join(""):`<p class="psub">${T?"No guides yet.":"Your teacher has not added a study guide yet."}</p>`}</div></div>`;
  const b=$("prepbody");b.querySelectorAll("[data-g]").forEach(x=>x.onclick=()=>openGuide(k,x.dataset.g));
  const nb=$("prepnew");if(nb)nb.onclick=async()=>{const t=prompt("Title of the new practice:","Revision questions");if(!t)return;const g={mode:"practice",id:newId(),title:t,parts:[{id:"m0",h:"Module 1",qs:[]}],glossary:[],imgs:[],grades:[],units:typeof prepHere==="function"?prepHere():[],at:Date.now()};await apiSave(k,g);openGuide(k,g.id);};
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
  P.cur=g;$("prepback").hidden=false;$("prepttl").textContent="📘 "+(g.title||"Practice");
  const u=(typeof CRS!=="undefined"&&CRS.user)||{};
  $("prepbody").innerHTML=`<iframe class="prepfr" src="/prep/practice.html?v=1" title="Practice questions" allow="fullscreen"></iframe>`;
  const fr=$("prepbody").querySelector("iframe");
  const onMsg=async e=>{if(e.origin!==location.origin||e.source!==fr.contentWindow||!e.data||!e.data.prep)return;const m=e.data;
    if(m.ready)fr.contentWindow.postMessage({prepg:1,g,k,id,teacher:isT(),user:{id:uid(),n:u.n||"",g:u.g||""}},location.origin);
    if(m.save&&isT()){try{const ng={...m.save,id,grades:g.grades||m.save.grades||[],units:g.units||m.save.units||[],src:g.src,at:Date.now()};delete ng.legacy;fitSize(ng);await apiSave(k,ng);g=ng;$("prepttl").textContent="📘 "+(g.title||"Practice");fr.contentWindow.postMessage({prepsaved:1,ok:1},location.origin);}
      catch(err){fr.contentWindow.postMessage({prepsaved:1,ok:0,err:err.message==="too_large"?"too big (use smaller pictures)":err.message},location.origin);}}};
  window.addEventListener("message",onMsg);const mo=new MutationObserver(()=>{if(!document.body.contains(fr)){window.removeEventListener("message",onMsg);mo.disconnect();}});mo.observe($("prepbody"),{childList:true});}
/* ---------- the "Prepare for Exam" bar in every course ---------- */
function barTick(){const cv=$("coursesview");if(!cv||cv.style.display!=="block"||typeof CRS==="undefined"||!CRS.cur||!CRS.user)return;const k=CRS.cur;if(typeof COURSES!=="undefined"&&COURSES[k]&&COURSES[k].hub)return;
  const host=$("crsbody");if(!host||host.querySelector("#prepbarx"))return;const d=document.createElement("div");d.id="prepbarx";d.className="prepbarx";
  d.innerHTML=`<button class="prepgo" type="button"><span class="prepic">🎯</span><span><b>Prepare for Exam</b><small>الاستعداد للاختبار · study guides and revision sheets${isT()?" · upload and make interactive":""}</small></span><i>→</i></button>`;
  d.querySelector("button").onclick=()=>openPrep(k);host.prepend(d);}
setInterval(barTick,800);
window.PREP={open:openPrep,make,extract,quick};
})();
