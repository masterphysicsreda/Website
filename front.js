/* ===== Public front page (واجهة الموقع) =====
   Three pages before login: Welcome, About the school, News and contact. Only the admin sees them (after login)
   until the admin switches them on. Sections without text stay hidden.
   The admin writes everything on the "Front Page" page (#frontedit). */
(()=>{
if(!window.HOSTED)return;
const F={d:null,draft:null,lang:null,prev:false,ok:false,page:"home"};
const CK="sg_front",LK="sg_front_lang";
const DEF={name:"Science Gate",nameAr:"بوابة العلوم",head:"Learn science step by step",headAr:"تعلّم العلوم خطوة بخطوة",
  lead:"Lessons, practice tests and weekly plans for our students, in one place.",leadAr:"دروس واختبارات تدريبية وخطط أسبوعية لطلابنا في مكان واحد."};
try{F.d=JSON.parse(localStorage.getItem(CK)||"null");}catch(_){}
try{F.lang=localStorage.getItem(LK);}catch(_){}
if(!["ar","en"].includes(F.lang))F.lang=/^ar/i.test(navigator.language||"")?"ar":"en";
const T=(en,ar)=>F.lang==="ar"?ar:en;
const pick=(d,k)=>{const a=String(d[k+"Ar"]||"").trim(),e=String(d[k]||"").trim();return F.lang==="ar"?a||e:e||a;};
const web=u=>{try{const x=new URL(String(u||"").trim());return x.protocol==="https:"?x.href:"";}catch(_){return "";}};
const photo=p=>/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p||"")?p:"";
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const okDay=s=>/^\d{4}-\d\d-\d\d$/.test(s||"");
const day=(s,o)=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString(F.lang==="ar"?"ar-SA-u-ca-gregory-nu-latn":"en-GB",o);};
const long=s=>day(s,{day:"numeric",month:"long",year:"numeric"});
const txt=s=>esc(s).replace(/\n/g,"<br>");
const signedIn=()=>!!(HS.token||CAL.user);

/* subjects the website already teaches */
const SUB=[["Bi","Biology","الأحياء"],["Ch","Chemistry","الكيمياء"],["Ph","Physics","الفيزياء"],["Ma","Mathematics","الرياضيات"]];
const SERV=[["Courses and lessons","المقررات والدروس","Interactive lessons with explanations, activities and questions.","دروس تفاعلية فيها شرح وأنشطة وأسئلة."],
  ["Weekly plan","الخطة الأسبوعية","Each week's lessons, activities and homework, ticked when they are done.","دروس الأسبوع وأنشطته وواجباته، مع علامة عند الإنجاز."],
  ["SAAT preparation","الاستعداد للتحصيلي","Grade 12 practice in biology, chemistry, physics and mathematics.","تدريب الصف الثالث الثانوي في الأحياء والكيمياء والفيزياء والرياضيات."],
  ["Mawhiba","موهبة","Practice for students preparing for Mawhiba.","تدريب للطلاب المستعدين لموهبة.","/mawhiba/#student"]];

