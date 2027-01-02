/* ===== Parent login (دخول ولي الأمر) =====
   A parent logs in with the mobile number saved by the school and a code, then chooses a password (address: /#parent).
   Parents have their own login key (sg_par). It never opens a student or staff page. Closed until the admin opens it.
   The admin makes the codes in School roles, Parents. Keep this script before roles.js. */
(()=>{
if(!window.HOSTED)return;
const ar=s=>`<span class="ar" dir="rtl">${s}</span>`,KEY="sg_par";
const G={tok:null,d:null,open:false,mob:"",code:"",tab:"home",kid:0,at:0};
const digits=s=>String(s||"").replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c));
const mob=s=>{let d=digits(s).replace(/\D/g,"").replace(/^00/,"");if(/^05\d{8}$/.test(d))d="966"+d.slice(1);else if(/^5\d{8}$/.test(d))d="966"+d;else if(/^96605\d{8}$/.test(d))d="966"+d.slice(4);return d;};
const showMob=m=>m?(m.startsWith("966")?"0"+m.slice(3):"+"+m):"";
const pwOk=p=>/^[\x21-\x7E]{8,64}$/.test(p)&&/[A-Za-z]/.test(p)&&/[0-9]/.test(p);
const NET="Can't connect. Check the internet and try again. · تعذر الاتصال، حاول مرة أخرى",BAD="The mobile number, or the code or password, is not right. After 5 wrong tries, wait 15 minutes. · البيانات غير صحيحة. بعد 5 محاولات انتظر 15 دقيقة",WEAK="Use at least 8 English letters and numbers together. · 8 خانات على الأقل، حروف إنجليزية وأرقام",OFF="Parent login is not open yet. · دخول أولياء الأمور غير متاح بعد",DIFF="The two passwords are different. · كلمتا المرور غير متطابقتين";
const signed=()=>!!HS.token||!!CAL.user;
const save=t=>{G.tok=t;try{t?sessionStorage.setItem(KEY,t):sessionStorage.removeItem(KEY);}catch(_){}};

