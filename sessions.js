/* ===== Sessions (الحصص): build a class session with a teaching strategy =====
   Saved as content rows: kind "plan", section "session", target = class. The teacher's private notes are a separate
   teacher-only row (section "session-notes", target = the session's id) so they are never sent to students.
   Needs weekplan.js (PLANKIT): items, ticks, uploads. */
(()=>{
const K=window.PLANKIT;if(!K)return;const {T,uid}=K;
/* step: [name, Arabic, minutes, what students do, station?] */
const ST={
 flip:["Flipped Classroom","الصف المقلوب","🔄","Students learn the idea at home. Class time is for practice.",[["At home: watch and read","في المنزل: شاهد واقرأ",20,"Watch the video or read the lesson, then write two questions you still have."],["Warm-up check","تهيئة وتحقق",5,"Answer the short questions about what you studied at home."],["Clear the difficult points","توضيح النقاط الصعبة",10,"Ask your questions and discuss them with the class."],["Practise in groups","تطبيق في مجموعات",20,"Work with your group on the activity. Explain your answers to each other."],["Exit ticket","بطاقة خروج",5,"Write one thing you learned and one thing you still need help with."]]],
 "5e":["5Es","النموذج الخماسي","🖐️","Engage, Explore, Explain, Elaborate, Evaluate.",[["Engage","المشاركة",5,"Look at the picture or question and say what you think and why."],["Explore","الاستكشاف",15,"Investigate with your group and record what you notice."],["Explain","التفسير",10,"Explain what you found, using the new science words."],["Elaborate","التوسع",10,"Use the idea in a new situation."],["Evaluate","التقويم",5,"Show what you learned."]]],
 stations:["Stations","المحطات","🔁","Groups move around the room from one station to the next.",[["Instructions and groups","التعليمات والمجموعات",5,"Find your group and your first station."],["Station 1: Watch","المحطة 1: شاهد",8,"Watch the video and answer the question.",1],["Station 2: Experiment","المحطة 2: جرّب",8,"Do the simulation or practical and record your data.",1],["Station 3: Read","المحطة 3: اقرأ",8,"Read the card and complete the table.",1],["Station 4: Solve","المحطة 4: حل",8,"Solve the questions with your group.",1],["Share results","عرض النتائج",8,"Each group presents one result."]]],
 tps:["Think · Pair · Share","فكر · زاوج · شارك","💬","Think alone, talk in pairs, then share with the class.",[["Question","السؤال",5,"Read the question carefully."],["Think","فكر",5,"Think alone and write your idea."],["Pair","زاوج",8,"Compare your idea with your partner and agree on the best answer."],["Share","شارك",12,"Share your answer with the class."],["Check","تحقق",10,"Answer the questions by yourself."]]],
 jigsaw:["Jigsaw","التعلم التعاوني (جيكسو)","🧩","Each student becomes the expert in one part and teaches it.",[["Home groups","المجموعات الأم",5,"Choose who will be the expert in each part."],["Expert groups","مجموعات الخبراء",15,"Study your part with the other experts."],["Teach your group","علّم مجموعتك",15,"Go back and teach your part to your home group."],["Quick quiz","اختبار قصير",10,"Answer questions about all the parts."]]],
 pbl:["Problem-Based Learning","التعلم القائم على المشكلات","🎯","Students solve a real problem and present their solution.",[["The problem","المشكلة",5,"Read the problem. Say what you know and what you need to find out."],["Plan","التخطيط",10,"Decide who does what."],["Investigate","البحث",20,"Search, test and collect evidence."],["Present","العرض",10,"Present your solution and your evidence."]]],
 own:["My own steps","خطوات خاصة","✍️","Start with one empty step and add your own.",[["Step 1","الخطوة 1",10,""]]]};
const S={mode:"list",ed:null,row:null,dirty:false,timers:{}};
const all=()=>CONTENT.filter(x=>x.kind==="plan"&&x.section==="session");
const noteRow=id=>CONTENT.find(x=>x.kind==="plan"&&x.section==="session-notes"&&x.target===String(id));
const mkParts=s=>ST[s][4].map(([n,a,m,d,r])=>({u:uid(),n,a,m,d,items:[],...(r?{r:1}:{})}));
const stName=s=>ST[s]?`${ST[s][2]} ${ST[s][0]}`:"";
const total=D=>D.parts.reduce((s,p)=>s+(+p.m||0),0);
const dt=s=>{if(!s)return "";const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});};
const leave=()=>!S.dirty||confirm("You have changes that are not saved. Leave without saving?");
function view(){let v=$("sessview");if(v)return v;v=document.createElement("section");v.id="sessview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;}
const head=(h,sub,b)=>`<div class="card tbar"><div><h2 dir="auto">${h}</h2><div class="cls" dir="auto">${sub}</div></div><div class="arow">${b}</div></div>`;
const btn=(a,t)=>`<button class="out" data-a="${a}" style="margin-top:0">${t}</button>`;
const stopTimers=()=>{Object.values(S.timers).forEach(clearInterval);S.timers={};};
const go=m=>{stopTimers();S.mode=m;draw();scrollTo(0,0);};

/* ---------- list ---------- */
function mine(){return all().filter(x=>COURSES[x.course]&&(T()?canEditCourse(x.course)&&admGradeAllowed(x.target):x.target===CAL.user.g&&!x.hidden&&crsVisible(x.course))).sort((a,b)=>String(b.data?.date||"").localeCompare(String(a.data?.date||""))||b.id-a.id);}
function drawList(v){const L=mine(),t=T(),can=t&&K.courses().length&&K.grades().length;
  v.innerHTML=head('Sessions <span style="font-family:Tajawal;font-size:.7em;color:var(--muted)">· الحصص</span>',t?"Choose a strategy, fill in the steps, then show the session to your class.":esc(CAL.user.g||""),btn("home","← Dashboard"))
   +(can?`<div class="panel"><h3>New session <span class="ar">حصة جديدة</span></h3><div class="sxgrid">${Object.entries(ST).map(([k,s])=>`<button type="button" class="sxst" data-new="${k}"><span class="sxic" aria-hidden="true">${s[2]}</span><b>${s[0]}</b><span class="ar">${s[1]}</span><small>${s[3]}</small></button>`).join("")}</div></div>`:t?'<div class="panel"><p class="psub">You need a course and a class to build a session. Ask the admin to assign them.</p></div>':"")
   +`<div class="panel"><h3>${t?"Your sessions":"Your class sessions"} <span class="ar">الحصص</span></h3>${L.length?L.map(x=>{const D=x.data||{parts:[]},U=K.units(D),n=t?0:U.filter(K.isDone).length;
     return `<div class="sxrow"><div><button type="button" class="sxopen" data-view="${x.id}" dir="auto">${esc(x.title)}</button><small>${esc(stName(D.s))} · ${esc(COURSES[x.course].t)}${t?` · ${esc(x.target)}`:""}${D.date?" · "+dt(D.date):""} · ${total(D)} min</small></div>${t?`<span class="sxvis${x.hidden?"":" on"}">${x.hidden?"Hidden":"Students can see it"}</span><span class="sxbt"><button class="lxbtn" data-edit="${x.id}">Edit</button><button class="lxbtn" data-copy="${x.id}">Copy</button><button class="lxbtn" data-rm="${x.id}">Delete</button></span>`:`<span class="sxvis${n===U.length&&n?" on":""}">${n===U.length&&n?"✓ Done":`${n} of ${U.length} done`}</span>`}</div>`;}).join(""):`<p class="psub">${t?"No sessions yet. Choose a strategy above to build the first one.":"Your teacher has not added a session yet. · لم يضف معلمك حصة بعد."}</p>`}</div>`;}

/* ---------- build / edit ---------- */
function start(s){S.row=null;S.ed={c:K.courses()[0],g:K.grades()[0],title:"",hidden:false,notes:"",D:{s,date:K.iso(new Date()),goals:"",parts:mkParts(s)}};S.dirty=false;go("edit");}
function edit(id,copy){const x=all().find(x=>x.id==id);if(!x)return;const D=JSON.parse(JSON.stringify(x.data));D.parts=D.parts||[];
  if(copy)D.parts.forEach(p=>{p.u=uid();p.items.forEach(i=>i.u=uid());});
  S.row=copy?null:x;S.ed={c:x.course,g:x.target,title:x.title+(copy?" (copy)":""),hidden:copy?true:!!x.hidden,notes:noteRow(id)?.data?.text||"",D};S.dirty=!!copy;go("edit");}
function drawEdit(v){const E=S.ed,D=E.D,sel=(f,L,s)=>`<select data-f="${f}">${L.map(([k,t])=>`<option value="${esc(k)}" ${k===s?"selected":""}>${esc(t)}</option>`).join("")}</select>`,C=K.courses(),G=K.grades();
  v.innerHTML=head(S.row?"Edit session":"New session",`${stName(D.s)} · ${ST[D.s]?.[1]||""}`,btn("list","← Sessions"))
   +`<div class="panel"><div class="sxform"><label>Course · المقرر${sel("c",C.map(k=>[k,COURSES[k].t]),E.c)}</label><label>Class · الصف${sel("g",G.map(g=>[g,g]),E.g)}</label><label>Date · التاريخ<input type="date" data-f="date" value="${esc(D.date||"")}"></label><label>Strategy · الاستراتيجية${sel("s",Object.entries(ST).map(([k,s])=>[k,s[0]]),D.s)}</label>
     <label class="w">Session title · عنوان الحصة<input data-f="title" dir="auto" maxlength="120" value="${esc(E.title)}" placeholder="For example: Relationships in an ecosystem"></label>
     <label class="w">Goals students will see · الأهداف<textarea data-f="goals" dir="auto" rows="2" maxlength="1000" placeholder="By the end of this session you can…">${esc(D.goals||"")}</textarea></label>
     <label class="w">🔒 My private notes · ملاحظات خاصة بالمعلم<textarea data-f="notes" dir="auto" rows="2" maxlength="4000" placeholder="Only teachers and admins can see this">${esc(E.notes)}</textarea></label></div></div>
   <div class="panel"><h3>Steps <span class="ar">الخطوات</span> <small id="sxtot"></small></h3>${D.parts.map((p,i)=>`<div class="sxpart" data-p="${i}"><div class="sxph"><span class="sxno">${i+1}</span><input data-pf="n" dir="auto" maxlength="80" value="${esc(p.n)}" aria-label="Step ${i+1} name"><label class="sxmin"><input type="number" min="0" max="240" data-pf="m" value="${+p.m||0}" aria-label="Minutes"> min</label>
       <span class="sxmv"><button class="wpx" data-up="${i}" aria-label="Move step ${i+1} up" ${i?"":"disabled"}>↑</button><button class="wpx" data-dn="${i}" aria-label="Move step ${i+1} down" ${i<D.parts.length-1?"":"disabled"}>↓</button><button class="wpx" data-dp="${i}" aria-label="Remove step ${i+1}">✕</button></span></div>
       <textarea data-pf="d" dir="auto" rows="2" maxlength="1500" placeholder="What students do in this step · ماذا يفعل الطلاب" aria-label="What students do in step ${i+1}">${esc(p.d||"")}</textarea>${p.items.map(it=>K.chip(it,E.c,true)).join("")}<button type="button" class="wpadd" data-add="${i}">＋ Add lesson, HTML page, simulation, link or quiz</button></div>`).join("")}
     <button type="button" class="wpadd" data-a="addpart">＋ Add a step</button>
     <div class="wpsave"><button class="sbtn on" data-a="save">💾 Save session</button><button class="lxbtn" data-a="preview">👁 Preview</button><label class="wpvis"><input type="checkbox" data-f="show" ${E.hidden?"":"checked"}> Show to students · إظهار للطلاب</label><span class="admmsg" id="sxmsg" role="status"></span></div></div>`;
  status();}
function status(m){const e=$("sxmsg");if(e)e.textContent=m||(S.dirty?"Not saved yet":S.row?(S.row.hidden?"Saved · hidden from students":"Saved · students can see it"):"Not saved yet");const t=$("sxtot");if(t)t.textContent=`· ${total(S.ed.D)} minutes in total`;}
function onField(e){if(S.mode!=="edit")return;const x=e.target,E=S.ed,f=x.dataset.f,pf=x.dataset.pf;if(!f&&!pf)return;
  if(pf){const p=E.D.parts[+x.closest("[data-p]").dataset.p];if(pf==="n"&&x.value!==p.n)p.a="";p[pf]=pf==="m"?Math.max(0,Math.min(240,Math.round(+x.value||0))):x.value;}
  else if(f==="show")E.hidden=!x.checked;
  else if(f==="s"){if(e.type!=="change"||x.value===E.D.s)return;if(!confirm("Change the strategy? The steps below will be replaced.")){x.value=E.D.s;return;}E.D.s=x.value;E.D.parts=mkParts(x.value);S.dirty=true;draw();return;}
  else if(f==="c"||f==="g"||f==="title"||f==="notes")E[f]=x.value;else E.D[f]=x.value;
  S.dirty=true;status();}
async function save(){const E=S.ed,b=view().querySelector('[data-a="save"]');E.title=E.title.trim();if(!E.title){status("Write a session title first.");view().querySelector('[data-f="title"]').focus();return;}if(!E.D.parts.length){status("Add at least one step.");return;}
  b.disabled=true;status("Saving…");const before=S.row?.data,bc=S.row?.course||E.c;
  try{const r=await admApi("content_save",{p_item:{id:S.row?.id??null,kind:"plan",course:E.c,target:E.g,section:"session",title:E.title,data:E.D,hidden:E.hidden}});if(!r?.id)throw new Error(r?.error||"no answer from the website");
    S.row={...(S.row||{}),id:r.id,kind:"plan",section:"session",course:E.c,target:E.g,title:E.title,data:JSON.parse(JSON.stringify(E.D)),hidden:E.hidden};
    const N=noteRow(r.id);if(E.notes.trim()||N){const q=await admApi("content_save",{p_item:{id:N?.id??null,kind:"plan",course:E.c,target:String(r.id),section:"session-notes",title:"Teacher notes",data:{text:E.notes},teacher:true}});if(q?.error)throw new Error(q.error);}
    await admReloadContent();K.tidy(bc,before);S.dirty=false;draw();lxToast(E.hidden?"Session saved · hidden from students":"Session saved · students can see it");}
  catch(e){b.disabled=false;status("Could not save: "+e.message);}}
async function remove(id){const x=all().find(x=>x.id==id);if(!x||!confirm(`Delete “${x.title}”? This cannot be undone.`))return;
  try{const N=noteRow(id);const r=await admApi("content_delete",{p_id:x.id});if(r?.error)throw new Error(r.error);if(N)await admApi("content_delete",{p_id:N.id});await admReloadContent();K.tidy(x.course,x.data);draw();lxToast("Session deleted");}catch(e){lxToast("Could not delete: "+e.message,true);}}

/* ---------- the session itself ---------- */
function cur(){return S.mode==="preview"?{course:S.ed.c,target:S.ed.g,title:S.ed.title||"Untitled session",data:S.ed.D,notes:S.ed.notes}:(()=>{const x=all().find(x=>x.id==S.id);return x&&{...x,notes:T()?noteRow(x.id)?.data?.text||"":""};})();}
function rotation(D){const P=D.parts.filter(p=>p.r);if(P.length<2)return "";return `<div class="panel"><h3>Group rotation <span class="ar">تنقل المجموعات</span></h3><div class="lxtblwrap"><table class="lxtbl"><thead><tr><th>Group</th>${P.map((_,i)=>`<th>Round ${i+1}</th>`).join("")}</tr></thead><tbody>${P.map((_,g)=>`<tr><th>Group ${g+1}</th>${P.map((_,r)=>`<td dir="auto">${esc(P[(g+r)%P.length].n)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;}
const partDone=p=>K.units({parts:[p]}).every(K.isDone);
const tickOf=p=>p.items.length?"":`<button type="button" class="wptick${K.isDone({u:p.u,k:"text"})?" on":""}" data-tick="${esc(p.u)}" aria-pressed="${K.isDone({u:p.u,k:"text"})}" aria-label="Mark step as done: ${esc(p.n)}">✓</button>`;
function drawView(v){const x=cur();if(!x){S.mode="list";return drawList(v);}const D=x.data,t=T();
  v.innerHTML=head(esc(x.title),`${esc(stName(D.s))} · ${esc(COURSES[x.course]?.t||"")} · ${esc(x.target)}${D.date?" · "+dt(D.date):""} · ${total(D)} min`,(S.mode==="preview"?btn("back","← Back to editing"):(t&&canEditCourse(x.course)?btn("editcur","✏️ Edit"):"")+btn("list","← Sessions")))
   +(t?"":'<div class="wpprog"><div role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Done in this session"><i></i></div><b></b></div>')
   +(D.goals?`<div class="panel"><h3>Goals <span class="ar">الأهداف</span></h3><p class="sxtx" dir="auto">${esc(D.goals)}</p></div>`:"")
   +(t&&x.notes?`<div class="panel sxnote"><h3>🔒 My private notes <span class="ar">ملاحظات المعلم</span></h3><p class="sxtx" dir="auto">${esc(x.notes)}</p></div>`:"")+rotation(D)
   +D.parts.map((p,i)=>`<div class="panel sxstep" data-step="${i}"><div class="sxsh"><span class="sxno">${i+1}</span><h3 dir="auto">${esc(p.n)}${p.a?` <span class="ar">${esc(p.a)}</span>`:""}</h3>${+p.m?(t?`<button type="button" class="lxbtn sxtm" data-timer="${i}" aria-label="Start ${p.m} minute timer">▶ ${p.m} min</button>`:`<span class="sxvis">${p.m} min</span>`):""}${t?"":`<span data-pt="${i}">${tickOf(p)}</span>`}</div>
      ${p.d?`<p class="sxtx" dir="auto">${esc(p.d)}</p>`:""}${p.items.map(it=>`<div data-chip="${esc(it.u)}">${K.chip(it,x.course,false)}</div>${it.k==="html"?`<div class="sxhtml"><iframe data-grow data-hu="${esc(it.u)}" title="${esc(it.t)}" allowfullscreen></iframe><button type="button" class="lxbtn" data-full>⛶ Full screen</button></div>`:""}`).join("")}</div>`).join("");
  const I=K.planItems(D);v.querySelectorAll("iframe[data-hu]").forEach(f=>K.fillFrame(f,I.find(i=>i.u===f.dataset.hu)));progress(D);}
/* ticks change in place: redrawing would restart an activity the student is using */
function progress(D){if(T())return;const v=view(),U=K.units(D),n=U.filter(K.isDone).length,pc=U.length?Math.round(100*n/U.length):0,b=v.querySelector(".wpprog");if(!b)return;b.firstElementChild.setAttribute("aria-valuenow",pc);b.querySelector("i").style.width=pc+"%";b.querySelector("b").textContent=`${n} of ${U.length} done`;
  D.parts.forEach((p,i)=>v.querySelector(`[data-step="${i}"]`)?.classList.toggle("done",partDone(p)));}
function tick(u){const x=cur(),D=x.data,W=K.WP;if(W.done[u])delete W.done[u];else W.done[u]=Date.now();
  const it=K.planItems(D).find(i=>i.u===u),v=view();if(it)v.querySelector(`[data-chip="${CSS.escape(u)}"]`).innerHTML=K.chip(it,x.course,false);else{const i=D.parts.findIndex(p=>p.u===u);v.querySelector(`[data-pt="${i}"]`).innerHTML=tickOf(D.parts[i]);}
  progress(D);v.querySelector(`[data-tick="${CSS.escape(u)}"]`)?.focus();K.saveDone();}
function timer(b){const i=b.dataset.timer,p=cur().data.parts[i];if(S.timers[i]){clearInterval(S.timers[i]);delete S.timers[i];b.textContent=`▶ ${p.m} min`;b.classList.remove("run","end");return;}
  const end=Date.now()+p.m*60000,f=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));b.textContent=s?`⏹ ${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`:"⏰ Time is up";if(!s){clearInterval(S.timers[i]);b.classList.add("end");lxToast(`Time is up: ${p.n}`);}};b.classList.remove("end");b.classList.add("run");S.timers[i]=setInterval(f,500);f();}

/* ---------- events ---------- */
function onClick(e){const b=e.target.closest("button,a");if(!b||b.disabled)return;const d=b.dataset,E=S.ed;
  if(d.a==="home"){goHome();return;}
  if(d.a==="list"){if(!leave())return;S.dirty=false;go("list");return;}
  if(d.a==="save"){save();return;}
  if(d.a==="preview"){go("preview");return;}if(d.a==="back"){go("edit");return;}
  if(d.a==="editcur"){edit(S.id);return;}
  if(d.new){start(d.new);return;}if(d.view){S.id=+d.view;go("view");return;}if(d.edit){edit(d.edit);return;}if(d.copy){edit(d.copy,true);return;}if(d.rm){remove(d.rm);return;}
  if(d.timer!=null){timer(b);return;}if(d.tick){tick(d.tick);return;}
  if(d.full!=null){const f=b.parentElement.querySelector("iframe");if(f.requestFullscreen)f.requestFullscreen().catch(()=>{});else{const o=b.parentElement.classList.toggle("max");b.textContent=o?"✕ Close full screen":"⛶ Full screen";}return;}
  if(d.open){e.preventDefault();const x=cur()||{},it=K.planItems(S.mode==="edit"?E.D:x.data).find(i=>i.u===d.open),stay=["link","saat","item","html"].includes(it.k);
    if(!stay){if(!leave())return;S.dirty=false;}
    if(it.k==="html"&&S.mode!=="edit"){view().querySelector(`iframe[data-hu="${CSS.escape(it.u)}"]`).scrollIntoView({behavior:"smooth",block:"center"});return;}
    K.open(it,S.mode==="edit"?E.c:x.course);return;}
  if(S.mode!=="edit")return;const P=E.D.parts,ch=()=>{S.dirty=true;draw();};
  if(d.a==="addpart"){P.push({u:uid(),n:`Step ${P.length+1}`,a:"",m:5,d:"",items:[]});ch();return;}
  if(d.up){const i=+d.up;[P[i-1],P[i]]=[P[i],P[i-1]];ch();return;}if(d.dn){const i=+d.dn;[P[i+1],P[i]]=[P[i],P[i+1]];ch();return;}
  if(d.dp){const i=+d.dp;if((P[i].items.length)&&!confirm(`Remove “${P[i].n}” and everything in it?`))return;P.splice(i,1);ch();return;}
  if(d.del){P.forEach(p=>p.items=p.items.filter(i=>i.u!==d.del));ch();return;}
  if(d.add){const p=P[+d.add];K.pick({c:E.c,g:E.g,k:"s",title:p.n,pre:K.planItems(E.D).find(i=>i.k==="lesson"||i.k==="saat")?.id,onAdd:o=>{p.items.push(o);ch();}});}}
function draw(){const v=view();if(!v._w){v._w=1;v.addEventListener("click",onClick);v.addEventListener("input",onField);v.addEventListener("change",onField);}
  S.mode==="edit"?drawEdit(v):S.mode==="list"?drawList(v):drawView(v);}
window.openSessions=async function(id){if(!CAL.user)return;hideAllViews();const v=view();v.style.display="block";scrollTo(0,0);const who=CAL.uid;v.innerHTML='<p class="psub">Loading…</p>';
  if(window.HOSTED&&HS.token)await admReloadContent();
  if(T())await tApi("tests").then(r=>{K.WP.tests=Array.isArray(r)?r:[];}).catch(()=>{});else await K.loadStudent();
  if(!CAL.user||CAL.uid!==who)return;S.dirty=false;if(id){S.id=id;S.mode="view";}else S.mode="list";draw();};

/* ---------- entry points ---------- */
VIEWS.sessview="#sessions";
const hide=()=>{const v=$("sessview");if(v&&v.style.display!=="none"){v.style.display="none";stopTimers();v.querySelectorAll("iframe").forEach(f=>f.remove());}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);hide();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){hide();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){if(!leave())return;S.dirty=false;hide();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(!leave())return;S.dirty=false;if(u==="#sessions"){openSessions();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){stopTimers();Object.assign(S,{mode:"list",ed:null,row:null,dirty:false,id:null});const v=$("sessview");if(v){v.style.display="none";v.innerHTML="";}return lo.apply(this,arguments);};}
addEventListener("beforeunload",e=>{if(S.dirty)e.preventDefault();});
META["Sessions"]={c:"#7a5cc4",ar:"الحصص",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 21l4-5 4 5M7 8h6M7 12h3"/><circle cx="16.500" cy="10" r="1.800"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Sessions"])SK_KEY["Sessions"]="cal";
{const rt=renderTiles;renderTiles=function(box,links){
  if(window.HOSTED&&(box.id==="stiles"||box.id==="tiles")&&Array.isArray(links)&&!links.some(x=>x[1]==="#sessions")){links=[...links];const i=links.findIndex(x=>x[1]==="#courses");links.splice(i>=0?i+1:0,0,["Sessions","#sessions"]);}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#sessions"]').forEach(a=>{if(a._sx)return;a._sx=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openSessions();},true);const g=a.querySelector(".go");if(g)g.textContent=T()?"Build a session with a strategy →":"Open your class sessions →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
.sxgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin-top:10px}
.sxst{display:grid;gap:3px;text-align:start;padding:14px;border-radius:14px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);background:transparent;color:inherit;font:inherit;cursor:pointer}.sxst:hover,.sxst:focus-visible{border-color:#0b5cad;box-shadow:0 0 0 1px #0b5cad}.sxst small{font-size:13px;line-height:1.4;opacity:.85}.sxic{font-size:24px}
.sxrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 0;border-top:1px solid color-mix(in srgb,currentColor 14%,transparent)}.sxrow>div{flex:1 1 260px;min-width:0}.sxrow small{display:block;font-size:13px;margin-top:2px}
.sxopen{border:0;background:none;padding:0;font:inherit;font-weight:700;font-size:16px;color:#0b5cad;text-decoration:underline;cursor:pointer;text-align:start}html[data-theme=dark]:not([data-skin=campus]) .sxopen{color:#8cc4ff}
.sxvis{font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px;border:1px solid color-mix(in srgb,currentColor 35%,transparent);white-space:nowrap}.sxvis.on{background:#1b7a4b;border-color:#1b7a4b;color:#fff}.sxbt{display:flex;gap:6px}
.sxform{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.sxform label{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;align-content:start;margin:0;letter-spacing:0;gap:4px;font-size:13px;font-weight:600;min-width:0}.sxform .w{grid-column:1/-1}.sxform select,.sxform input{width:100%;min-height:44px}#sessview textarea{width:100%;resize:vertical}
.sxpart{border:1px solid color-mix(in srgb,currentColor 18%,transparent);border-radius:14px;padding:12px;margin:10px 0}.sxph{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}.sxph>input{flex:1 1 180px;font-weight:700!important;min-width:0}.sxmin{margin:0!important;display:flex;align-items:center;gap:5px;font-size:13px}.sxmin input{width:72px}.sxmv{display:flex}.sxmv button:disabled{opacity:.25;cursor:default}
.sxno{flex:none;width:30px;height:30px;border-radius:50%;background:#13294b;color:#fff;font-weight:700;display:grid;place-items:center}
.sxsh{display:flex;align-items:center;gap:10px}.sxsh h3{flex:1;margin:0;min-width:0}.sxtx{white-space:pre-wrap;line-height:1.6;margin:10px 0}.sxstep{border-inline-start:5px solid #13294b}.sxstep.done{border-inline-start-color:#1b7a4b}.sxstep.done .sxno{background:#1b7a4b}.sxnote{border:2px dashed #b7791f}
.sxtm{font-variant-numeric:tabular-nums}.sxtm.run{background:#13294b!important;color:#fff!important}.sxtm.end{background:#b42318!important;color:#fff!important}
.sxhtml{margin:8px 0 14px}.sxhtml iframe{display:block;width:100%;height:420px;border:1px solid color-mix(in srgb,currentColor 25%,transparent);border-radius:12px;background:#fff;margin-bottom:8px}.sxhtml.max{position:fixed;inset:0;z-index:9999;background:#fff;margin:0;display:flex;flex-direction:column}.sxhtml.max iframe{flex:1;height:auto!important;border:0;border-radius:0}
@media(max-width:860px){.sxform{grid-template-columns:1fr 1fr}}@media(max-width:480px){.sxform{grid-template-columns:1fr}.sxsh{flex-wrap:wrap}}
</style>`);
})();