function html(d){
  const g=(k)=>pick({...DEF,...Object.fromEntries(Object.entries(d).filter(([,v])=>v!==""&&v!=null))},k);
  const today=iso(new Date()),news=(d.news||[]).filter(n=>n.t),dates=(d.dates||[]).filter(x=>x.t&&okDay(x.d)&&(okDay(x.e)?x.e:x.d)>=today).sort((a,b)=>a.d.localeCompare(b.d));
  const about=pick(d,"about"),life=pick(d,"life"),adm=pick(d,"adm"),c=d.contact||{},hasC=["addr","phone","email","hours"].some(k=>String(c[k]||"").trim())||web(c.map);
  const hasN=!!(news.length||dates.length||hasC),nav=[["home",T("Welcome","الرئيسية")],["about",T("About the school","عن المدرسة")],...(hasN||F.prev?[["news",hasC&&!(news.length||dates.length)?T("Contact","تواصل معنا"):hasC||F.prev?T("News and contact","الأخبار والتواصل"):T("News","الأخبار")]]:[])];
  if(!nav.some(n=>n[0]===F.page))F.page="home";const pg=F.page,top=(h,b)=>`<div class="frtop"><h1>${h}</h1>${b?`<p>${b}</p>`:""}</div>`;
  const ph=photo(d.photo),sec=(id,h,b)=>`<section class="frs" id="fr-${id}" tabindex="-1"><h2>${h}</h2><div>${b}</div></section>`;
  const tel=String(c.phone||"").replace(/[^\d+]/g,""),mail=/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c.email||"")?c.email:"";
  const nd=(news,dates)=>`<div class="frnd">${news.length?`<div>${news.map(n=>`<article><h3 dir="auto">${esc(n.t)}</h3>${okDay(n.d)?`<time datetime="${n.d}">${long(n.d)}</time>`:""}${n.b?`<p dir="auto">${txt(n.b)}</p>`:""}</article>`).join("")}</div>`:""}${dates.length?`<ul class="frdt">${dates.map(x=>`<li><time datetime="${x.d}"><b>${day(x.d,{day:"numeric"})}</b>${day(x.d,{month:"short"})}</time><span dir="auto">${esc(x.t)}${okDay(x.e)&&x.e>x.d?`<small>${T("until","حتى")} ${long(x.e)}</small>`:""}</span></li>`).join("")}</ul>`:""}</div>`;
  return `<header class="frh"><a class="frlogo" href="#" data-go="home"><img src="/img/sg-logo-sm.png" alt="" width="52" height="46"><b>${esc(g("name"))}</b></a>
    <nav aria-label="${T("Front pages","صفحات الموقع")}">${nav.map(n=>`<a href="#" data-go="${n[0]}"${n[0]===pg?' aria-current="page"':""}>${n[1]}</a>`).join("")}</nav>
    <div class="frhb"><button type="button" class="frlang" data-frl lang="${T("ar","en")}">${T("العربية","English")}</button><button type="button" class="frbtn" data-login="login">${T("Log in","دخول")}</button></div></header>
  ${pg==="home"?`<div class="frhero${ph?" ph":""}"><div><h1>${esc(g("head"))}</h1><p>${txt(g("lead"))}</p><div class="frcta"><button type="button" class="frbtn big" data-login="login">${T("Log in","دخول")}</button>${adm?`<button type="button" class="frbtn2" data-go="about" data-at="adm">${T("Apply for admission","التقديم للقبول")}</button>`:`<button type="button" class="frbtn2" data-login="reg">${T("Create a student account","إنشاء حساب طالب")}</button>`}</div></div>
    ${ph?`<img class="frph" src="${ph}" alt="${esc(g("name"))}">`:`<ul class="frel" aria-label="${T("Subjects","المواد")}">${SUB.map(s=>`<li><b aria-hidden="true" dir="ltr">${s[0]}</b><span>${T(s[1],s[2])}</span></li>`).join("")}</ul>`}</div>
  <section class="frin" id="fr-login" tabindex="-1"><h2>${T("Choose how you log in","اختر طريقة الدخول")}</h2><div class="frrole">
    <article><h3>${T("Student","الطالب")}</h3><p>${T("Open your courses, weekly plan and tests.","افتح مقرراتك وخطتك الأسبوعية واختباراتك.")}</p><button type="button" class="frbtn" data-login="login">${T("Student login","دخول الطالب")}</button><button type="button" class="frlk" data-login="reg">${T("New student? Create an account","طالب جديد؟ أنشئ حسابًا")}</button></article>
    <article><h3>${T("Teacher","المعلم")}</h3><p>${T("Build lessons, assign work and follow your classes.","أعدّ الدروس وكلّف الطلاب وتابع فصولك.")}</p><button type="button" class="frbtn" data-login="login">${T("Teacher login","دخول المعلم")}</button><button type="button" class="frlk" data-login="staff">${T("First time? Use your ID and PIN","أول مرة؟ استخدم رقم الهوية والرقم السري")}</button></article>
    <article><h3>${T("Parent","ولي الأمر")}</h3><p>${T("No account needed. If your child is absent, the school sends you a private link to write or upload the excuse.","لا تحتاج إلى حساب. عند غياب ابنك أو ابنتك ترسل لك المدرسة رابطًا خاصًا لكتابة العذر أو إرفاقه.")}</p></article>
    <article><h3>${T("Administration","الإدارة")}</h3><p>${T("Manage accounts, courses and absence.","إدارة الحسابات والمقررات والغياب.")}</p><button type="button" class="frbtn" data-login="login">${T("Admin login","دخول الإدارة")}</button></article></div></section>
  ${news.length||dates.length?sec("late",T("Latest","آخر الأخبار"),`${nd(news.slice(0,2),dates.slice(0,3))}<button type="button" class="frlk" data-go="news">${T("All news and dates","كل الأخبار والمواعيد")}</button>`):""}`:""}
  ${pg==="about"?`${top(T("About the school","عن المدرسة"),esc(g("name")))}
  ${about?sec("about",T("About us","من نحن"),`<p dir="auto">${txt(about)}</p>`):""}
  ${sec("serv",T("Services","الخدمات"),`<dl class="frsv">${SERV.map(s=>`<div><dt>${s[4]?`<a href="${s[4]}">${T(s[0],s[1])}</a>`:T(s[0],s[1])}</dt><dd>${T(s[2],s[3])}</dd></div>`).join("")}</dl>`)}
  ${adm?sec("adm",T("Admissions","القبول"),`<p dir="auto">${txt(adm)}</p>${web(d.admLink)?`<a class="frbtn" href="${esc(web(d.admLink))}" target="_blank" rel="noopener">${T("Open the application form","افتح نموذج التقديم")}</a>`:""}`):""}
  ${life?sec("life",T("Campus life","الحياة المدرسية"),`<p dir="auto">${txt(life)}</p>`):""}`:""}
  ${pg==="news"?`${top(nav.find(n=>n[0]==="news")[1],"")}${F.prev&&!hasN?`<p class="frempty">${T("Nothing is written here yet. Add news, dates or contact details, and they appear on this page.","لا يوجد محتوى بعد. أضف الأخبار أو المواعيد أو بيانات التواصل لتظهر هنا.")}</p>`:""}
  ${news.length||dates.length?sec("news",T("News and dates","الأخبار والمواعيد"),nd(news,dates)):""}
  ${hasC?sec("contact",T("Contact","تواصل معنا"),`<dl class="frct">${c.addr?`<div><dt>${T("Address","العنوان")}</dt><dd dir="auto">${txt(c.addr)}</dd></div>`:""}${tel?`<div><dt>${T("Phone","الهاتف")}</dt><dd><a href="tel:${tel}" dir="ltr">${esc(c.phone)}</a></dd></div>`:""}${mail?`<div><dt>${T("Email","البريد")}</dt><dd><a href="mailto:${esc(mail)}" dir="ltr">${esc(mail)}</a></dd></div>`:""}${c.hours?`<div><dt>${T("Hours","ساعات العمل")}</dt><dd dir="auto">${txt(c.hours)}</dd></div>`:""}${web(c.map)?`<div><dt>${T("Map","الخريطة")}</dt><dd><a href="${esc(web(c.map))}" target="_blank" rel="noopener">${T("Open the map","افتح الخريطة")}</a></dd></div>`:""}</dl>`):""}`:""}
  <footer class="frf"><b>${esc(g("name"))}</b><span>${new Date().getFullYear()}</span></footer>`;}

