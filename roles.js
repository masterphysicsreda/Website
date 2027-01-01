/* ===== School roles (أدوار المدرسة) =====
   Owner, board, principal, vice principal, heads and supervisors of the eight branches, teacher, student, parent.
   The admin chooses what each role may open, gives roles to staff accounts, and can look at the website as any role.
   While looking as another role nothing can be saved. The storage checks every role again by itself.
   Keep this script after the page scripts and before office.js. */
(()=>{
if(!window.HOSTED)return;
const ar=s=>`<span class="ar">${s}</span>`;
const BR=[["lang","Language Arts","فنون اللغة الإنجليزية"],["math","Math","الرياضيات"],["arabic","Arabic","اللغة العربية"],["islamic","Islamic Studies","الدراسات الإسلامية"],["science","Science","العلوم"],["arts","Arts","التربية الفنية"],["pe","Physical Education","التربية البدنية"],["music","Music","الموسيقى"]];
const PG=[["reqteach","Requests","الطلبات","openRequests"],["absteach","Absence","الغياب","openAbsence"],["staffteach","School staff","منسوبو المدرسة","openStaff"],["selfteach","Self evaluation","التقييم الذاتي","openSelf"],["trainteach","Training","التدريب","openTraining"]];
/* key, English, Arabic, what it sees, suggested pages, has a branch */
const RO=[
 ["owner","Owner","المالك","The whole school. In Absence: the reports only, without parents' numbers or excuse letters.",["reqteach","absteach","staffteach"]],
 ["board","Board member","عضو مجلس الإدارة","The whole school. In Absence: the reports only, without parents' numbers or excuse letters.",["absteach","staffteach"]],
 ["principal","Principal","مدير المدرسة","Every class and every teacher. Marks absence, signs requests, and reads all self evaluations that were sent.",["reqteach","absteach","staffteach","selfteach","trainteach"]],
 ["vice","Vice principal","وكيل المدرسة","The same as the principal.",["reqteach","absteach","staffteach","selfteach","trainteach"]],
 ["hod","Head of department","رئيس القسم","The supervisor and teachers of one branch. Signs requests, and reads self evaluations of that branch.",["reqteach","staffteach","selfteach","trainteach"],1],
 ["super","Branch supervisor","مشرف المادة","The teachers of one branch. Signs requests, and reads self evaluations of those teachers.",["reqteach","staffteach","selfteach","trainteach"],1]];
const R=k=>RO.find(r=>r[0]===k),B=k=>BR.find(b=>b[0]===k);
const title=(p,b)=>{const r=R(p),x=B(b);if(!r)return ["Teacher","معلم"];if(!r[5]||!x)return [r[1],r[2]];return p==="hod"?[`Head of ${x[1]}`,`رئيس قسم ${x[2]}`]:[`${x[1]} supervisor`,`مشرف ${x[2]}`];};
window.SGROLE=title;
const S={tab:"roles",draft:null,br:"science",L:null,kids:null,abs:null,kid:null};
const can=()=>!!CAL.user&&!CAL.user.preview&&isAdmin();
const pages=()=>PG.filter(p=>typeof window[p[3]]==="function");
const saved=(s,k)=>s.roles?.[k]&&typeof s.roles[k]==="object"?s.roles[k]:null;
const fresh=()=>Object.fromEntries(RO.map(r=>[r[0],Object.fromEntries(pages().map(p=>[p[0],saved(SITE,r[0])?saved(SITE,r[0])[p[0]]===true:r[4].includes(p[0])]))]));
const view=(id="rlview")=>{let v=$(id);if(v)return v;v=document.createElement("section");v.id=id;v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const fail="Not saved. Check the internet and try again.";

/* ---------- the page (admin) ---------- */
function draw(){const v=view(),tabs=[["roles","Roles","الأدوار"],["people","People","الأشخاص"]];
  v.innerHTML=`<div class="card tbar fade"><div><h2>School roles ${ar("أدوار المدرسة")}</h2><div class="cls">What each role can open, and who has it</div></div><button class="out" id="rlout" style="margin-top:0">← Dashboard</button></div>
   <div class="rltabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" class="sbtn${t[0]===S.tab?" on":""}" aria-selected="${t[0]===S.tab}" data-rl="${t[0]}">${t[1]} ${ar(t[2])}</button>`).join("")}</div><div id="rlbody"></div>`;
  $("rlout").onclick=()=>goHome();v.querySelectorAll("[data-rl]").forEach(b=>b.onclick=()=>{S.tab=b.dataset.rl;draw();});
  S.tab==="people"?people():roles();}
const see=(p,b,t)=>`<button type="button" class="sbtn" data-see="${p}|${b||""}">${t}</button>`;
function roles(){const D=S.draft||(S.draft=fresh()),P=pages(),W=$("rlbody"),never=!SITE.roles;
  W.innerHTML=`${never?`<div class="panel"><p><b>These ticks are suggestions.</b> Nothing is open to these roles until you press Save.</p></div>`:""}
   ${RO.map(r=>`<section class="panel rlc"><h3>${r[1]} ${ar(r[2])}</h3><p>${r[3]}</p>
    <fieldset><legend>Can open</legend>${P.map(p=>`<label><input type="checkbox" data-k="${r[0]}|${p[0]}"${D[r[0]][p[0]]?" checked":""}> <span>${p[1]} ${ar(p[2])}</span></label>`).join("")}</fieldset>
    <div class="rlsee">${r[5]?BR.map(b=>see(r[0],b[0],`See as ${b[1]}`)).join(""):see(r[0],"",`See as ${r[1].toLowerCase()}`)}</div></section>`).join("")}
   <section class="panel rlc"><h3>Teacher, student and parent ${ar("المعلم والطالب وولي الأمر")}</h3><p>Choose what teachers and students open on the Administration page. A parent sees their own child only: attendance and the answer to each excuse. Parents cannot log in yet.</p>
    <div class="rlsee">${see("teacher","","See as teacher")}${see("student","","See as student")}${see("parent","","See as parent")}</div></section>
   <div class="panel rlsave"><button type="button" class="pbtn" id="rlsv">Save what each role can open</button><p id="rlerr" role="alert"></p></div>`;
  const ok=()=>{$("rlsv").disabled=!never&&JSON.stringify(D)===JSON.stringify(fresh());};ok();
  W.querySelectorAll("[data-k]").forEach(i=>i.onchange=()=>{const [r,p]=i.dataset.k.split("|");D[r][p]=i.checked;ok();});
  W.querySelectorAll("[data-see]").forEach(b=>b.onclick=()=>{const [p,x]=b.dataset.see.split("|");seeAs(p,x);});
  $("rlsv").onclick=async()=>{const site={...SITE,roles:Object.fromEntries(RO.map(r=>[r[0],Object.fromEntries(PG.map(p=>[p[0],P.includes(p)&&D[r[0]][p[0]]]))]))};$("rlsv").disabled=true;$("rlerr").textContent="";
    try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;S.draft=null;lxToast("Saved. People see the change the next time they log in.");if(S.tab==="roles"&&$("rlview")?.style.display!=="none")draw();}
    catch(_){if($("rlerr")){$("rlerr").textContent=fail;$("rlsv").disabled=false;}}};}
async function people(){const W=$("rlbody"),id=CAL.uid;W.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;
  try{S.L=await admApi("roles_get")||[];}catch(_){if(CAL.uid!==id||!W.isConnected)return;W.innerHTML=`<div class="panel"><p>Could not load the staff accounts. Check the internet and try again.</p><button type="button" class="sbtn" id="rlre">Try again</button></div>`;$("rlre").onclick=people;return;}
  if(CAL.uid!==id||!W.isConnected)return;
  W.innerHTML=`<div class="panel"><p>Each person needs a teacher account first. Add one in Admin Panel, then choose the role here. You are the admin, so you already open everything.</p>${S.L.length?`<ul class="rlpp">${S.L.map((p,i)=>`<li><b dir="auto">${esc(p.n)}</b><label>Role ${ar("الدور")}<select data-p="${i}"><option value="teacher">Teacher · معلم</option>${RO.map(r=>`<option value="${r[0]}"${p.post===r[0]?" selected":""}>${r[1]} · ${r[2]}</option>`).join("")}</select></label><label>Branch ${ar("القسم")}<select data-b="${i}"><option value="">Choose · اختر</option>${BR.map(b=>`<option value="${b[0]}"${p.branch===b[0]?" selected":""}>${b[1]} · ${b[2]}</option>`).join("")}</select></label><button type="button" class="pbtn" data-sv="${i}" aria-label="Save ${esc(p.n)}" disabled>Save</button><p role="alert" data-er="${i}"></p></li>`).join("")}</ul>`:`<p>There are no teacher accounts yet.</p>`}</div>`;
  const g=(a,i)=>W.querySelector(`[data-${a}="${i}"]`);
  S.L.forEach((p,i)=>{const po=g("p",i),br=g("b",i),sv=g("sv",i),er=g("er",i),sync=()=>{const whole=R(po.value)&&!R(po.value)[5];br.disabled=!!whole;if(whole)br.value="";sv.disabled=po.value===p.post&&br.value===(p.branch||"");er.textContent="";};
    br.disabled=!!(R(p.post)&&!R(p.post)[5]);po.onchange=br.onchange=sync;
    sv.onclick=async()=>{if(R(po.value)?.[5]&&!br.value){er.textContent="Choose the branch too.";br.focus();return;}const post=po.value,branch=br.value,t=title(post,branch);sv.disabled=true;
      try{await admApi("roles_set",{p_key:p.key,p_post:post,p_branch:branch,p_title:t[0],p_title_ar:t[1]});p.post=post;p.branch=branch||null;lxToast(`Saved: ${p.n}`);if(!SITE.roles&&R(post))er.textContent="Saved. Now open Roles and press Save there, so this role can open its pages.";}
      catch(e){er.textContent=/gone/.test(e?.message||"")?"This account was removed or changed. Open this page again.":fail;sv.disabled=false;}};});}

/* ---------- look at the website as another role (admin only) ---------- */
const look=()=>VA.mode==="role"||VA.mode==="parent";
function siteAs(p,b){const D=S.draft||fresh(),{roles,...x}=VA.real.site||{};PG.forEach(k=>x[k[0]]=D[p][k[0]]===true);return {...x,post:p,branch:b||null,absview:p==="owner"||p==="board"};}
async function seeAs(p,b){if(!VA.real||VA.real.role!=="admin")return;if(p==="admin"||p==="teacher"||p==="student"){VA.post=null;await viewAs(p,p==="student"?"*":undefined);return;}
  VA.busy=1;try{hideAllViews();["admview","pfview","schedview","ttview"].forEach(x=>{const e=$(x);if(e)e.style.display="none";});VA.post=p;VA.branch=b||null;
    if(p==="parent"){VA.mode="parent";document.body.classList.add("rlpar");$("teach").style.display="none";show({n:"Parent",g:"Grade 10",role:"student",preview:true,parent:1,crs:[],cls:[],s:{},r:{},l:[],sl:[],site:{}},VA.id);await parent();}
    else{VA.mode="role";show({...VA.real,n:"(name)",role:"teacher",crs:[],cls:[],site:siteAs(p,b)},VA.id);}
    try{navSync();}catch(_){}scrollTo(0,0);}catch(e){lxToast("Could not switch the view. Try again.",true);}finally{VA.busy=0;vaBar();}}
window.seeAs=seeAs;
const opts=()=>{const cur=look()?`${VA.post}|${VA.branch||""}`:`${VA.mode}|`,o=(p,b,t)=>`<option value="${p}|${b}"${cur===`${p}|${b}`?" selected":""}>${t}</option>`;
  return RO.filter(r=>!r[5]).map(r=>o(r[0],"",r[1])).join("")+["hod","super"].map(k=>`<optgroup label="${k==="hod"?"Heads of department":"Branch supervisors"}">${BR.map(b=>o(k,b[0],title(k,b[0])[0])).join("")}</optgroup>`).join("")+o("teacher","","Teacher")+o("student","","Student")+o("parent","","Parent");};
{const vb=vaBar;vaBar=function(){const r=vb.apply(this,arguments),b=$("vabar");document.body.classList.toggle("rlpar",VA.mode==="parent");if(!b||VA.real?.role!=="admin")return r;
  if(look()){const t=VA.mode==="parent"?["Parent","ولي الأمر"]:title(VA.post,VA.branch);b.innerHTML=`<span>👁️ Viewing as <b>${t[0]}</b> ${ar(t[1])}</span><small>Nothing you do here is saved. Personal lists are empty.</small><button type="button" id="vabk">↩ Back to Admin · رجوع</button>`;$("vabk").onclick=()=>{VA.post=null;viewAs("admin").then(()=>openRoles());};}
  const s=document.createElement("select");s.id="varl";s.setAttribute("aria-label","Role to view");s.innerHTML=opts();s.onchange=()=>{const [p,x]=s.value.split("|");seeAs(p,x);};$("vabk").before(s);return r;};}
/* reading is allowed, and shows only what the role would get; anything else is stopped here */
const READ=/^portal_(me|logout|content|events|roster|subs|my_subs|sub_get|lessons|notes|tests|test_get|test_page|test_results|class_results|class_names|school_classes|profile_get|avatar_get|staff|staff_list|front|req_start|req_list|req_get|req_count|self_start|self_get|self_count|abs_students|abs_list|abs_file|gb_list|gb_get|comp_list|comp_get|comp_state|pending|ai_allow|preview|train_start|train_list|train_get|train_count)$/;
const NONE={portal_req_list:[],portal_req_count:0,portal_self_count:0,portal_train_count:0,portal_subs:[],portal_roster:[],portal_pending:[]};
{const h0=hrpc;hrpc=window.hrpc=async function(fn,args){if(!look())return h0.apply(this,arguments);
  if(!READ.test(fn)){setTimeout(()=>lxToast("This is only a view of the role. Nothing was saved.",true),80);throw new Error("view_only");}
  if(fn in NONE)return JSON.parse(JSON.stringify(NONE[fn]));
  const whole=["owner","board","principal","vice","parent"].includes(VA.post),ro=SITE.absview===true;
  if(/^portal_abs_(students|list)$/.test(fn)&&!whole)return [];
  const r=await h0.apply(this,arguments);
  if(fn==="portal_req_start"&&r)return {...r,me:{...r.me,title:"",titleAr:"",sign:null},people:(r.people||[]).map(p=>({...p,me:false}))};
  if(fn==="portal_self_start"&&r)return {...r,me:{...r.me,sign:null},list:[],staff:[]};
  if(fn==="portal_abs_students"&&ro)return r.map(s=>({...s,pn:"",pm:"",pe:""}));
  if(fn==="portal_abs_list"&&ro)return r.map(a=>({...a,link:"",by:"",text:"",fn:null,reply:""}));
  return r;};}

/* first page after login: the role's own title instead of "Teacher Dashboard" */
{const st0=showTeacher;let H=null;showTeacher=function(st){const r=st0.apply(this,arguments),h=document.querySelector("#teach .card h2"),p=st?.site?.post,t=p?title(p,st.site.branch):null;if(!h)return r;H??=h.innerHTML;
  h.innerHTML=t?`${t[0]} ${ar(t[1])}`:H;if(t)$("tn").textContent=st.n;document.body.classList.toggle("rlhead",["owner","board","principal"].includes(p));return r;};}

/* ---------- what a parent sees ---------- */
const ST={none:["No excuse yet","لا يوجد عذر"],waiting:["Excuse sent","تم إرسال العذر"],accepted:["Excused","عذر مقبول"],refused:["Excuse not accepted","عذر غير مقبول"]};
const day=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"});};
async function parent(){const v=view("rlparent");v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`,f=new Date();f.setDate(f.getDate()-400);
  try{[S.kids,S.abs]=await Promise.all([admApi("abs_students"),admApi("abs_list",{p_from:iso(f),p_to:iso(new Date())})]);}
  catch(_){if(VA.mode!=="parent")return;v.innerHTML=`<div class="panel"><p>Could not load. Check the internet and try again.</p><button type="button" class="sbtn" id="rlpr">Try again</button></div>`;$("rlpr").onclick=parent;return;}
  if(VA.mode==="parent")child();}
function child(){const v=view("rlparent"),K=S.kids||[],k=K.find(x=>x.id===S.kid)||K[0];if(!k){v.innerHTML=`<div class="panel"><p>There are no students yet.</p></div>`;return;}
  const L=(S.abs||[]).filter(a=>a.s===k.id),n=f=>L.filter(f).length,ab=a=>a.kind!=="late";
  v.innerHTML=`<div class="card tbar fade"><div><h2>My child ${ar("ابني / ابنتي")}</h2><div class="cls">Attendance and excuses</div></div></div><div class="panel rlpick"><label>Child to check (only you see this box)<select id="rlkid">${K.map((x,i)=>`<option value="${i}"${x===k?" selected":""}>${esc(x.n)} · ${esc(x.g)}</option>`).join("")}</select></label></div>
   <div class="panel"><h2 dir="auto">${esc(k.n)}</h2><p>${esc(k.g)}</p><dl class="rlnum">${[[n(ab),"Days absent","أيام الغياب"],[n(a=>ab(a)&&a.status==="accepted"),"Excused","بعذر"],[n(a=>ab(a)&&a.status!=="accepted"),"Not excused","بدون عذر"],[n(a=>!ab(a)),"Days late","أيام التأخر"]].map(x=>`<div><dt>${x[1]} ${ar(x[2])}</dt><dd>${x[0]}</dd></div>`).join("")}</dl>
   <h3>Attendance record ${ar("سجل الحضور")}</h3>${L.length?`<ul class="rlab">${L.map(a=>`<li><b>${day(a.day)}</b><span>${ab(a)?`Absent ${ar("غائب")}`:`Late ${ar("متأخر")}`}</span><span>${ST[a.status][0]} ${ar(ST[a.status][1])}</span>${a.reply?`<small dir="auto">${esc(a.reply)}</small>`:""}</li>`).join("")}</ul>`:`<p>No absence is recorded for this child.</p>`}
   <p>To send an excuse, open the private link in the school's message. ${ar("لإرسال عذر افتح الرابط الخاص في رسالة المدرسة.")}</p></div>`;
  $("rlkid").onchange=e=>{S.kid=K[+e.target.value].id;child();};}

/* ---------- entry points ---------- */
function openRoles(){if(!can())return;hideAllViews();S.L=null;view().style.display="block";scrollTo(0,0);draw();}
window.openRoles=openRoles;VIEWS.rlview="#roles";
const off=()=>{["rlview","rlparent"].forEach(i=>{const v=$(i);if(v){v.style.display="none";v.innerHTML="";}});};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){if(VA.mode==="parent")return;off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();const r=gh.apply(this,arguments);if(VA.mode==="parent"&&CAL.user?.parent)parent();return r;};}
{const ng=navGo;navGo=function(u){if(u==="#roles"){if(can())openRoles();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();Object.assign(S,{tab:"roles",draft:null,L:null,kids:null,abs:null,kid:null});VA.post=VA.branch=null;return lo.apply(this,arguments);};}
META["School roles"]={c:"#8a5fc2",ar:"أدوار المدرسة",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="2.500" y="16" width="6" height="5" rx="1"/><rect x="15.500" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M5.500 16v-4h13v4"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["School roles"])SK_KEY["School roles"]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!=="#roles");if(box.id==="tiles"&&can())links=[...links,["School roles","#roles"]];}
  const r=rt.call(this,box,links);
  /* owner, board and principal do not teach: no classroom tools. A parent has the child's page only. */
  const keep=CAL.user?.parent?[]:["owner","board","principal"].includes(CAL.user?.site?.post)?["#plan","#sessions","#requests","#absence","#staff","#selfeval","#training","#profile"]:null;
  if(keep&&(box.id==="tiles"||box.id==="stiles")){if(NAVLINKS)NAVLINKS=NAVLINKS.filter(x=>keep.includes(x[1]));box.querySelectorAll("a.tile").forEach(a=>{if(!keep.includes(a.getAttribute("href")))a.remove();});}
  box.querySelectorAll('a[href="#roles"]').forEach(a=>{if(a._rl)return;a._rl=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openRoles();},true);const g=a.querySelector(".go");if(g)g.textContent="See and set each role →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
:is(#rlview,#rlparent){width:100%;max-width:1060px}:is(#rlview,#rlparent) *{letter-spacing:0}#rlview :is(.sbtn,.pbtn){min-height:44px}#rlview button:disabled{opacity:.5;cursor:default}
.rltabs,.rlsee{display:flex;flex-wrap:wrap;gap:8px}.rltabs{margin:14px 0}:is(#rlview,#rlparent) .panel{margin-bottom:14px}.rlc h3{margin:0 0 6px}:is(#rlview,#rlparent) p{margin:6px 0;max-width:72ch}
.rlc fieldset{border:0;margin:10px 0 14px;padding:0;display:flex;flex-wrap:wrap;gap:0 22px}.rlc legend{font-weight:700;padding:0}#rlview .rlc label{display:flex;justify-content:flex-start;align-items:center;gap:10px;min-height:44px;margin:0;font-size:15px;font-weight:400;cursor:pointer}.rlc input{width:22px;height:22px;flex:none;margin:0}
#rlerr,.rlpp [role=alert]{font-weight:700}#rlview :is(#rlerr,[role=alert]):empty{display:none}
.rlpp,.rlab{list-style:none;margin:10px 0 0;padding:0}.rlpp li{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1fr) auto;gap:10px 14px;align-items:end;padding:14px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.rlpp b{font-size:17px;align-self:center}.rlpp [role=alert]{grid-column:1/-1}
:is(.rlpp,.rlpick) label{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;gap:4px;margin:0;font-size:14px;font-weight:600}:is(.rlpp,.rlpick) select{width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}.rlpp select:disabled{opacity:.5}
.rlnum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin:16px 0}.rlnum dt{font-size:14px}.rlnum dd{margin:0;font-size:30px;font-weight:700}.rlab li{display:flex;flex-wrap:wrap;gap:4px 20px;padding:10px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.rlab small{flex:1 1 100%;font-size:14px}
body.rlhead #tsub,body.rlpar :is(#sidenav,#home,.tiles){display:none!important}
#vabar #varl{max-width:210px;min-height:34px;background:#fff;color:#13294b}body.vaon{padding-bottom:110px}
@media(max-width:700px){.rlpp li{grid-template-columns:1fr}.rlpp .pbtn{justify-self:start}.rlsee .sbtn{flex:1 1 45%}#vabar{border-radius:16px;gap:6px;width:calc(100vw - 24px)}}
</style>`);
})();
