/* ===== Weekly plan (الخطة الأسبوعية) =====
   One plan per course, class and week, saved as a content row: kind "plan", target = class, section = the week's Sunday.
   Columns: day and date (automatic) · chapter and lessons · activities · homework, quiz or test.
   A student's tick comes from submitted work (lesson parts and assessments); other items are ticked by the student. */
(()=>{
const DAYS=[["Sunday","الأحد"],["Monday","الاثنين"],["Tuesday","الثلاثاء"],["Wednesday","الأربعاء"],["Thursday","الخميس"]];
const COLS=[["l","Chapter & lessons","الفصل والدروس"],["a","Activity · simulation · practical","النشاط والمحاكاة والعملي"],["h","Homework · quiz · test","الواجب والاختبار"]];
const PARTS=[["launch","Launch the Lesson"],["lab","Lab"],["sims","Simulations"],["practice","Practice"],["flash","Vocabulary Flashcards"],["check","Lesson Check"]];
const WP={week:null,g:null,c:null,ed:null,dirty:false,done:{},tests:[]};
const T=()=>!!CAL.user?.t;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const day=(w,n)=>{const [y,m,d]=w.split("-").map(Number);return new Date(y,m-1,d+n);};
/* the school week is Sunday to Thursday; on Friday and Saturday show the coming week */
const weekOf=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()),k=x.getDay();x.setDate(x.getDate()+(k>4?7-k:-k));return iso(x);};
const fmt=d=>d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const uid=()=>Math.random().toString(36).slice(2,10);
const blank=()=>({days:DAYS.map(()=>({ch:"",l:[],a:[],h:[]}))});
const norm=d=>({days:DAYS.map((_,i)=>{const x=d?.days?.[i]||{};return {ch:x.ch||"",l:x.l||[],a:x.a||[],h:x.h||[]};})});
const okUrl=u=>/^https?:\/\//i.test(String(u||""));
const row=(c,g,w)=>CONTENT.find(x=>x.kind==="plan"&&x.course===c&&x.target===g&&x.section===w);

/* ---------- what can be planned ---------- */
const courses=()=>["bio","sci8",...admCourses().map(c=>c.data?.key),"saat"].filter((k,i,a)=>k&&COURSES[k]&&a.indexOf(k)===i&&canEditCourse(k));
const grades=()=>admGrades().filter(admGradeAllowed);
/* [{t: chapter, l: [{k,id,t}]}] */
function outline(c){
  if(c==="saat")return Object.keys(COURSES).filter(k=>COURSES[k].saat).map(k=>({t:`${COURSES[k].t}`,l:prepCurric(k).filter(s=>SAATLX[`${k}|${s.id}`]).map(s=>({k:"saat",id:SAATLX[`${k}|${s.id}`],t:s.t}))}));
  const out=[];(function walk(L){L.forEach(n=>{const kids=n.c||[];if(kids.length&&kids.every(x=>!x.c?.length))out.push({t:n.t,l:kids.map(x=>({k:"lesson",id:x.id,t:x.t}))});else if(kids.length)walk(kids);});})(prepCurric(c));return out;}
const live=c=>outline(c).flatMap(m=>m.l).filter(l=>LXLESSONS[l.id]);

/* ---------- sessions (sessions.js) and uploaded HTML pages ---------- */
const sess=id=>CONTENT.find(x=>x.id==id&&x.kind==="plan"&&x.section==="session");
/* what a student ticks in a session: every item, or the step itself when it has none */
const units=D=>(D?.parts||[]).flatMap(p=>p.items?.length?p.items:[{u:p.u,k:"text",t:p.n}]);
const planItems=D=>[...(D?.days||[]).flatMap(d=>[...(d.l||[]),...(d.a||[]),...(d.h||[])]),...(D?.parts||[]).flatMap(p=>p.items||[])];
/* uploaded pages run in a locked frame: no access to the website, the login or saved work */
const HTMLKIT=`<script>(()=>{const M=()=>{const m={};return{getItem:k=>k in m?m[k]:null,setItem(k,v){m[k]=String(v)},removeItem(k){delete m[k]},clear(){for(const k in m)delete m[k]},key:i=>Object.keys(m)[i]??null,get length(){return Object.keys(m).length}}};for(const n of["localStorage","sessionStorage"])try{window[n].length}catch(_){Object.defineProperty(window,n,{value:M()})}
const s=()=>parent.postMessage({wph:document.documentElement.scrollHeight},"*");addEventListener("load",()=>{s();setTimeout(s,1500)});
addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented)return;const h=a.getAttribute("href");if(h[0]==="#"){e.preventDefault();const x=h.length>1&&document.getElementById(decodeURIComponent(h.slice(1)));x?x.scrollIntoView({behavior:"smooth"}):scrollTo(0,0)}else if(/^https?:/i.test(h))a.target="_blank"})})()</script>`;
async function fillFrame(f,it){f.setAttribute("sandbox","allow-scripts allow-forms allow-popups allow-modals");
  try{const r=await fetch(it.url);if(!r.ok)throw 0;const h=await r.text(),m=h.match(/<head[^>]*>/i)||h.match(/<!doctype[^>]*>/i),i=m?m.index+m[0].length:0;f.srcdoc=h.slice(0,i)+HTMLKIT+h.slice(i);}
  catch(_){f.srcdoc='<p style="font:16px sans-serif;padding:20px">This page could not be loaded. Check the internet and try again.</p>';}}