function paint(d){let v=$("front");if(!v){v=document.createElement("div");v.id="front";document.querySelector("main.wrap").before(v);}
  v.lang=F.lang;v.dir=F.lang==="ar"?"rtl":"ltr";v.innerHTML=(F.prev?`<div class="frprev" dir="ltr"><span>${d.on?"Preview. Save your changes to show them to visitors.":"Only you can see these pages. Visitors still see the login page."}</span><button type="button" id="frback">Back to editing</button></div>`:"")+html(d);
  v.querySelectorAll("[data-go]").forEach(a=>a.onclick=e=>{e.preventDefault();go(d,a.dataset.go,a.dataset.at);});
  v.querySelector("[data-frl]").onclick=()=>{F.lang=F.lang==="ar"?"en":"ar";try{localStorage.setItem(LK,F.lang);}catch(_){}paint(d);v.querySelector("[data-frl]").focus();};
  v.querySelectorAll("[data-login]").forEach(b=>b.onclick=()=>{if(F.prev){lxToast("This is only a preview. Visitors go to the login page from here.");return;}toLogin(b.dataset.login);});
  if(F.prev)$("frback").onclick=()=>{F.prev=false;hide();drawEdit();};}
/* each page is a step for the browser's back button */
function go(d,page,at){if(page!==F.page){F.page=page;try{history.pushState({fr:page},"");}catch(_){}paint(d);}const t=at&&$("fr-"+at);if(t){t.focus({preventScroll:true});t.scrollIntoView({block:"start"});}else{scrollTo(0,0);const h=$("front").querySelector("h1");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}}
addEventListener("popstate",e=>{if(!document.body.classList.contains("sgfront"))return;const d=F.prev?F.draft:F.d;if(!d)return;F.page=e.state?.fr||"home";paint(d);scrollTo(0,0);});
const hide=()=>{document.body.classList.remove("sgfront");const v=$("front");if(v)v.innerHTML="";};
const open=()=>{if(!F.d?.on||signedIn())return false;F.prev=false;F.page="home";paint(F.d);document.body.classList.add("sgfront");homeBtn();scrollTo(0,0);return true;};
function toLogin(m){hide();AC.mode=m;acDraw();homeBtn();scrollTo(0,0);const i=document.querySelector("#f input:not([type=checkbox])");if(i)i.focus({preventScroll:true});}
/* a way back from the login box to the front page */
function homeBtn(){let b=$("frhome");if(!F.d?.on){if(b)b.remove();return;}if(!b){b=document.createElement("button");b.type="button";b.id="frhome";b.innerHTML=`← Front page · <span class="ar">الصفحة الرئيسية</span>`;b.onclick=()=>open();$("login").prepend(b);}}