/* ---------- the child's page: also used by School roles, See as parent ---------- */
const ST={none:["No excuse yet","لا يوجد عذر"],waiting:["Excuse sent, waiting for the school","تم إرسال العذر وهو قيد المراجعة"],accepted:["Excused","عذر مقبول"],refused:["Excuse not accepted","لم يُقبل العذر"]};
const D=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d);};
const dEn=s=>D(s).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),dAr=s=>D(s).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
/* marks: the grade book's own sums, used for one child at a time */
const SEM={"Semester 1":"الفصل الدراسي الأول","Semester 2":"الفصل الدراسي الثاني","Semester 3":"الفصل الدراسي الثالث"};
function book(b){const was=GB.data;let R,p;GB.data={cols:b.cols||[],labels:{qavg:"Quiz Average",tavg:"Chapter Test Average",total:"Total",...(b.labels||{})},marks:{k:b.m||{}}};try{R=gbColumns().map(c=>({...c,v:c.get("k")}));p=gbSoFar("k");}finally{GB.data=was;}
  const z=p==null?null:gbBand(p),pc=(v,m)=>v==null?"–":Math.round(v/m*100)+"%";
  return `<section class="parmk"><h4>${esc(b.sem)} ${ar(SEM[b.sem]||"")}</h4>${p==null?"":`<dl class="rlnum"><div><dt>So far ${ar("النسبة حتى الآن")}</dt><dd>${Math.round(p*100)}%</dd></div><div><dt>Level ${ar("المستوى")}</dt><dd class="parlv">${z[2]} ${ar(z[3])}</dd></div></dl>
   <table><thead><tr><th scope="col">Assessment ${ar("التقييم")}</th><th scope="col">Mark ${ar("الدرجة")}</th><th scope="col">%</th></tr></thead><tbody>${R.map(c=>`<tr class="${c.calc?"c":""}"><th scope="row"><bdi>${esc(c.label)}</bdi> ${ar(GB_AR[c.type])}${/^\d{4}-\d\d-\d\d$/.test(c.date||"")?`<small>${D(c.date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</small>`:""}</th><td dir="ltr">${c.v==null?"–":`<b>${gbR(c.v)}</b> / ${+c.max}`}</td><td>${c.type==="total"?"":pc(c.v,c.max)}</td></tr>`).join("")}</tbody></table>
   <p class="parhint">A dash means there is no mark yet. “So far” counts only the marks entered. ${ar("الشرطة تعني أن الدرجة لم تُرصد بعد. النسبة تُحسب من الدرجات المرصودة فقط.")}</p>`}
   ${b.note?`<p class="parnote"><b>Teacher's note ${ar("ملاحظة المعلم")}</b><span dir="auto">${esc(b.note)}</span></p>`:""}</section>`;}
const marks=L=>`<h3>Marks ${ar("الدرجات")}</h3>${L?.length?L.map(book).join(""):`<p>No marks are shown yet. ${ar("لا توجد درجات معروضة حتى الآن.")}</p>`}`;
const kid=k=>{const L=k.abs||[],n=f=>L.filter(f).length,ab=a=>a.kind!=="late";
  return `<div class="panel"><h2 dir="auto">${esc(k.n)}</h2><p dir="auto">${esc(k.g)}</p><dl class="rlnum">${[[n(ab),"Days absent","أيام الغياب"],[n(a=>ab(a)&&a.status==="accepted"),"Excused","بعذر"],[n(a=>ab(a)&&a.status!=="accepted"),"Not excused","بدون عذر"],[n(a=>!ab(a)),"Days late","أيام التأخر"]].map(x=>`<div><dt>${x[1]} ${ar(x[2])}</dt><dd>${x[0]}</dd></div>`).join("")}</dl>
   ${marks(k.marks)}
   <h3>Attendance record ${ar("سجل الحضور")}</h3>${L.length?`<ul class="rlab">${L.map(a=>`<li><b>${dEn(a.day)} ${ar(dAr(a.day))}</b><span>${ab(a)?`Absent ${ar("غائب")}`:`Late ${ar("متأخر")}`}</span><span>${ST[a.status][0]} ${ar(ST[a.status][1])}</span>${a.reply?`<small dir="auto">${esc(a.reply)}</small>`:""}${/^[0-9a-f]{32}$/.test(a.link||"")?`<a class="sbtn" href="/excuse#${a.link}" target="_blank" rel="noopener">Send an excuse ${ar("إرسال عذر")}</a>`:""}</li>`).join("")}</ul>`:`<p>No absence is recorded. ${ar("لا يوجد غياب مسجل.")}</p>`}</div>`;};

/* ---------- login ---------- */
const view=()=>{let v=$("parview");if(v)return v;v=document.createElement("section");v.id="parview";$("login").after(v);return v;};
const enter=()=>{document.body.classList.remove("sgfront");document.body.classList.add("parmode");};
function leave(){document.body.classList.remove("parmode");view().innerHTML="";Object.assign(G,{d:null,code:"",tab:"home",kid:0});if(/^#parent$/.test(location.hash))history.replaceState(null,"",location.pathname+location.search);scrollTo(0,0);}
const fld=(id,en,a,x)=>`<label for="${id}"><span>${en}</span>${ar(a)}</label><input id="${id}" ${x}>`;
function form(h,hAr,body,btn,go){const v=view();v.innerHTML=`<div class="card fade parcard"><h2>${h} ${ar(hAr)}</h2><form id="parf" novalidate>${body}<p id="parerr" role="alert"></p><button class="main" type="submit" id="pargo">${btn}</button></form><button type="button" class="parln" id="parback">← Student and teacher login ${ar("دخول الطلاب والمعلمين")}</button></div>`;
  $("parback").onclick=()=>{if(G.tok)home();else leave();};if(G.tok)$("parback").innerHTML=`← Back ${ar("رجوع")}`;
  $("parf").onsubmit=async e=>{e.preventDefault();const b=$("pargo"),E=$("parerr");E.textContent="";b.disabled=true;let m="";try{m=await go();}catch(x){m=/parent_expired/.test(x?.message||"")?(out(),""):NET;}if($("parerr")&&m)$("parerr").textContent=m;if(b.isConnected)b.disabled=false;};
  v.querySelector("input")?.focus({preventScroll:true});scrollTo(0,0);}
const msg=r=>r.error==="closed"?OFF:r.error==="weak"?WEAK:BAD;
function login(){enter();form("Parent login","دخول ولي الأمر",`${fld("parm","Mobile number","رقم الجوال",`type="tel" inputmode="tel" autocomplete="username" dir="ltr" maxlength="20" placeholder="05xxxxxxxx" value="${esc(showMob(G.mob))}"`)}${fld("parp","Code or password","الرمز أو كلمة المرور",'type="password" autocomplete="current-password" dir="ltr" maxlength="64"')}<p class="parhint">First time: use the code from the school. Forgot your password? Ask the school for a new code. ${ar("أول مرة: استخدم الرمز المرسل من المدرسة. نسيت كلمة المرور؟ اطلب رمزًا جديدًا من المدرسة.")}</p>`,`Log in · دخول`,async()=>{
  const m=mob($("parm").value),raw=$("parp").value.trim(),p=/^[\d٠-٩۰-۹\s]+$/.test(raw)?digits(raw).replace(/\s/g,""):raw;if(!/^[1-9]\d{7,14}$/.test(m)){$("parm").focus();return "Check the mobile number, for example 0512345678. · تحقق من رقم الجوال";}if(!p){$("parp").focus();return "Write the code or password. · اكتب الرمز أو كلمة المرور";}
  G.mob=m;const r=await hrpc("portal_par_login",{p_mobile:m,p_pass:p});if(r.error)return msg(r);if(r.first){G.code=p;first();return "";}save(r.token);await home();return "";});}
const two=`${fld("parn","New password","كلمة المرور الجديدة",'type="password" autocomplete="new-password" dir="ltr" maxlength="64"')}${fld("parn2","The same password again","أعد كتابة كلمة المرور",'type="password" autocomplete="new-password" dir="ltr" maxlength="64"')}<p class="parhint">${WEAK}</p>`;
const pair=()=>{const a=$("parn").value;return !pwOk(a)?WEAK:a!==$("parn2").value?DIFF:"";};
function first(){form("Choose your password","اختر كلمة المرور",two,"Save and open · حفظ ودخول",async()=>{const bad=pair();if(bad)return bad;const r=await hrpc("portal_par_first",{p_mobile:G.mob,p_code:G.code,p_new:$("parn").value});if(r.error)return msg(r);G.code="";save(r.token);await home();return "";});}
function change(){form("Change my password","تغيير كلمة المرور",fld("paro","Password now","كلمة المرور الحالية",'type="password" autocomplete="current-password" dir="ltr" maxlength="64"')+two,"Save · حفظ",async()=>{const bad=pair();if(bad)return bad;const r=await hrpc("portal_par_password",{p_token:G.tok,p_old:$("paro").value,p_new:$("parn").value});if(r.error)return msg(r);lxToast("Saved · تم الحفظ");await home();return "";});}
function out(){const t=G.tok;save(null);G.d=null;if(t)hrpc("portal_par_logout",{p_token:t}).catch(()=>{});login();}

/* ---------- the parent's home ---------- */
async function home(quiet){enter();const v=view();if(!quiet)v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;const t=G.tok;
  try{const d=await hrpc("portal_par_me",{p_token:t});if(G.tok!==t)return;G.d=d;G.at=Date.now();}
  catch(e){if(G.tok!==t)return;if(/parent_expired/.test(e?.message||"")){save(null);login();return;}if(quiet)return;v.innerHTML=`<div class="panel"><p>${NET}</p><button type="button" class="sbtn" id="parre">Try again ${ar("إعادة المحاولة")}</button></div>`;$("parre").onclick=()=>home();return;}
  if(quiet&&$("parf"))return;draw();}
function draw(){const K=G.d.kids||[],v=view();if(G.kid>=K.length)G.kid=0;
  v.innerHTML=`<div class="card tbar"><div><h2>My children ${ar("أبنائي")}</h2><div class="cls">Welcome${G.d.n?`, <bdi>${esc(G.d.n)}</bdi>`:""} ${ar("أهلًا بك")}</div></div><div class="parbtns"><button type="button" class="sbtn" id="parpw">Change password ${ar("تغيير كلمة المرور")}</button><button type="button" class="out" id="parout">Log out ${ar("خروج")}</button></div></div>
   ${K.length>1?`<div class="partabs" role="tablist" aria-label="Children">${K.map((k,i)=>`<button type="button" role="tab" class="sbtn${i===G.kid?" on":""}" aria-selected="${i===G.kid}" data-kd="${i}" dir="auto">${esc(k.n)}</button>`).join("")}</div>`:""}
   ${K.length?kid(K[G.kid]):`<div class="panel"><p>No child is linked to this mobile number now. Please contact the school. ${ar("لا يوجد طالب مرتبط بهذا الرقم حاليًا. يرجى التواصل مع المدرسة.")}</p></div>`}`;
  $("parpw").onclick=change;$("parout").onclick=out;v.querySelectorAll("[data-kd]").forEach(b=>b.onclick=()=>{G.kid=+b.dataset.kd;draw();});}
/* coming back from the excuse page shows the new answer */
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&G.tok&&G.d&&document.body.classList.contains("parmode")&&Date.now()-G.at>3000)home(true);});

/* ---------- entry ---------- */
function entry(){let b=$("parbtn");if(!b){b=document.createElement("button");b.type="button";b.id="parbtn";b.innerHTML=`Parents: log in here ${ar("دخول أولياء الأمور")}`;b.onclick=login;$("login").after(b);}b.hidden=!G.open||signed();}
{const sh=show;show=function(){document.body.classList.remove("parmode");const r=sh.apply(this,arguments);if($("parbtn"))$("parbtn").hidden=true;return r;};}
{const lo=logout;logout=function(){const r=lo.apply(this,arguments);A.C=null;A.L=null;ask();return r;};}
const ask=()=>hrpc("portal_par_open",{}).then(o=>{G.open=o===true;entry();}).catch(()=>{});
addEventListener("hashchange",()=>{if(location.hash==="#parent"&&!signed()&&!document.body.classList.contains("parmode"))G.tok?home():login();});
(()=>{let t=null,s=null;try{t=sessionStorage.getItem(KEY);s=sessionStorage.getItem("bio_tok");}catch(_){}if(s)return;ask();if(t){G.tok=t;home();}else if(location.hash==="#parent")login();})();

/* ---------- the admin: codes (School roles, Parents) ---------- */
const A={L:null,g:null,C:null,busy:false};
const AS={none:["No mobile number","لا يوجد رقم"],new:["No code yet","لم يُنشأ رمز"],code:["Code made, not used yet","الرمز لم يُستخدم"],old:["Code ended","انتهى الرمز"],on:["Can log in","الحساب مفعّل"]};
const link=()=>`${location.origin}/#parent`;
const text=c=>`السلام عليكم ورحمة الله وبركاته\nولي أمر: ${(c.kids||[]).join("، ")}\nيمكنكم متابعة الحضور والأعذار من هذا الرابط:\n${link()}\nرقم الجوال: ${showMob(c.m)}\nالرمز: ${c.code}\nالرمز صالح 7 أيام، ويُستخدم مرة واحدة لاختيار كلمة المرور. لا تشاركوه مع أحد.\n\nDear parent, follow your child's attendance with the link above. Log in with your mobile number and this code: ${c.code}. It works for 7 days. Please do not share it.`;
const when=s=>new Date(s).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
async function admin(W){if(!A.L){W.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;const id=CAL.uid;try{A.L=await admApi("par_admin")||[];}catch(_){if(CAL.uid!==id||!W.isConnected)return;W.innerHTML=`<div class="panel"><p>Could not load the parents. Check the internet and try again.</p><button type="button" class="sbtn" id="pare">Try again</button></div>`;$("pare").onclick=()=>admin(W);return;}if(CAL.uid!==id||!W.isConnected)return;}
  const C=[...new Set(A.L.map(s=>s.g).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));if(!C.includes(A.g))A.g=C[0]||null;
  const L=A.L.filter(s=>s.g===A.g),need=L.filter(s=>s.st==="new"||s.st==="old"),has=A.L.filter(s=>s.pm).length,on=SITE.parentlogin===true;
  W.innerHTML=`<div class="panel"><h3>Parent login ${ar("دخول أولياء الأمور")}</h3><label class="parck"><input type="checkbox" id="paron"${on?" checked":""}> <span>Parents can log in</span></label><p>${on?"The login page shows a button for parents.":"Closed. Parents cannot log in, and the login page does not show their button."} A parent sees only their own children: attendance, excuses, and the marks of each grade book where you ticked “Parents can see these marks”.</p></div>
   ${A.C?`<div class="panel" id="parnew"><h3>New codes ${ar("الرموز الجديدة")}</h3><p><b>These codes are shown only now.</b> Send each one before you leave this page. A lost code can be replaced with a new one.</p>${A.C.some(c=>c.code)?`<button type="button" class="sbtn" id="parx">Save for Excel</button>`:""}<ul class="parls">${A.C.map((c,i)=>`<li><div><b dir="auto">${esc(c.n||(c.kids||[]).join("، "))}</b><small dir="auto">${esc((c.kids||[]).join("، "))} · <bdi dir="ltr">${esc(showMob(c.m))}</bdi></small></div>${c.code?`<code dir="ltr">${c.code.slice(0,4)} ${c.code.slice(4)}</code><div class="paracts"><button type="button" class="sbtn" data-wa="${i}">WhatsApp</button><button type="button" class="sbtn" data-cp="${i}">Copy message</button></div>`:`<span>Already has a password. The child is now linked.</span>`}</li>`).join("")}</ul></div>`:""}
   <div class="panel"><p><b>${has} of ${A.L.length}</b> students have a parent's mobile number. ${has<A.L.length?`<button type="button" class="sbtn" id="parad">Add mobile numbers</button>`:""}</p>
   <div class="partop"><label>Class ${ar("الصف")}<select id="parg">${C.map(g=>`<option${g===A.g?" selected":""}>${esc(g)}</option>`).join("")}</select></label><button type="button" class="pbtn" id="parall"${need.length?"":" disabled"}>Make codes for this class (${need.length})</button></div><p id="parae" role="alert"></p>
   <ul class="parls">${L.map(s=>`<li><div><b dir="auto">${esc(s.n)}</b><small dir="auto">${s.pm?`${esc(s.pn||"Parent")} · <bdi dir="ltr">${esc(showMob(s.pm))}</bdi>`:"Parent's number is missing"}</small></div><span>${AS[s.st][0]} ${ar(AS[s.st][1])}${s.st==="on"&&s.last?`<small>Last login ${when(s.last)}</small>`:""}${s.st==="code"?`<small>Until ${when(s.until)}</small>`:""}</span>${s.pm?`<div class="paracts"><button type="button" class="sbtn" data-mk="${esc(s.id)}" aria-label="${s.st==="new"?"Make a code":"New code"} for ${esc(s.n)}">${s.st==="new"?"Make a code":"New code"}</button>${s.st==="new"?"":`<button type="button" class="sbtn" data-stop="${esc(s.pm)}" aria-label="Stop access for the parent of ${esc(s.n)}">Stop access</button>`}</div>`:""}</li>`).join("")}</ul></div>`;
  const fail=e=>{A.busy=false;if($("parae")){$("parae").textContent="Not saved. Check the internet and try again.";$("parae").scrollIntoView({block:"center"});}};
  const make=async(ids,reset)=>{if(A.busy)return;A.busy=true;W.querySelectorAll("[data-mk],#parall").forEach(b=>b.disabled=true);const got=[];let bad=false;
    try{while(ids.length)got.push(...await admApi("par_codes",{p_students:ids.splice(0,20),p_reset:reset}));}catch(_){bad=true;}
    const M=new Map([...(A.C||[]),...got].map(c=>[c.m,c]));if(got.length){A.C=[...got.map(c=>M.get(c.m)),...(A.C||[]).filter(c=>!got.some(x=>x.m===c.m))].filter((c,i,Q)=>Q.findIndex(x=>x.m===c.m)===i);A.L=null;}
    A.busy=false;if(!W.isConnected)return;await admin(W);if(bad)fail();else $("parnew")?.scrollIntoView({block:"start"});};
  $("paron").onchange=async e=>{const v=e.target.checked,site={...SITE,parentlogin:v};e.target.disabled=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;G.open=v;lxToast(v?"Parents can log in now":"Parent login is closed");}catch(_){fail();lxToast("Not saved. Check the internet and try again.",true);}if(W.isConnected)admin(W);};
  $("parg").onchange=e=>{A.g=e.target.value;admin(W);};$("parall").onclick=()=>make(need.map(s=>s.id),false);
  if($("parad"))$("parad").onclick=async()=>{await openAbsence();document.querySelector('[data-abt="par"]')?.click();};
  W.querySelectorAll("[data-mk]").forEach(b=>b.onclick=()=>{const s=L.find(x=>x.id===b.dataset.mk);if(s.st==="on"&&!confirm("This parent already has a password. Make a new code? The old password works until the code is used."))return;make([s.id],true);});
  W.querySelectorAll("[data-stop]").forEach(b=>b.onclick=async()=>{const m=b.dataset.stop,k=A.L.filter(s=>s.pm===m).map(s=>s.n).join(", ");if(!confirm(`Stop this parent's access to ${k}?\nYou can make a new code later.`))return;b.disabled=true;try{await admApi("par_stop",{p_mobile:m});A.L=null;if(A.C){A.C=A.C.filter(c=>c.m!==m);if(!A.C.length)A.C=null;}lxToast("Access stopped");if(W.isConnected)admin(W);}catch(_){fail();b.disabled=false;}});
  W.querySelectorAll("[data-wa]").forEach(b=>b.onclick=()=>{const c=A.C[+b.dataset.wa];window.open(`https://wa.me/${c.m}?text=${encodeURIComponent(text(c))}`,"_blank","noopener");});
  W.querySelectorAll("[data-cp]").forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(text(A.C[+b.dataset.cp]));lxToast("Message copied");}catch(_){lxToast("Could not copy. Use WhatsApp, or write the code by hand.",true);}});
  if($("parx"))$("parx").onclick=()=>{const q=x=>{x=String(x??"");if(/^[=+\-@\t]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`;},l=document.createElement("a");l.href=URL.createObjectURL(new Blob(["\ufeff"+[["Parent","Children","Mobile","Code","Link"],...A.C.filter(c=>c.code).map(c=>[c.n,(c.kids||[]).join("، "),showMob(c.m),c.code,link()])].map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv"}));l.download="parent-codes.csv";l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000);};}
window.PAR={kid,admin,reset:()=>{A.L=null;A.C=null;}};

document.head.insertAdjacentHTML("beforeend",`<style>
#parview{display:none;width:100%;max-width:1060px}body.parmode #parview{display:block}body.parmode :is(#login,#parbtn,#home,#teach,#mwfloat,#sidenav,#navhist,#pgfs,#nffab,#front){display:none!important}
#parview *{letter-spacing:0}#parview .panel{margin-top:14px}#parbtn{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;width:100%;max-width:440px;min-height:48px;align-items:center;margin:14px auto 0;padding:8px 16px;border-radius:10px;border:1px solid color-mix(in srgb,currentColor 45%,transparent);background:none;color:inherit;font:inherit;font-weight:600;cursor:pointer}#parbtn:hover{border-color:currentColor}#parbtn[hidden],#login[style*="none"]~#parbtn{display:none}
.parcard{max-width:460px;margin-inline:auto}.parcard h2{margin:0 0 14px}.parcard label{display:flex;justify-content:space-between;margin:14px 0 6px}.parcard input{width:100%;min-height:48px;padding:10px 12px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:16px}.parcard ::placeholder{color:#5b6b76;opacity:1}.parcard .main{margin-top:10px}.parcard .main:disabled{opacity:.6}
.parhint{font-size:14px;line-height:1.6;margin:10px 0}.parhint .ar,#parview .panel p .ar{display:block}#parerr{font-weight:700;line-height:1.6;margin:10px 0}#parerr:empty,#parae:empty{display:none}#parae{font-weight:700}
.parln{background:none;border:0;color:inherit;font:inherit;font-size:14.5px;text-decoration:underline;text-underline-offset:4px;min-height:44px;margin-top:10px;cursor:pointer}.parbtns,.partabs,.paracts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#parview .out{margin:0}#parview :is(.sbtn,.out){min-height:44px}.partabs{margin-top:14px}
#parview .rlab li>a{flex:none;display:inline-flex;align-items:center;gap:8px;text-decoration:none}.rlab li b .ar{font-weight:400;display:inline-block}
.parmk{margin:0 0 20px}.parmk h4{margin:14px 0 8px;font-size:17px}.parmk .parlv{font-size:20px}.parmk table{width:100%;max-width:720px;border-collapse:collapse;font-size:16px}.parmk :is(th,td){padding:10px 8px;text-align:start;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);font-weight:400;color:inherit;background:none}.parmk thead th{font-weight:600;font-size:14px;border-top:0}.parmk :is(td,thead th:not(:first-child)){text-align:center;white-space:nowrap}.parmk tr.c :is(th,td){font-weight:700}.parmk th small{display:block;font-size:14px;font-weight:400}.parnote{display:grid;gap:4px;padding:12px 14px;border:1px solid color-mix(in srgb,currentColor 30%,transparent);border-radius:10px}.parnote span[dir=auto]{white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:700px){.parmk tbody th .ar{display:block;width:fit-content;font-size:14px;line-height:1.5}.parmk :is(th,td){padding:8px 6px}}
.parls{list-style:none;margin:12px 0 0;padding:0}.parls li{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:8px 16px;align-items:center;padding:12px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.parls b{font-size:16px}.parls small{display:block;font-size:14px}.parls code{font:700 22px/1.3 ui-monospace,Consolas,monospace;letter-spacing:1px!important}
.partop{display:flex;flex-wrap:wrap;gap:12px;align-items:end}#rlview .partop label{display:grid;gap:4px;margin:0;font-size:14px;font-weight:600;flex:0 1 240px}.partop select{width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}#rlview .parck{display:flex;justify-content:flex-start;align-items:center;gap:10px;min-height:44px;margin:0;font-size:16px}.parck input{width:22px;height:22px;flex:none;margin:0}
@media(max-width:700px){.parls li{grid-template-columns:1fr}}
</style>`);
})();