addEventListener("message",e=>{const h=+e.data?.wph;if(!h)return;for(const f of document.querySelectorAll("iframe[data-grow]"))if(f.contentWindow===e.source){f.style.height=Math.min(1600,Math.max(320,h+4))+"px";break;}});
function openHtml(it){let d=$("wphtml");if(!d){d=document.createElement("dialog");d.id="wphtml";d.className="sfdlg";document.body.appendChild(d);d.addEventListener("close",()=>{d.innerHTML="";});}
  d.innerHTML=`<div class="sfh"><b dir="auto">${esc(it.t)}</b><button type="button" aria-label="Close">✕</button></div><iframe class="sfv" title="${esc(it.t)}"></iframe>`;d.querySelector("button").onclick=()=>d.close();d.showModal();fillFrame(d.querySelector("iframe"),it);}
/* old Arabic pages are often saved as Windows-1256: store every page as UTF-8 */
async function readHtml(f){const b=await f.arrayBuffer();try{return new TextDecoder("utf-8",{fatal:true}).decode(b);}catch(_){return new TextDecoder("windows-1256").decode(b);}}
const missing=h=>[...new DOMParser().parseFromString(h,"text/html").querySelectorAll("img[src],script[src],link[rel=stylesheet][href],audio[src],video[src],source[src]")].map(e=>e.getAttribute("src")||e.getAttribute("href")).filter(u=>u&&!/^(https?:|\/\/|data:|blob:|#)/i.test(u));
async function uploadHtml(course,f,onp){const h=await readHtml(f),n=f.name.replace(/\.html?$/i,"")+".html";
  const u=await admFn({action:"upload_url",course,name:n});await admPut(u.upload,new File([h.replace(/(<meta[^>]+charset=["']?)[\w-]+/i,"$1utf-8")],n,{type:"text/html"}),onp);return {url:u.public,path:u.path};}
/* after a save: remove uploaded pages that no plan or session uses any more */
async function tidy(course,before){const used=new Set(CONTENT.filter(x=>x.kind==="plan").flatMap(x=>planItems(x.data)).map(i=>i.path).filter(Boolean));
  for(const p of new Set(planItems(before).map(i=>i.path).filter(p=>p&&!used.has(p))))try{await admFn({action:"delete_file",course,path:p});}catch(_){}}

/* ---------- ticks ---------- */
function auto(it){ /* true / false when the website knows, null when the student ticks it */
  if(it.k==="part"||(it.k==="lesson"&&LXLESSONS[it.id])){const L=LXLESSONS[it.id];if(!L)return null;return !!subFind(L.key,it.k==="part"?it.p:"check");}
  if(it.k==="test"){const t=WP.tests.find(x=>x.id==it.id);return !!t?.submitted;}
  if(it.k==="session"){const s=sess(it.id);if(!s)return null;const U=units(s.data);return U.length?U.every(isDone):null;}
  return null;}
const isDone=it=>{const a=auto(it);return a===null?!!WP.done[it.u]:a;};
async function saveDone(){try{localStorage.setItem("wp_done_"+CAL.uid,JSON.stringify(WP.done));}catch(_){}
  if(!(window.HOSTED&&HS.token))return;
  try{const r=await hrpc("portal_save_lesson",{p_token:HS.token,p_lesson:"weekplan",p_state:{done:WP.done},p_summary:null});if(r?.error)throw 0;}catch(_){lxToast("Could not save the tick. Check the internet.",true);}}
async function loadStudent(){
  try{WP.done=JSON.parse(localStorage.getItem("wp_done_"+CAL.uid)||"{}")||{};}catch(_){WP.done={};}
  const J=[subMine(true),tApi("tests").then(r=>{WP.tests=Array.isArray(r)?r:[];}).catch(()=>{})];
  if(window.HOSTED&&HS.token)J.push(hrpc("portal_lessons",{p_token:HS.token}).then(r=>{const d=r?.weekplan?.done;if(d)WP.done=d;}).catch(()=>{}));
  await Promise.all(J);}

/* ---------- opening an item ---------- */
function open(it,c){
  if(it.k==="link"){if(okUrl(it.url))window.open(it.url,"_blank","noopener");return;}
  if(it.k==="saat"){window.open(`/saat/lesson.html?d=${encodeURIComponent(it.id)}&m=${it.p||"slides"}&t=${T()?1:0}&u=${encodeURIComponent(String(CAL.uid||"guest"))}`,"_blank","noopener");return;}
  if(it.k==="item"){cxOpen(it.id);return;}
  if(it.k==="html"){openHtml(it);return;}
  if(it.k==="session"){if(sess(it.id))openSessions(it.id);else lxToast("This session is not available.",true);return;}
  if(it.k==="part"){hideAllViews();openLesson(it.id,it.p);return;}
  if(it.k==="test"){openTests().then(()=>{const h=[...document.querySelectorAll("#tlist .tcard h3")].find(x=>x.textContent===it.t);if(h){const k=h.closest(".tcard");k.scrollIntoView({block:"center"});k.classList.add("wpfocus");}});return;}
  if(it.k==="lesson"){hideAllViews();if(LXLESSONS[it.id])openLesson(it.id);else{openCourses(c);if(BIOX.byId[it.id])openBio(it.id);}}}

/* ---------- drawing ---------- */
const ICON={lesson:"📘",saat:"🎓",part:"🧪",item:"📎",link:"🔗",test:"📝",text:"✏️",html:"🧩",session:"🧑‍🏫"};
function chip(it,c,ed){
  const link=it.k!=="text",name=link?`<a href="#" data-open="${esc(it.u)}">${esc(it.t)}</a>`:`<span>${esc(it.t)}</span>`;
  let tick="";
  if(!T()){const a=auto(it),d=isDone(it);
    tick=a===null?`<button type="button" class="wptick${d?" on":""}" data-tick="${esc(it.u)}" aria-pressed="${d}" title="${d?"Done · click to undo":"Mark as done"}" aria-label="${d?"Done":"Mark as done"}: ${esc(it.t)}">✓</button>`
      :`<span class="wptick${d?" on":" wait"}" role="img" aria-label="${d?"Submitted":"Not submitted yet"}" title="${d?"Submitted":"Ticks by itself after you submit"}">✓</span>`;}
  return `<div class="wpit${!T()&&isDone(it)?" done":""}"><span class="wpic" aria-hidden="true">${ICON[it.k]||"•"}</span><span class="wpn" dir="auto">${name}</span>${tick}${ed?`<button type="button" class="wpx" data-del="${esc(it.u)}" aria-label="Remove ${esc(it.t)}">✕</button>`:""}</div>`;}
function table(D,c,ed){const today=iso(new Date()),on=window.ONLINE?.show();
  return `<div class="wptab${on?" on5":""}" role="table"><div class="wprow wphead" role="row"><div role="columnheader">Day <span class="ar">اليوم</span></div>${COLS.map(x=>`<div role="columnheader">${x[1]} <span class="ar">${x[2]}</span></div>`).join("")}${on?`<div role="columnheader">Online class <span class="ar">رابط الحصة عن بُعد</span></div>`:""}</div>
  ${D.days.map((d,i)=>{const dt=day(WP.week,i),all=[...d.l,...d.a,...d.h],full=!T()&&all.length&&all.every(isDone);
    return `<div class="wprow${iso(dt)===today?" today":""}${full?" full":""}" role="row"><div class="wpday" role="rowheader"><b>${DAYS[i][0]}</b><span class="ar">${DAYS[i][1]}</span><small>${fmt(dt)}</small>${iso(dt)===today?'<em>Today · اليوم</em>':""}${full?'<em class="ok">✓ All done</em>':""}</div>
    ${COLS.map(([k,en,ar])=>`<div role="cell"><span class="wplab">${en} · ${ar}</span>${k==="l"?(ed?`<input class="wpch" data-ch="${i}" dir="auto" maxlength="120" value="${esc(d.ch)}" placeholder="Chapter name · اسم الفصل" aria-label="Chapter name, ${DAYS[i][0]}">`:d.ch?`<p class="wpcht" dir="auto">${esc(d.ch)}</p>`:""):""}${d[k].map(it=>chip(it,c,ed)).join("")}${ed?`<button type="button" class="wpadd" data-add="${i}|${k}">＋ Add</button>`:!d[k].length&&!(k==="l"&&d.ch)?'<span class="wpno">–</span>':""}</div>`).join("")}${on?`<div role="cell"><span class="wplab">Online class · رابط الحصة عن بُعد</span>${ONLINE.cell(iso(dt),c,WP.g,ed)}</div>`:""}</div>`;}).join("")}</div>`;}

function view(){let v=$("planview");if(v)return v;v=document.createElement("section");v.id="planview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;}
const leave=()=>!WP.dirty||confirm("You have changes that are not saved. Leave without saving?");
const weekBar=()=>`<div class="wpweek"><button class="lxbtn" data-w="-7" aria-label="Previous week">←</button><b>${fmt(day(WP.week,0))} – ${fmt(day(WP.week,4))}</b><button class="lxbtn" data-w="7" aria-label="Next week">→</button><button class="lxbtn" data-w="0">This week · هذا الأسبوع</button></div>`;
const head=sub=>`<div class="card tbar fade"><div><h2>Weekly Plan <span style="font-family:Tajawal;font-size:.7em;color:var(--muted)">· الخطة الأسبوعية</span></h2><div class="cls" dir="auto">${sub}</div></div><div class="arow"><button class="out" id="wpback" style="margin-top:0">← Dashboard</button></div></div>`;
function wire(v){
  $("wpback").onclick=()=>{if(leave()){WP.dirty=false;goHome();}};
  v.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{if(!leave())return;WP.dirty=false;WP.week=b.dataset.w==="0"?weekOf(new Date()):iso(day(WP.week,+b.dataset.w));WP.ed=null;draw();});}
const find=(D,u)=>{for(const d of D.days)for(const k of ["l","a","h"]){const x=d[k].find(i=>i.u===u);if(x)return x;}return null;};

function drawStudent(v){
  const g=CAL.user.g,L=CONTENT.filter(x=>x.kind==="plan"&&!x.hidden&&x.target===g&&x.section===WP.week&&COURSES[x.course]&&crsVisible(x.course)).map(x=>({c:x.course,D:norm(x.data)}));
  const all=L.flatMap(p=>p.D.days.flatMap(d=>[...d.l,...d.a,...d.h])),n=all.filter(isDone).length,pc=all.length?Math.round(100*n/all.length):0;
  v.innerHTML=head(esc(g||""))+weekBar()+(all.length?`<div class="wpprog"><div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}" aria-label="Done this week"><i style="width:${pc}%"></i></div><b>${n} of ${all.length} done</b></div>`:"")
    +(L.length?L.map((p,i)=>`<div class="panel" data-plan="${i}"><h3>${esc(COURSES[p.c].t)} <span class="ar">${esc(COURSES[p.c].ta||"")}</span></h3>${table(p.D,p.c,false)}</div>`).join(""):'<div class="panel"><p class="psub">Your teacher has not added a plan for this week yet. · لم يضف معلمك خطة لهذا الأسبوع بعد.</p></div>');
  wire(v);window.ONLINE?.wire(v);
  L.forEach((p,i)=>{const B=v.querySelector(`[data-plan="${i}"]`);
    B.querySelectorAll("[data-open]").forEach(a=>a.onclick=e=>{e.preventDefault();open(find(p.D,a.dataset.open),p.c);});
    B.querySelectorAll("[data-tick]").forEach(b=>b.onclick=()=>{const u=b.dataset.tick;if(WP.done[u])delete WP.done[u];else WP.done[u]=Date.now();draw();view().querySelector(`[data-tick="${CSS.escape(u)}"]`)?.focus();saveDone();});});}

function drawTeacher(v){
  const C=courses(),G=grades();
  if(!C.length||!G.length){v.innerHTML=head("")+'<div class="panel"><p class="psub">You need a course and a class to make a weekly plan. Ask the admin to assign them.</p></div>';$("wpback").onclick=goHome;return;}
  if(!C.includes(WP.c))WP.c=C[0];if(!G.includes(WP.g))WP.g=G[0];
  const R=row(WP.c,WP.g,WP.week);if(!WP.ed)WP.ed=R?norm(JSON.parse(JSON.stringify(R.data))):blank();
  const dd=(id,cap,L,s)=>`<label class="wpdd"><span>${cap}</span><select id="${id}">${L.map(([k,t])=>`<option value="${esc(k)}" ${k===s?"selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
  v.innerHTML=head("Choose the course, class and week, then add the work. Dates fill in by themselves.")+`<div class="wptop">${dd("wpc","Course · المقرر",C.map(k=>[k,COURSES[k].t]),WP.c)}${dd("wpg","Class · الصف",G.map(g=>[g,g]),WP.g)}</div>`+weekBar()
    +`<div class="panel">${table(WP.ed,WP.c,true)}<div class="wpsave"><button class="sbtn on" id="wpsave">💾 Save plan</button><label class="wpvis"><input type="checkbox" id="wpshow" ${R?.hidden?"":"checked"}> Show to students · إظهار للطلاب</label><span class="admmsg" id="wpmsg" role="status">${WP.dirty?"Not saved yet":R?(R.hidden?"Saved · hidden from students":"Saved · students can see it"):"No plan saved for this week"}</span></div></div>`;
  wire(v);window.ONLINE?.wire(v,WP.c,WP.g,again);const mark=()=>{WP.dirty=true;$("wpmsg").textContent="Not saved yet";};
  const sw=(id,k)=>$(id).onchange=e=>{if(!leave()){e.target.value=WP[k];return;}WP.dirty=false;WP[k]=e.target.value;WP.ed=null;draw();};sw("wpc","c");sw("wpg","g");
  v.querySelectorAll("[data-ch]").forEach(i=>i.oninput=()=>{WP.ed.days[+i.dataset.ch].ch=i.value;mark();});$("wpshow").onchange=mark;
  v.querySelectorAll("[data-open]").forEach(a=>a.onclick=e=>{e.preventDefault();if(leave()){const it=find(WP.ed,a.dataset.open);if(!["link","saat","item","html"].includes(it.k)){WP.dirty=false;WP.ed=null;}open(it,WP.c);}});
  v.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{WP.ed.days.forEach(d=>["l","a","h"].forEach(k=>d[k]=d[k].filter(x=>x.u!==b.dataset.del)));keep();});
  v.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const [i,k]=b.dataset.add.split("|");addDlg(+i,k);});
  $("wpsave").onclick=async()=>{const b=$("wpsave"),m=$("wpmsg"),hidden=!$("wpshow").checked;b.disabled=true;m.textContent="Saving…";
    try{const r=await admApi("content_save",{p_item:{id:R?.id??null,kind:"plan",course:WP.c,target:WP.g,section:WP.week,title:`Weekly plan · ${WP.g} · ${WP.week}`,data:WP.ed,hidden}});if(r?.error)throw new Error(r.error);
      await admReloadContent();tidy(WP.c,R?.data);WP.dirty=false;WP.ed=null;draw();lxToast(hidden?"Plan saved · hidden from students":"Plan saved · students can see it");}catch(e){m.textContent="Could not save: "+e.message;b.disabled=false;}};}
function keep(){const s=$("wpshow")?.checked;WP.dirty=true;draw();if($("wpshow")&&s!=null)$("wpshow").checked=s;}

/* ---------- adding work to a day ---------- */
function addDlg(i,k){const D=WP.ed.days[i];pick({c:WP.c,g:WP.g,k,title:`${DAYS[i][0]} · ${COLS.find(c=>c[0]===k)[1]}`,pre:D.l.find(x=>x.k==="lesson"||x.k==="saat")?.id,
  onAdd:(o,ch)=>{if(ch&&!D.ch)D.ch=ch;D[k].push(o);keep();}});}
/* k: l = lessons, a = activities, h = homework, s = a step of a session (everything) */
function pick({c,g,k,title,pre,onAdd}){
  const O=outline(c),Lv=live(c);
  const opts=(L,s)=>L.map(l=>`<option value="${esc(l.id)}" ${l.id===s?"selected":""}>${esc(l.t)}</option>`).join("");
  const S=[],sec=(id,t,b)=>S.push(`<fieldset class="wide wpsec"><legend>${t}</legend>${b}<button type="button" class="sbtn on" data-do="${id}">＋ Add</button></fieldset>`);
  const group=O.filter(m=>m.l.length).map(m=>`<optgroup label="${esc(m.t)}">${opts(m.l,pre)}</optgroup>`).join("");
  if((k==="l"||k==="s")&&group)sec("lesson","Lesson from the course",`<select id="wa_l" aria-label="Lesson">${group}</select>`);
  if(k!=="l"&&Lv.length){const P=PARTS.filter(p=>k==="s"?true:k==="a"?p[0]!=="check":["check","practice","flash"].includes(p[0])).sort((a,b)=>k==="h"?(b[0]==="check")-(a[0]==="check"):0);
    sec("part","Part of an interactive lesson · ticks by itself",`<select id="wa_pl" aria-label="Lesson">${opts(Lv,pre)}</select><select id="wa_pp" aria-label="Part">${P.map(p=>`<option value="${p[0]}">${p[1]}</option>`).join("")}</select>`);}
  if(k!=="l"&&c==="saat"&&group)sec("saat","SAAT section",`<select id="wa_s" aria-label="Section">${group}</select><select id="wa_sm" aria-label="Part">${k==="h"?'<option value="test">Test</option>':'<option value="slides">Presentation</option><option value="explain">Explanation</option><option value="test">Test</option>'}</select>`);
  const ts=WP.tests.filter(t=>t.status!=="draft"&&(!t.grade||g===t.grade||g.startsWith(t.grade)));
  if((k==="h"||k==="s")&&ts.length)sec("test","Quiz or test from Assessments · ticks by itself",`<select id="wa_t" aria-label="Assessment">${ts.map(t=>`<option value="${esc(t.id)}">${esc(t.title)}</option>`).join("")}</select>`);
  const fs=CONTENT.filter(x=>["file","link","tool"].includes(x.kind)&&x.course===c&&!x.hidden&&!x.teacher);
  const ss=k==="s"?[]:CONTENT.filter(x=>x.kind==="plan"&&x.section==="session"&&x.course===c&&x.target===g&&!x.hidden);
  if(ss.length)sec("session","Session you built · ticks when all its steps are done",`<select id="wa_n" aria-label="Session">${ss.map(x=>`<option value="${esc(x.id)}">${esc(x.title)}</option>`).join("")}</select>`);
  if(fs.length)sec("item","File or tool already on the website",`<select id="wa_i" aria-label="File or tool">${fs.map(x=>`<option value="${esc(x.id)}">${esc(x.title)}</option>`).join("")}</select>`);
  sec("html","Upload an HTML page (activity, game or simulation)",`<input id="wa_hf" type="file" accept=".html,.htm,text/html" aria-label="HTML file"><input id="wa_ht" dir="auto" maxlength="120" placeholder="Name students will see" aria-label="Name"><small id="wa_hw" class="psub"></small>`);
  sec("link","Web link",`<input id="wa_lt" dir="auto" maxlength="120" placeholder="Name, for example PhET simulation" aria-label="Name"><input id="wa_lu" type="url" dir="ltr" placeholder="https://…" aria-label="Link">`);
  if(k!=="s")sec("text",k==="h"?"Written homework (no link)":"Text only (no link)",`<input id="wa_x" dir="auto" maxlength="200" placeholder="${k==="h"?"For example: page 24, questions 1 to 5":"For example: microscope practical in the lab"}" aria-label="Text">`);
  const d=admDlg(`<h3 dir="auto">${esc(title)}</h3><div class="admform">${S.join("")}</div><p class="admmsg" id="wa_m" role="alert"></p>`);
  const txt=id=>$(id).selectedOptions[0]?.textContent||"",add=(o,ch)=>{d.close();onAdd({u:uid(),...o},ch);},bad=m=>{$("wa_m").textContent=m;};
  $("wa_hf").onchange=async()=>{const f=$("wa_hf").files[0];if(!f)return;if(!$("wa_ht").value)$("wa_ht").value=f.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ");
    const x=missing(await readHtml(f));$("wa_hw").textContent=x.length?`⚠ This page needs ${x.length} separate file${x.length===1?"":"s"} (${x.slice(0,3).join(", ")}). They will be missing. Save the page as one single HTML file.`:"";};
  d.querySelectorAll("[data-do]").forEach(b=>b.onclick=async()=>{const w=b.dataset.do;
    if(w==="html"){const f=$("wa_hf").files[0],t=$("wa_ht").value.trim();if(!f||!/\.html?$/i.test(f.name))return bad("Choose a file that ends in .html");if(!t)return bad("Write a name for the page.");if(f.size>20*1048576)return bad("The page is larger than 20 MB.");
      b.disabled=true;try{const r=await uploadHtml(c,f,p=>{$("wa_m").textContent=`Uploading… ${p}%`;});if(d.open)add({k:"html",...r,t});}catch(e){b.disabled=false;bad("Could not upload: "+e.message);}return;}
    if(w==="session"){add({k:"session",id:+$("wa_n").value,t:txt("wa_n")});return;}
    if(w==="lesson"){const id=$("wa_l").value,m=O.find(x=>x.l.some(l=>l.id===id)),l=m.l.find(x=>x.id===id);add({k:l.k,id,t:l.t},m.t);}
    else if(w==="part")add({k:"part",id:$("wa_pl").value,p:$("wa_pp").value,t:`${txt("wa_pp")} · ${txt("wa_pl")}`});
    else if(w==="saat")add({k:"saat",id:$("wa_s").value,p:$("wa_sm").value,t:`${txt("wa_sm")} · ${txt("wa_s")}`});
    else if(w==="test")add({k:"test",id:+$("wa_t").value,t:txt("wa_t")});
    else if(w==="item")add({k:"item",id:+$("wa_i").value,t:txt("wa_i")});
    else if(w==="link"){const t=$("wa_lt").value.trim(),u=$("wa_lu").value.trim();if(!t||!okUrl(u))return bad("Add a name and a full link that starts with https://");add({k:"link",url:u,t});}
    else{const t=$("wa_x").value.trim();if(!t)return bad("Write the text first.");add({k:"text",t});}});}

/* the online classes of the week arrive a moment later: draw again without losing what is being written */
function again(){const v=$("planview");if(!v||v.style.display==="none")return;const s=$("wpshow")?.checked,a=document.activeElement?.dataset?.ch;draw();if($("wpshow")&&s!=null)$("wpshow").checked=s;if(a!=null)v.querySelector(`[data-ch="${a}"]`)?.focus();}
function draw(){const v=view();T()?drawTeacher(v):drawStudent(v);window.ONLINE?.want(WP.week,again);}
window.openPlan=async function(){if(!CAL.user)return;hideAllViews();const v=view();v.style.display="block";scrollTo(0,0);WP.week=WP.week||weekOf(new Date());
  if(!WP.dirty)WP.ed=null;v.innerHTML='<p class="psub">Loading…</p>';const who=CAL.uid;
  if(window.HOSTED&&HS.token)await admReloadContent();
  if(T())await tApi("tests").then(r=>{WP.tests=Array.isArray(r)?r:[];}).catch(()=>{WP.tests=[];});else await loadStudent();
  if(CAL.user&&CAL.uid===who)draw();};

window.PLANKIT={WP,T,uid,iso,fmt,okUrl,courses,grades,units,planItems,auto,isDone,saveDone,loadStudent,open,chip,pick,fillFrame,tidy};

/* ---------- entry points ---------- */
VIEWS.planview="#plan";
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments),v=$("planview");if(v)v.style.display="none";return r;};}
/* some pages open without hideAllViews: never leave the plan showing above them */
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){const v=$("planview");if(v)v.style.display="none";return f.apply(this,arguments);};});
{const ng=navGo;navGo=function(u){if(WP.dirty&&!leave())return;WP.dirty=false;if(u==="#plan"){openPlan();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){Object.assign(WP,{week:null,g:null,c:null,ed:null,dirty:false,done:{},tests:[]});const v=$("planview");if(v){v.style.display="none";v.innerHTML="";}return lo.apply(this,arguments);};}
addEventListener("beforeunload",e=>{if(WP.dirty)e.preventDefault();});
META["Weekly Plan"]={c:"#2f9e6a",ar:"الخطة الأسبوعية",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 2.500h6v3H9zM7.500 11l1.200 1.200L11 10M7.500 16l1.200 1.200L11 15M13.500 11.500h3.500M13.500 16.500h3.500"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Weekly Plan"])SK_KEY["Weekly Plan"]="cal";
{const rt=renderTiles;renderTiles=function(box,links){
  if(window.HOSTED&&(box.id==="stiles"||box.id==="tiles")&&Array.isArray(links)&&!links.some(x=>x[1]==="#plan")){links=[...links];const i=links.findIndex(x=>x[1]==="#courses");links.splice(i>=0?i+1:0,0,["Weekly Plan","#plan"]);}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#plan"]').forEach(a=>{if(a._wp)return;a._wp=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openPlan();},true);const g=a.querySelector(".go");if(g)g.textContent=T()?"Plan the week for a class →":"This week's lessons & homework →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#planview,#sessview{width:100%;max-width:1180px;margin:0 auto}
.wptop,.wpweek,.wpsave{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}.wpweek b{min-width:210px;text-align:center}
.wpdd{display:grid;gap:4px;font-size:13px;font-weight:600}.wpdd select{min-height:44px;min-width:190px}
#planview select,#sessview select,#sessview input:not([type=checkbox]),#sessview textarea,#admdlg .wpsec select,#planview .wpch,#admdlg .wpsec input{font:inherit;padding:9px 11px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 28%,transparent);background:#fff;color:#16202c;max-width:100%}#planview .wpch::placeholder,#sessview input::placeholder,#sessview textarea::placeholder,#admdlg .wpsec input::placeholder{color:#5b6875;opacity:1}#admdlg{margin:auto}
#admdlg .wpsec{display:grid;gap:8px;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:12px;padding:10px 12px;margin:0}#admdlg .wpsec select,#admdlg .wpsec input{width:100%}#admdlg .wpsec .sbtn{justify-self:start}
.wptab{border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;overflow:hidden}
.wprow{display:grid;grid-template-columns:150px 1.15fr 1fr 1fr}.wprow+.wprow{border-top:1px solid color-mix(in srgb,currentColor 16%,transparent)}
.wprow>div{padding:12px;min-width:0}.wprow>div+div{border-inline-start:1px solid color-mix(in srgb,currentColor 12%,transparent)}
.wphead{background:#13294b;color:#fff;font-weight:700;font-size:14px}.wphead .ar{display:block;font-weight:500;color:#d6e4f5}
.wpday b,.wpday .ar,.wpday small{display:block}.wpday small{margin-top:4px;font-size:13px}.wpday em{display:inline-block;margin-top:6px;font-style:normal;font-size:12px;font-weight:700;padding:2px 9px;border-radius:99px;background:#0b5cad;color:#fff}.wpday em.ok{background:#1b7a4b}
.wprow.today{box-shadow:inset 4px 0 0 #0b5cad}.wprow.full{background:color-mix(in srgb,#2f9e6a 9%,transparent)}
.wpcht{font-weight:700;margin:0 0 8px}.wpch{width:100%;margin-bottom:8px;font-weight:600}.wplab{display:none}.wpno{opacity:.6}
.wpit{display:flex;align-items:center;gap:8px;padding:5px 0}.wpn{flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.35}.wpn a{color:#0b5cad;font-weight:600}html[data-theme=dark]:not([data-skin=campus]) .wpn a{color:#8cc4ff}
.wptick{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid #7d8b9a;background:transparent;color:transparent;font-weight:800;font-size:16px;line-height:1;display:grid;place-items:center;padding:0}button.wptick{cursor:pointer}button.wptick:hover{color:#7d8b9a}.wptick.wait{border-style:dashed}.wptick.on,button.wptick.on:hover{background:#1b7a4b;border-color:#1b7a4b;color:#fff}
.wpx{flex:none;width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:inherit;opacity:.65;cursor:pointer}.wpx:hover{opacity:1;background:color-mix(in srgb,#c0392b 16%,transparent)}
.wpadd{margin-top:6px;border:1px dashed color-mix(in srgb,currentColor 40%,transparent);background:transparent;color:inherit;font:inherit;font-size:14px;border-radius:10px;padding:7px 12px;cursor:pointer}.wpadd:hover{border-style:solid}
.wpprog{display:flex;align-items:center;gap:12px;margin:0 0 14px}.wpprog>div{flex:1;height:12px;border-radius:99px;background:color-mix(in srgb,currentColor 14%,transparent);overflow:hidden}.wpprog i{display:block;height:100%;background:#1b7a4b;border-radius:99px;transition:width .3s}
.wpvis{display:flex;align-items:center;gap:8px}.wpvis input{width:20px;height:20px}.tcard.wpfocus{outline:3px solid #0b5cad;outline-offset:3px}
@media(max-width:860px){.wphead{display:none}.wprow{grid-template-columns:1fr}.wprow>div+div{border-inline-start:0;padding-top:4px}.wplab{display:block;font-size:12px;font-weight:700;opacity:.75;margin-bottom:4px}.wpday{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;background:color-mix(in srgb,#13294b 9%,transparent)}.wpday small{margin:0}.wpday em{margin:0}.wprow+.wprow{border-top-width:3px}}
</style>`);
})();