/* ---------- start, login, logout ---------- */
const typed=()=>[...document.querySelectorAll("#f input:not([type=checkbox])")].some(i=>i.value);
const free=()=>!signedIn()&&!location.hash;
let tok=null;try{tok=sessionStorage.getItem("bio_tok");}catch(_){}
if(!tok&&free())open();
(async()=>{let d;try{d=await hrpc("portal_front",{});}catch(_){return;}
  F.d=d&&d.on?d:null;try{F.d?localStorage.setItem(CK,JSON.stringify(F.d)):localStorage.removeItem(CK);}catch(_){}
  for(let i=0;i<60&&HS.token&&!CAL.user;i++)await new Promise(r=>setTimeout(r,300));
  if(signedIn())return;const on=document.body.classList.contains("sgfront");
  if(!F.d){if(on)hide();homeBtn();return;}
  if(on){const y=scrollY;paint(F.d);scrollTo(0,y);}else if(free()&&!typed()&&!$("frhome"))open();homeBtn();})();
{const s=show;show=function(){F.prev=false;hide();return s.apply(this,arguments);};}
{const lo=logout;logout=function(){const r=lo.apply(this,arguments);F.draft=null;F.ok=false;F.prev=false;const v=$("frview");if(v){v.style.display="none";v.innerHTML="";}if(!open())hide();return r;};}

/* ---------- the admin's editing page ---------- */
const view=()=>{let v=$("frview");if(v)return v;v=document.createElement("section");v.id="frview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const two=(k,en,ar,area)=>{const d=F.draft,t=(key,l,dir)=>`<label>${l}${area?`<textarea rows="4" dir="${dir}" data-k="${key}" maxlength="3000">${esc(d[key]||"")}</textarea>`:`<input dir="${dir}" data-k="${key}" maxlength="160" value="${esc(d[key]||"")}" placeholder="${esc(DEF[key]||"")}">`}</label>`;return t(k,en+" (English)","ltr")+t(k+"Ar",ar+" (عربي)","rtl");};
const grp=(t,ar,b,o)=>`<details class="frg"${o?" open":""}><summary>${t} <span class="ar">${ar}</span></summary><div class="frgb">${b}</div></details>`;
function drawEdit(){const v=view(),d=F.draft,c=d.contact,op=[...v.querySelectorAll("details")].map(x=>x.open),O=(i,x)=>op.length?op[i]:x;
  v.innerHTML=`<div class="card tbar fade"><div><h2>Front Page <span class="ar">واجهة الموقع</span></h2><div class="cls">Three pages before the login page</div></div><button class="out" id="frout" style="margin-top:0">← Dashboard</button></div>
  <div class="panel" id="frbody"><p class="frst"><b>${F.saved?"Visitors see these pages now.":"Only you can see these pages now."}</b> ${F.saved?"They open before the login page.":"Everyone else still gets the login page."}</p><div class="frrow">${[["home","Welcome","الرئيسية"],["about","About the school","عن المدرسة"],["news","News and contact","الأخبار والتواصل"]].map(x=>`<button type="button" class="pbtn" data-see="${x[0]}">See ${x[1]} <span class="ar">${x[2]}</span></button>`).join("")}</div><label class="frck"><input type="checkbox" id="fron"${d.on?" checked":""}> <span><b>Show the three pages to visitors</b><br>When this is off, visitors see the login page as they do now. Press Save after you change it.</span></label>
  ${grp("Name and welcome","الاسم والترحيب",two("name","School or website name","الاسم")+two("head","Main headline","العنوان الرئيسي")+two("lead","Short text under the headline","نص قصير",1)+`<div class="frw"><b>Photo of the school (optional)</b><div class="frrow">${photo(d.photo)?`<img src="${d.photo}" alt="Chosen photo" class="frth">`:""}<label class="sbtn frfile">Choose a photo<input type="file" id="frpic" accept="image/*"></label>${d.photo?`<button type="button" class="sbtn" id="frpx">Remove photo</button>`:""}</div><small>Without a photo, the page shows the four subjects.</small></div>`,O(0,true))}
  ${grp("News","الأخبار",`<div class="frw">${d.news.map((n,i)=>`<div class="frit"><label>Title<input dir="auto" maxlength="160" data-l="news.${i}.t" value="${esc(n.t||"")}"></label><label>Date<input type="date" data-l="news.${i}.d" value="${esc(n.d||"")}"></label><label class="frw">Text<textarea rows="2" dir="auto" maxlength="2000" data-l="news.${i}.b">${esc(n.b||"")}</textarea></label><button type="button" class="sbtn" data-rm="news.${i}">Remove this news</button></div>`).join("")}<button type="button" class="sbtn" data-add="news">+ Add news</button></div>`,O(1))}
  ${grp("Holidays and events","الإجازات والفعاليات",`<div class="frw">${d.dates.map((n,i)=>`<div class="frit"><label>Name<input dir="auto" maxlength="160" data-l="dates.${i}.t" value="${esc(n.t||"")}"></label><label>From<input type="date" data-l="dates.${i}.d" value="${esc(n.d||"")}"></label><label>To (optional)<input type="date" data-l="dates.${i}.e" value="${esc(n.e||"")}"></label><button type="button" class="sbtn" data-rm="dates.${i}">Remove this date</button></div>`).join("")}<button type="button" class="sbtn" data-add="dates">+ Add a date</button><small>A date disappears from the page by itself after it ends.</small></div>`,O(2))}
  ${grp("About us, admissions, campus life","من نحن، القبول، الحياة المدرسية",two("about","About us","من نحن",1)+two("adm","Admissions","القبول",1)+`<label class="frw">Link to the application form (optional)<input dir="ltr" type="url" data-k="admLink" value="${esc(d.admLink||"")}" placeholder="https://"></label>`+two("life","Campus life","الحياة المدرسية",1),O(3))}
  ${grp("Contact","تواصل معنا",[["addr","Address","auto"],["phone","Phone","ltr"],["email","Email","ltr"],["hours","Working hours","auto"],["map","Map link","ltr"]].map(([k,l,dir])=>`<label>${l}<input dir="${dir}" maxlength="400" data-c="${k}" value="${esc(c[k]||"")}"></label>`).join(""),O(4))}
  <p class="frnote">A part you leave empty does not appear on the pages.</p><p id="frerr" role="alert"></p><div class="frrow"><button type="button" class="pbtn" id="frsave">Save</button></div></div>`;
  $("frout").onclick=()=>goHome();$("fron").onchange=e=>{d.on=e.target.checked;};
  v.querySelectorAll("[data-k]").forEach(i=>i.oninput=()=>{d[i.dataset.k]=i.value;});v.querySelectorAll("[data-c]").forEach(i=>i.oninput=()=>{c[i.dataset.c]=i.value;});
  v.querySelectorAll("[data-l]").forEach(i=>i.oninput=()=>{const [l,n,k]=i.dataset.l.split(".");d[l][+n][k]=i.value;});
  const re=()=>{const y=scrollY;drawEdit();scrollTo(0,y);};
  v.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{const l=b.dataset.add;if(d[l].length>=30){lxToast("30 is the most you can add.",true);return;}l==="news"?d.news.unshift({t:"",d:iso(new Date()),b:""}):d.dates.push({t:"",d:"",e:""});re();const a=v.querySelectorAll(`[data-l^="${l}."][data-l$=".t"]`);a[l==="news"?0:a.length-1]?.focus();});
  v.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>{const [l,n]=b.dataset.rm.split(".");d[l].splice(+n,1);re();});
  $("frpic").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{d.photo=await shrink(f);re();}catch(_){lxToast("This photo could not be opened. Try a JPG or PNG photo.",true);}};
  if($("frpx"))$("frpx").onclick=()=>{d.photo="";re();};
  v.querySelectorAll("[data-see]").forEach(b=>b.onclick=()=>{if(!check()){$("frerr").scrollIntoView({block:"center"});return;}F.prev=true;F.page=b.dataset.see;paint(d);document.body.classList.add("sgfront");scrollTo(0,0);});
  $("frsave").onclick=async()=>{if(!check())return;const b=$("frsave");b.disabled=true;
    try{await admApi("front_save",{p_front:d});F.d=d.on?JSON.parse(JSON.stringify(d)):null;try{F.d?localStorage.setItem(CK,JSON.stringify(F.d)):localStorage.removeItem(CK);}catch(_){}F.saved=!!d.on;lxToast(d.on?"Saved. Visitors see the three pages now.":"Saved. Only you can see the three pages.");re();}
    catch(_){$("frerr").textContent="Not saved. Check the internet and try again.";}b.disabled=false;};}
function check(){const d=F.draft,c=d.contact,e=$("frerr");let m="";
  if(d.admLink&&!web(d.admLink))m="The application form link must start with https://";else if(c.map&&!web(c.map))m="The map link must start with https://";
  else if(c.email&&!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(c.email))m="Check the contact email.";
  else if(d.dates.some(x=>x.t&&!okDay(x.d)))m="Choose a day for each holiday or event.";else if(d.dates.some(x=>okDay(x.e)&&x.e<x.d))m="An event cannot end before it starts.";
  e.textContent=m;return !m;}
async function shrink(f){const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();let w=1400,q=.82;
  for(let n=0;n<7;n++){const s=Math.min(1,w/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);const r=c.toDataURL("image/jpeg",q);if(r.length<480000)return r;w*=.8;q-=.05;}throw 0;}finally{URL.revokeObjectURL(u);}}
async function openEdit(){if(!isAdmin())return;hideAllViews();const v=view();v.style.display="block";scrollTo(0,0);const who=CAL.uid;
  if(!F.ok){v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;let d;try{d=await admApi("front_get")||{};}catch(_){if(CAL.uid===who)v.innerHTML=`<div class="panel"><p>Could not open the front page. Check the internet and try again.</p><button type="button" class="sbtn" id="frre">Try again</button></div>`;if($("frre"))$("frre").onclick=openEdit;return;}
    if(CAL.uid!==who)return;F.saved=!!d.on;F.draft={...d,news:[...(d.news||[])],dates:[...(d.dates||[])],contact:{...(d.contact||{})}};F.ok=true;v.innerHTML="";}
  if(v.style.display!=="none")drawEdit();}
VIEWS.frview="#frontedit";const off=()=>{const v=$("frview");if(v)v.style.display="none";};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#frontedit"){if(isAdmin())openEdit();else goHome();return;}return ng.apply(this,arguments);};}
META["Front Page"]={c:"#2f7f86",ar:"واجهة الموقع",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 13h6M7 16h4"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Front Page"])SK_KEY["Front Page"]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!=="#frontedit");if(box.id==="tiles"&&isAdmin())links=[...links,["Front Page","#frontedit"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#frontedit"]').forEach(a=>{if(a._fr)return;a._fr=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openEdit();},true);const g=a.querySelector(".go");if(g)g.textContent="Three pages before login →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#front{display:none;--fb:#000510;--fi:#fff;--fm:#b9c4c6;--fa:#99e39e;--fo:#000510;--fl:rgba(216,219,219,.18);--fc:#12202a;position:relative;z-index:2;min-height:100vh;color:var(--fi);background:linear-gradient(200deg,#1d4a41 0,#0a1f24 340px,#000510 820px);font-size:17px;line-height:1.65;text-align:start}
html[data-theme=light] #front{--fb:#fff;--fi:#0b1420;--fm:#4a5863;--fa:#1f6b57;--fo:#fff;--fl:#cddad5;--fc:#fff;background:linear-gradient(200deg,#cdeedd 0,#eef6f2 340px,#f8faf9 820px)}
body.sgfront #front{display:block}body.sgfront :is(main.wrap,#themesw,#mwfloat,#sidenav,#navhist,#pgfs,#nffab){display:none!important}
#front *{letter-spacing:0}#front :is(h1,h2,h3,p,dl,dd,ul){margin:0;padding:0}#front :is(h1,h2,h3){color:var(--fi);text-align:start}#front p{color:var(--fm)}
#front>*{max-width:1180px;margin-inline:auto;padding-inline:clamp(18px,4vw,40px)}
#front :is(a,button):focus-visible{outline:3px solid var(--fa);outline-offset:3px}#front [tabindex="-1"]:focus{outline:none}
.frh{display:flex;align-items:center;gap:12px 24px;padding-block:16px;flex-wrap:wrap}.frlogo{display:flex;align-items:center;gap:10px;color:var(--fi);text-decoration:none;font-size:20px}.frlogo img{width:52px;height:46px;object-fit:contain}
.frh nav{display:flex;flex-wrap:wrap;gap:2px;margin-inline:auto}.frh nav a{color:var(--fi);text-decoration:none;font-size:16px;padding:10px 12px;border-radius:8px}.frh nav a:hover{color:var(--fa)}
.frhb{display:flex;gap:8px;align-items:center}#front .frlang{background:none;border:0;color:var(--fi);font-size:16px;min-height:44px;padding:0 12px;cursor:pointer}
#front .frbtn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:8px 22px;border:0;border-radius:8px;background:var(--fa);color:var(--fo);font-size:16px;font-weight:600;cursor:pointer;text-decoration:none;text-align:center}#front .frbtn:hover{filter:brightness(1.08)}#front .frbtn.big{min-height:54px;font-size:18px;padding-inline:34px}
#front .frbtn2{min-height:54px;padding:8px 24px;border-radius:8px;border:1px solid var(--fa);background:none;color:var(--fi);font-size:17px;cursor:pointer}#front .frlk{background:none;border:0;color:var(--fa);font-size:15px;min-height:44px;padding:4px 0;cursor:pointer;text-align:start;text-decoration:underline;text-underline-offset:4px}
.frhero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:32px clamp(28px,5vw,72px);align-items:center;padding-block:clamp(40px,8vh,96px) clamp(48px,9vh,104px)}
#front .frhero h1{font-size:clamp(38px,5.8vw,68px);line-height:1.12;text-wrap:balance}#front[dir=rtl] .frhero h1{line-height:1.35}#front .frhero p{font-size:19px;max-width:34em;margin-top:18px}.frcta{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.frph{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px}
#front .frel{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:10px}.frel li{display:flex;flex-direction:column;justify-content:space-between;gap:20px;min-height:148px;padding:16px 18px;border:1px solid var(--fl);border-radius:6px;background:color-mix(in srgb,var(--fc) 62%,transparent)}.frel b{font-size:48px;font-weight:500;line-height:1;color:var(--fa)}.frel span{font-size:17px}
.frin{padding-block:8px 64px}#front h2{font-size:30px;font-weight:500;line-height:1.35}.frrole{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:22px;border:1px solid var(--fl);border-radius:14px;background:var(--fc);overflow:hidden}
.frrole article{display:grid;grid-row:span 4;grid-template-rows:subgrid;align-content:start;gap:10px;padding:24px 22px;border-inline-start:1px solid var(--fl)}.frrole article:first-child{border:0}#front .frrole h3{font-size:22px}#front .frrole p{font-size:16px}#front [dir=auto]{text-align:left}#front[dir=rtl] [dir=auto]{text-align:right}
.frs{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px 40px;padding-block:52px;position:relative}.frs::before{content:"";position:absolute;inset-block-start:0;inset-inline:clamp(18px,4vw,40px);border-top:1px solid var(--fl)}#front .frs>div>p{max-width:65ch}.frs .frbtn{margin-top:20px}
.frnd{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:32px 44px}.frnd article+article{margin-top:26px}#front .frnd h3{font-size:20px}.frnd article time{font-size:15px;color:var(--fa)}
#front .frdt{list-style:none}.frdt li{display:flex;gap:18px;align-items:center;padding:12px 0;border-top:1px solid var(--fl)}.frdt li:first-child{border:0;padding-top:0}.frdt time{display:grid;text-align:center;min-width:64px;font-size:15px;color:var(--fm)}.frdt time b{font-size:30px;line-height:1.1;color:var(--fa);font-weight:500}.frdt small{display:block;color:var(--fm);font-size:15px}
.frsv{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:28px 44px}#front :is(.frsv,.frct) dt{font-size:19px;font-weight:600;color:var(--fi)}#front :is(.frsv,.frct) dd{color:var(--fm)}#front dl a{color:var(--fa);text-underline-offset:4px;overflow-wrap:anywhere}.frct{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:24px 40px}
.frtop{padding-block:clamp(28px,6vh,64px) 36px}#front .frtop h1{font-size:clamp(34px,4.600vw,54px);line-height:1.3;text-wrap:balance}#front .frtop p{font-size:19px;margin-top:8px}#front h1:focus{outline:none}.frempty{padding-block:20px 60px}#front .frh nav [aria-current]{color:var(--fa);font-weight:600;text-decoration:underline;text-underline-offset:8px;text-decoration-thickness:2px}.frs .frlk{margin-top:18px}.frst{margin:0 0 12px}
.frf{display:flex;justify-content:space-between;gap:12px;padding-block:28px 36px;color:var(--fm)}
.frprev{position:sticky;top:0;z-index:5;max-width:none!important;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:center;padding-block:8px;background:#ffe08a;color:#241a00;font-size:15px}#front .frprev button{min-height:40px;padding:0 16px;border:0;border-radius:8px;background:#241a00;color:#fff;cursor:pointer;font-size:15px}
#frhome{display:block;background:none;border:0;color:inherit;font-size:15px;min-height:44px;padding:0;margin:-8px 0 8px;cursor:pointer}#frhome:hover{text-decoration:underline}
@media(max-width:980px){.frrole{grid-template-columns:1fr 1fr}.frrole article:nth-child(odd){border-inline-start:0}.frrole article:nth-child(n+3){border-top:1px solid var(--fl)}.frh nav{order:3;width:100%;margin:0}}
@media(max-width:760px){.frhero,.frs{grid-template-columns:minmax(0,1fr)}.frhero{padding-block:28px 48px}.frh{padding-block:10px}.frh nav{flex-wrap:nowrap;overflow-x:auto}.frh nav a{white-space:nowrap}.frh nav a:first-child{padding-inline-start:0}.frhb{margin-inline-start:auto}.frlogo{font-size:18px}.frlogo img{width:42px;height:38px}.frel li{min-height:112px}.frel b{font-size:38px}.frs{padding-block:38px}}
@media(max-width:520px){.frrole{grid-template-columns:1fr}.frrole article{border-inline-start:0;grid-row:auto;grid-template-rows:none}.frrole article+article{border-top:1px solid var(--fl)}.frcta>*{flex:1 1 100%}#front .frhb .frbtn{padding-inline:16px}}
#frview{width:100%;max-width:1000px}#frview *{letter-spacing:0}.frck{display:flex;justify-content:flex-start;gap:12px;align-items:flex-start;margin:0 0 16px;font-size:16px}.frck input{width:22px;height:22px;flex:none;margin-top:3px}
.frg{border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.frg summary{cursor:pointer;font-weight:700;font-size:17px;padding:14px 0}.frgb,.frit{display:grid;grid-template-columns:1fr 1fr;gap:14px}.frgb{padding:2px 0 20px}.frw{grid-column:1/-1}.frit{padding:0 0 16px;margin-bottom:16px;border-bottom:1px dashed color-mix(in srgb,currentColor 25%,transparent)}.frit>button{justify-self:start;align-self:end}
#frbody label:not(.frck,.frfile){display:grid;grid-template-columns:minmax(0,1fr);align-content:start;justify-content:stretch;gap:5px;margin:0;font-size:14px;font-weight:600}#frbody :is(input:not([type=checkbox],[type=file]),textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}
.frrow{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0}.frfile{position:relative;display:inline-flex;align-items:center;min-height:44px;cursor:pointer}.frfile input{position:absolute;inset:0;opacity:0;cursor:pointer}.frth{width:150px;aspect-ratio:4/3;object-fit:cover;border-radius:8px}#frbody .sbtn{min-height:44px}#frerr{font-weight:700;min-height:1.4em;margin:6px 0}.frnote{margin:14px 0 0}#frbody small{font-size:14px}
@media(max-width:640px){.frgb,.frit{grid-template-columns:1fr}}
</style>`);
window.openFrontEdit=openEdit;
})();
