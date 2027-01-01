/* ===== Absence (الغياب) =====
   Daily absence per class, a ready message to the parent (WhatsApp, SMS or email on this device),
   and the parent's excuse, written or uploaded on /excuse. Admin only, until the admin opens it to teachers. */
(()=>{
const A={tab:"day",day:null,g:null,S:[],L:[],from:null,to:null,ok:false,edit:null,imp:null,q:""};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const back=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d);};
const D=s=>{const [y,m,d]=String(s).split("-").map(Number);return new Date(y,m-1,d);};
const dEn=s=>D(s).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const dAr=s=>D(s).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const can=()=>!!window.HOSTED&&(isAdmin()||(CAL.user?.t&&SITE.absteach===true));
const REASON={sick:"Sick · مرض",appointment:"Medical appointment · موعد طبي",family:"Family reason · ظرف عائلي",travel:"Travel · سفر",other:"Other · سبب آخر"};
const ST={none:["No excuse yet","لا يوجد عذر"],waiting:["Excuse to review","عذر بانتظار المراجعة"],accepted:["Excused","عذر مقبول"],refused:["Excuse not accepted","عذر غير مقبول"]};
const VIA={whatsapp:"WhatsApp",sms:"SMS",email:"Email",copy:"Copied"};
const MSG="السلام عليكم ورحمة الله وبركاته\nولي أمر الطالب/ة: {name}\nنفيدكم بـ{kind} عن المدرسة يوم {day}.\nنأمل كتابة العذر أو إرفاق ما يثبته من هذا الرابط:\n{link}\nإدارة المدرسة\n\nDear parent, {name} was {kind_en} on {day_en}. Please write or upload the excuse using the link above.";
const ar=s=>`<span class="ar">${s}</span>`;
const view=()=>{let v=$("absview");if(v)return v;v=document.createElement("section");v.id="absview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const stu=id=>A.S.find(x=>x.id===id);
/* Saudi numbers are typed as 05…; WhatsApp needs 9665… */
const digits=s=>String(s||"").replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[۰-۹]/g,c=>"۰۱۲۳۴۵۶۷۸۹".indexOf(c)).replace(/\D/g,"");
const mob=s=>{let d=digits(s).replace(/^00/,"");if(/^05\d{8}$/.test(d))d="966"+d.slice(1);else if(/^5\d{8}$/.test(d))d="966"+d;else if(/^96605\d{8}$/.test(d))d="966"+d.slice(4);return d;};
const mobOk=d=>!d||(/^[1-9]\d{7,14}$/.test(d)&&!(d.startsWith("966")&&d.length!==12));
const mailOk=e=>!e||/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(e);
const showMob=m=>m?(m.startsWith("966")?"0"+m.slice(3):"+"+m):"";
const linkOf=a=>`${location.origin}/excuse#${a.link}`;
const text=a=>{const s=stu(a.s),late=a.kind==="late",M={name:s?.n||"",kind:late?"تأخّر الطالب/ة":"تغيّب الطالب/ة",kind_en:late?"late":"absent",day:dAr(a.day),day_en:dEn(a.day),link:linkOf(a)};
  let t=String(SITE.absmsg||MSG);if(!t.includes("{link}"))t+="\n{link}";return t.replace(/\{(name|kind_en|kind|day_en|day|link)\}/g,(_,k)=>M[k]);};
const err=e=>{const m=String(e?.message||e);return /has_excuse/.test(m)?"The parent already sent an excuse for this day, so it cannot be removed.":/bad_day/.test(m)?"Choose today or an earlier day.":/not_allowed/.test(m)?"You do not have permission for this.":/bad_contact/.test(m)?"Check the mobile number and email.":"Not saved. Check the internet and try again.";};
const classes=()=>[...new Set(A.S.map(s=>s.g).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"en",{numeric:true}));
const chip=a=>`<span class="abst ${a.status}">${ST[a.status][0]}</span>`;
const sentTx=a=>a.sent?.length?a.sent.slice(-3).map(x=>`${VIA[x.v]||x.v} ${x.v==="copy"?"":"opened "}${new Date(x.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}`).join(" · "):"No message yet";

async function load(){
  const [s,l]=await Promise.all([admApi("abs_students"),admApi("abs_list",{p_from:A.from<A.day?A.from:A.day,p_to:A.to>A.day?A.to:A.day})]);
  A.S=s||[];A.L=l||[];A.ok=true;if(!classes().includes(A.g))A.g=classes()[0]||null;}
const reload=async()=>{try{await load();}catch(e){lxToast("Could not load. Check the internet and try again.",true);}draw();};

function draw(){
  const v=view(),wait=A.L.filter(a=>a.status==="waiting").length;
  const tabs=[["day","Today's absence","الغياب اليومي"],["ex","Excuses"+(wait?` (${wait})`:""),"الأعذار"],["rec","Record","السجل"],["rep","Reports","التقارير"],["par","Parents","أولياء الأمور"],...(isAdmin()?[["set","Message","نص الرسالة"]]:[])].filter(t=>SITE.absview!==true||t[0]==="rep");if(SITE.absview===true)A.tab="rep";
  v.innerHTML=`<div class="card tbar fade" style="max-width:none"><div><h2>Absence <span class="ar" style="font-size:.7em">· الغياب</span></h2><div class="psub">${SITE.absview===true?"Attendance reports for the whole school":"Mark who is absent, message the parent, and read the excuse"}</div></div><div class="arow"><button class="out" id="absback">← Dashboard</button></div></div>
   <div class="abtabs" role="tablist">${tabs.map(([k,e,a])=>`<button type="button" class="sbtn${A.tab===k?" on":""}" role="tab" aria-selected="${A.tab===k}" data-abt="${k}">${e} ${ar(a)}</button>`).join("")}</div><div class="panel" id="absbody"></div>`;
  $("absback").onclick=()=>goHome();v.querySelectorAll("[data-abt]").forEach(b=>b.onclick=()=>{A.tab=b.dataset.abt;A.edit=null;A.imp=null;A.q="";P.one=null;if(A.tab==="rep")P.L=null;draw();});
  const B=$("absbody");if(!A.ok){B.innerHTML=`<p>Could not load the students. <button class="sbtn" id="absre">Try again</button></p>`;$("absre").onclick=reload;return;}
  ({day:drawDay,ex:drawEx,rec:drawRec,rep:drawRep,par:drawPar,set:drawSet})[A.tab](B);}

/* ---------- today ---------- */
function acts(a){const s=stu(a.s)||{};return `<div class="abact">
  <button class="sbtn" data-via="whatsapp" data-a="${a.id}"${s.pm?"":" disabled"}>WhatsApp</button><button class="sbtn" data-via="sms" data-a="${a.id}"${s.pm?"":" disabled"}>SMS</button><button class="sbtn" data-via="email" data-a="${a.id}"${s.pe?"":" disabled"}>Email</button><button class="sbtn" data-via="copy" data-a="${a.id}">Copy message</button>
  ${s.pm||s.pe?"":`<button class="sbtn abadd" data-par="${esc(a.s)}">+ Parent's number or email</button>`}</div>
  <div class="abmeta">${chip(a)} <span>${esc(sentTx(a))}</span></div>`;}
function drawDay(B){
  const L=A.S.filter(s=>s.g===A.g),R=Object.fromEntries(A.L.filter(a=>a.day===A.day).map(a=>[a.s,a])),n=k=>L.filter(s=>R[s.id]?.kind===k).length;
  B.innerHTML=`<div class="abtop"><label>Class · الصف<select id="abg">${classes().map(g=>`<option${g===A.g?" selected":""}>${esc(g)}</option>`).join("")}</select></label><label>Day · اليوم<input type="date" id="abd" value="${A.day}" max="${iso(new Date())}"></label><div class="absum"><b>${dEn(A.day)}</b><span>${L.length} students · ${n("absent")} absent · ${n("late")} late</span></div></div>
   ${L.length?"":"<p>No students in this class.</p>"}<div>${L.map(s=>{const a=R[s.id];return `<div class="abrow${a?" is":""}"><div class="abn"><b>${esc(s.n)}</b></div><div class="abseg" role="group" aria-label="${esc(s.n)}">${[["","Present","حاضر"],["absent","Absent","غائب"],["late","Late","متأخر"]].map(([k,e,r])=>`<button type="button" data-k="${k}" data-s="${esc(s.id)}" aria-pressed="${(a?.kind||"")===k}">${e} ${ar(r)}</button>`).join("")}</div>${a?acts(a):""}</div>`;}).join("")}</div>`;
  $("abg").onchange=e=>{A.g=e.target.value;draw();};
  $("abd").onchange=e=>{if(!e.target.value)return;if(e.target.value>iso(new Date())){lxToast("Choose today or an earlier day.",true);e.target.value=A.day;return;}A.day=e.target.value;reload();};
  B.querySelectorAll("[data-k]").forEach(b=>b.onclick=async()=>{
    const s=b.dataset.s,k=b.dataset.k,a=R[s];if((a?.kind||"")===k)return;
    if(!k&&a?.sent?.length&&!confirm("A message was already opened for this parent. Mark the student present and close the excuse link?"))return;
    b.closest(".abseg").querySelectorAll("button").forEach(x=>x.disabled=true);
    try{const r=await admApi("abs_mark",{p_student:s,p_day:A.day,p_kind:k||null});A.L=A.L.filter(x=>!(x.s===s&&x.day===A.day));if(k&&r)A.L.push(r);}catch(e){lxToast(err(e),true);}
    const y=scrollY;draw();scrollTo(0,y);});
  wireActs(B);}
function wireActs(B){
  B.querySelectorAll("[data-par]").forEach(b=>b.onclick=()=>{A.tab="par";A.edit=b.dataset.par;A.q=stu(b.dataset.par)?.n||"";draw();});
  B.querySelectorAll("[data-via]").forEach(b=>b.onclick=async()=>{
    const a=A.L.find(x=>x.id==b.dataset.a),s=stu(a.s),v=b.dataset.via,t=text(a),e=encodeURIComponent(t);
    if(v==="copy"){try{await navigator.clipboard.writeText(t);lxToast("Message copied");}catch(_){prompt("Copy this message",t);}}
    else{const u=v==="whatsapp"?`https://wa.me/${s.pm}?text=${e}`:v==="sms"?`sms:+${s.pm}?&body=${e}`:`mailto:${s.pe}?subject=${encodeURIComponent((a.kind==="late"?"تأخر":"غياب")+" · "+s.n+" · "+a.day)}&body=${e.replace(/%0A/g,"%0D%0A")}`;
      if(v==="whatsapp")window.open(u,"_blank","noopener");else{const l=document.createElement("a");l.href=u;l.click();}}
    try{a.sent=await admApi("abs_sent",{p_id:a.id,p_via:v})||a.sent;}catch(_){}
    const y=scrollY;draw();scrollTo(0,y);});}

/* ---------- excuses ---------- */
function drawEx(B){
  const L=A.L.filter(a=>a.at).sort((x,y)=>(y.status==="waiting")-(x.status==="waiting")||String(y.at).localeCompare(x.at));
  B.innerHTML=L.length?L.map(a=>{const s=stu(a.s)||{n:"?",g:""};return `<article class="abex"><div class="abexh"><b>${esc(s.n)}</b><span>${esc(s.g)} · ${dEn(a.day)} · ${a.kind==="late"?"late":"absent"}</span>${chip(a)}</div>
    <p><b>${REASON[a.reason]||""}</b></p>${a.text?`<p class="abtx" dir="auto">${esc(a.text)}</p>`:""}<p class="abmeta">Sent by <b dir="auto">${esc(a.by)}</b> · ${new Date(a.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</p>
    ${a.fn?`<button class="sbtn" data-file="${a.id}">📎 <span dir="auto">${esc(a.fn)}</span></button><div data-fbox="${a.id}"></div>`:""}
    <div class="abrev"><input dir="auto" maxlength="500" data-rep="${a.id}" placeholder="Reply to the parent (optional) · رد لولي الأمر" value="${esc(a.reply||"")}"><button class="pbtn" data-rev="1" data-a="${a.id}">Accept · قبول</button><button class="sbtn" data-rev="" data-a="${a.id}">Do not accept · رفض</button></div></article>`;}).join(""):`<p>No excuses yet. They appear here when a parent opens the link in your message and sends one.</p>`;
  B.querySelectorAll("[data-rev]").forEach(b=>b.onclick=async()=>{const a=A.L.find(x=>x.id==b.dataset.a),rep=B.querySelector(`[data-rep="${a.id}"]`).value.trim(),ok=!!b.dataset.rev;b.disabled=true;
    try{await admApi("abs_review",{p_id:a.id,p_ok:ok,p_reply:rep});a.status=ok?"accepted":"refused";a.reply=rep;lxToast(ok?"Excuse accepted":"Marked as not accepted. The parent can send another one with the same link.");}catch(e){lxToast(err(e),true);}draw();});
  B.querySelectorAll("[data-file]").forEach(b=>b.onclick=async()=>{const box=B.querySelector(`[data-fbox="${b.dataset.file}"]`);if(box.innerHTML){box.innerHTML="";return;}b.disabled=true;
    try{const f=await admApi("abs_file",{p_id:+b.dataset.file}),type=["image/jpeg","image/png","application/pdf"].includes(f.type)?f.type:"application/octet-stream",u=URL.createObjectURL(new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))],{type}));
      box.innerHTML=(type.startsWith("image/")?`<img class="abimg" alt="Attached excuse" src="${u}">`:"")+`<p><a href="${u}" ${type==="application/pdf"?'target="_blank" rel="noopener"':""} ${type.startsWith("image/")?`download="${esc(f.name)}"`:""}>${type==="application/pdf"?"Open the PDF":"Download"}</a></p>`;}catch(e){lxToast("Could not open the file. Try again.",true);}b.disabled=false;});}

/* ---------- record ---------- */
function recRows(){const m={};A.L.filter(a=>a.day>=A.from&&a.day<=A.to).forEach(a=>{const s=stu(a.s);if(!s||(A.rg&&s.g!==A.rg))return;const r=m[a.s]||(m[a.s]={s,ab:0,ex:0,late:0,days:[]});if(a.kind==="late")r.late++;else{r.ab++;if(a.status==="accepted")r.ex++;}r.days.push(a);});
  return Object.values(m).sort((x,y)=>(y.ab-y.ex)-(x.ab-x.ex)||y.ab-x.ab||x.s.n.localeCompare(y.s.n));}
function drawRec(B){const R=recRows();
  B.innerHTML=`<div class="abtop"><label>From · من<input type="date" id="abf" value="${A.from}"></label><label>To · إلى<input type="date" id="abto" value="${A.to}"></label><label>Class · الصف<select id="abrg"><option value="">All classes</option>${classes().map(g=>`<option${g===A.rg?" selected":""}>${esc(g)}</option>`).join("")}</select></label><button class="sbtn" id="abcsv"${R.length?"":" disabled"}>Save for Excel</button></div>
   ${R.length?`<div class="abscroll"><table class="abtbl"><thead><tr><th>Student</th><th>Class</th><th>Absent</th><th>Excused</th><th>Not excused</th><th>Late</th><th>Days</th></tr></thead><tbody>${R.map(r=>`<tr><td>${esc(r.s.n)}</td><td>${esc(r.s.g)}</td><td>${r.ab}</td><td>${r.ex}</td><td><b>${r.ab-r.ex}</b></td><td>${r.late}</td><td>${r.days.map(a=>D(a.day).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+(a.kind==="late"?" (late)":a.status==="accepted"?" ✓":"")).join(", ")}</td></tr>`).join("")}</tbody></table></div>`:"<p>No absence or lateness in these days.</p>"}`;
  const set=(k,id)=>$(id).onchange=e=>{if(e.target.value){A[k]=e.target.value;reload();}};set("from","abf");set("to","abto");$("abrg").onchange=e=>{A.rg=e.target.value;draw();};
  $("abcsv").onclick=()=>csv([["Student","Class","Absent","Excused","Not excused","Late","Days"],...R.map(r=>[r.s.n,r.s.g,r.ab,r.ex,r.ab-r.ex,r.late,r.days.map(a=>a.day+(a.kind==="late"?" late":"")).join(" ; ")])],`absence-${A.from}-to-${A.to}`);}
function csv(rows,name){const q=x=>{x=String(x);if(/^[=+\-@\t]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`;},l=document.createElement("a");
  l.href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv"}));l.download=name+".csv";l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000);}

/* ---------- reports: by student, class and month ----------
   School days are Sunday to Thursday without the holidays the admin adds (SITE.absoff), counted from the first
   day anything was recorded. A day without marks counts as everybody present. */
const P={k:"stu",p:"month",g:"",from:"",to:"",one:null,L:null};
const addD=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d);};
const ym=s=>s.slice(0,7),mName=m=>{const d=D(m+"-01");return [d.toLocaleDateString("en-GB",{month:"long",year:"numeric"}),d.toLocaleDateString("ar-SA-u-ca-gregory-nu-latn",{month:"long",year:"numeric"})];};
const offs=()=>(Array.isArray(SITE.absoff)?SITE.absoff:[]).filter(x=>x&&x.f&&x.t);
function period(){const t=iso(new Date()),y=+t.slice(0,4),m=t.slice(5,7);if(P.p==="month")return [t.slice(0,8)+"01",t];if(P.p==="last"){const e=addD(t.slice(0,8)+"01",-1);return [e.slice(0,8)+"01",e];}
  if(P.p==="year")return [`${m>="08"?y:y-1}-08-01`,t];return [P.from||t.slice(0,8)+"01",P.to||t];}
function calc(){let [f,t]=period();const now=iso(new Date());if(t>now)t=now;const all=P.L.filter(a=>stu(a.s)),first=all.reduce((m,a)=>a.day<m?a.day:m,now),asked=f;if(f<first)f=first;
  const rows=all.filter(a=>a.day>=f&&a.day<=t),marked=new Set(rows.map(a=>a.day)),O=offs(),days=[];for(let d=f,n=0;d<=t&&n<420;d=addD(d,1),n++){const w=D(d).getDay();if(marked.has(d)||(w<5&&!O.some(o=>d>=o.f&&d<=o.t)))days.push(d);}
  return {f,t,asked,first,rows,days};}
const sum=L=>{const r={ab:0,ex:0,no:0,late:0};L.forEach(a=>{if(a.kind==="late")r.late++;else{r.ab++;a.status==="accepted"?r.ex++:r.no++;}});return r;};
const pct=(ab,n)=>n?(Math.floor((1-ab/n)*1000)/10).toFixed(1).replace(/\.0$/,"")+"%":"–";
const HD={n:["Student","الطالب"],g:["Class","الصف"],m:["Month","الشهر"],c:["Students","الطلاب"],d:["School days","أيام الدراسة"],ab:["Absent","غياب"],ex:["Excused","بعذر"],no:["Not excused","بدون عذر"],late:["Late","تأخر"],p:["Attendance","نسبة الحضور"]};
function table(C){const S=A.S.filter(s=>!P.g||s.g===P.g),by=(L,k)=>{const m={};L.forEach(a=>(m[k(a)]??=[]).push(a));return m;},rows=C.rows.filter(a=>!P.g||stu(a.s).g===P.g);
  if(P.k==="stu"){const m=by(rows,a=>a.s);return {H:["n","g","ab","ex","no","late","p"],R:S.map(s=>{const t=sum(m[s.id]||[]);return {id:s.id,n:s.n,g:s.g,...t,p:pct(t.ab,C.days.length)};}).sort((a,b)=>b.ab-a.ab||b.late-a.late||a.g.localeCompare(b.g,"en",{numeric:true})||a.n.localeCompare(b.n))};}
  if(P.k==="cls"){const m=by(C.rows,a=>stu(a.s).g);return {H:["g","c","ab","ex","no","late","p"],R:classes().map(g=>{const c=A.S.filter(s=>s.g===g).length,t=sum(m[g]||[]);return {g,c,...t,p:pct(t.ab,c*C.days.length)};})};}
  const m=by(rows,a=>ym(a.day)),d=by(C.days.map(x=>({day:x})),a=>ym(a.day));return {H:["m","d","ab","ex","no","late","p"],R:Object.keys({...d,...m}).sort().map(k=>{const n=(d[k]||[]).length,t=sum(m[k]||[]);return {m:mName(k).join(" · "),d:n,...t,p:pct(t.ab,n*S.length)};})};}
const TT={stu:["Attendance by student","تقرير الحضور حسب الطالب"],cls:["Attendance by class","تقرير الحضور حسب الصف"],mon:["Attendance by month","تقرير الحضور حسب الشهر"]};
const span=C=>[`${dEn(C.f)} to ${dEn(C.t)}`,`من ${dAr(C.f)} إلى ${dAr(C.t)}`];
const head=()=>{const H=SITE.reqhead||{};return `<header><div><b>${esc(H.ar||BRAND.schoolAr)}</b><span dir="ltr">${esc(H.en||BRAND.school)}</span></div><img src="${H.logo==="sg"?"/img/sg-logo-sm.png":BRAND.logo}" alt=""></header>`;};
function printIt(h,name){$("abprint")?.remove();const p=document.createElement("div");p.id="abprint";p.innerHTML=`<article class="aba4" dir="rtl" lang="ar">${head()}${h}</article>`;document.body.append(p);document.body.classList.add("abprinting");
  const st=document.createElement("style");st.textContent="@media print{@page{size:A4;margin:14mm 16mm}}";p.append(st);const t=document.title;document.title=name;const done=()=>{document.body.classList.remove("abprinting");p.remove();document.title=t;removeEventListener("afterprint",done);};addEventListener("afterprint",done);
  Promise.all([...p.querySelectorAll("img")].map(i=>i.decode().catch(()=>{}))).then(()=>window.print());}
const cell=(k,r)=>k==="n"||k==="g"?`<td dir="auto">${esc(r[k])}</td>`:`<td>${k==="no"&&r[k]?`<b>${r[k]}</b>`:r[k]}</td>`;
function drawRep(B){
  if(!P.L){B.innerHTML="<p>Loading… جارٍ التحميل</p>";const id=CAL.uid;admApi("abs_list",{p_from:back(400),p_to:iso(new Date())}).then(l=>{if(CAL.uid!==id)return;P.L=l||[];if(A.tab==="rep")draw();}).catch(()=>{if(CAL.uid!==id||A.tab!=="rep")return;B.innerHTML=`<p>Could not load the reports. <button type="button" class="sbtn" id="abrr">Try again</button></p>`;$("abrr").onclick=()=>drawRep(B);});return;}
  const C=calc();if(P.one&&stu(P.one))return drawOne(B,C);P.one=null;const T=table(C),t=sum(C.rows.filter(a=>!P.g||P.k==="cls"||stu(a.s).g===P.g)),[pf,pt]=period(),O=offs();
  B.innerHTML=`<div class="abtabs abk">${[["stu","By student","حسب الطالب"],["cls","By class","حسب الصف"],["mon","By month","حسب الشهر"]].map(x=>`<button type="button" class="sbtn${P.k===x[0]?" on":""}" aria-pressed="${P.k===x[0]}" data-rk="${x[0]}">${x[1]} ${ar(x[2])}</button>`).join("")}</div>
   <div class="abtop"><label>Period · الفترة<select id="abrp">${[["month","This month"],["last","Last month"],["year","This school year"],["own","Choose the days"]].map(x=>`<option value="${x[0]}"${P.p===x[0]?" selected":""}>${x[1]}</option>`).join("")}</select></label>
   ${P.p==="own"?`<label>From · من<input type="date" id="abrf" value="${pf}" max="${iso(new Date())}"></label><label>To · إلى<input type="date" id="abrt" value="${pt}" max="${iso(new Date())}"></label>`:""}
   ${P.k==="cls"?"":`<label>Class · الصف<select id="abrc"><option value="">All classes</option>${classes().map(g=>`<option${g===P.g?" selected":""}>${esc(g)}</option>`).join("")}</select></label>`}
   <button type="button" class="sbtn" id="abrpr"${C.days.length?"":" disabled"}>Print or save as PDF</button><button type="button" class="sbtn" id="abrx"${C.days.length?"":" disabled"}>Save for Excel</button></div>
   ${C.days.length?`<p><b>${t.ab}</b> absent (${t.ex} excused, ${t.no} not excused) · <b>${t.late}</b> late · <b>${C.days.length}</b> school days</p>${C.asked<C.first?`<p class="abnt">Counted from ${dEn(C.first)}, the first day with a record.</p>`:""}
   <div class="abscroll"><table class="abtbl"><thead><tr>${T.H.map(h=>`<th scope="col">${HD[h][0]} ${ar(HD[h][1])}</th>`).join("")}</tr></thead><tbody>${T.R.map(r=>`<tr>${T.H.map(h=>h==="n"?`<td><button type="button" class="abone" data-one="${esc(r.id)}" dir="auto">${esc(r.n)}</button></td>`:cell(h,r)).join("")}</tr>`).join("")}</tbody></table></div>`:`<p>${P.L.length?"There are no recorded school days in this period yet.":"Nothing is recorded yet. Mark absence on the first tab, and the reports fill up by themselves."}</p>`}
   <details class="abimp abhol"${P.hol?" open":""}><summary>School holidays · الإجازات (${O.length})</summary><p>Friday and Saturday are never counted. ${isAdmin()?"Add the school holidays, so they are not counted as school days.":"The admin adds the school holidays."} A school day without any marks counts as everyone present.</p>
   ${O.map((o,i)=>`<div class="abho"><span>${dEn(o.f)}${o.t!==o.f?` to ${dEn(o.t)}`:""}</span>${isAdmin()?`<button type="button" class="sbtn" data-hx="${i}">Remove</button>`:""}</div>`).join("")}${isAdmin()?`<div class="abtop"><label>From · من<input type="date" id="abhf"></label><label>To · إلى<input type="date" id="abht"></label><button type="button" class="sbtn" id="abha">Add holiday</button></div>`:""}</details>`;
  B.querySelectorAll("[data-rk]").forEach(b=>b.onclick=()=>{P.k=b.dataset.rk;if(P.k==="mon"&&P.p!=="own")P.p="year";draw();});
  $("abrp").onchange=e=>{if(e.target.value==="own")[P.from,P.to]=period();P.p=e.target.value;draw();};if($("abrc"))$("abrc").onchange=e=>{P.g=e.target.value;draw();};
  ["abrf","abrt"].forEach(i=>{if($(i))$(i).onchange=e=>{if(!e.target.value)return;P[i==="abrf"?"from":"to"]=e.target.value;if(P.from>P.to)i==="abrf"?P.to=P.from:P.from=P.to;draw();};});
  B.querySelectorAll("[data-one]").forEach(b=>b.onclick=()=>{P.one=b.dataset.one;draw();scrollTo(0,0);});
  const cl=P.k!=="cls"&&P.g?P.g:"All classes";
  $("abrpr").onclick=()=>printIt(`<h1>${TT[P.k][1]}<small dir="ltr">${TT[P.k][0]}</small></h1><p>${span(C)[1]} · ${P.k!=="cls"&&P.g?`الصف: <bdi>${esc(P.g)}</bdi>`:"جميع الصفوف"} · أيام الدراسة: ${C.days.length}</p>
    <table><thead><tr>${T.H.map(h=>`<th>${HD[h][1]}<small>${HD[h][0]}</small></th>`).join("")}</tr></thead><tbody>${T.R.map(r=>`<tr>${T.H.map(h=>cell(h,r)).join("")}</tr>`).join("")}</tbody></table>
    <p>المجموع: غياب ${t.ab} (بعذر ${t.ex}، بدون عذر ${t.no}) · تأخر ${t.late}</p>`,`attendance-${P.k}-${C.f}-to-${C.t}`);
  $("abrx").onclick=()=>csv([[TT[P.k][0],cl,`${C.f} to ${C.t}`,`${C.days.length} school days`],T.H.map(h=>HD[h][0]),...T.R.map(r=>T.H.map(h=>r[h]))],`attendance-${P.k}-${C.f}-to-${C.t}`);
  const hs=async L=>{const site={...SITE,absoff:L};P.hol=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;lxToast("Saved");}catch(e){lxToast(err(e),true);}const y=scrollY;draw();scrollTo(0,y);};
  B.querySelector(".abhol").ontoggle=e=>{P.hol=e.target.open;};B.querySelectorAll("[data-hx]").forEach(b=>b.onclick=()=>hs(O.filter((_,i)=>i!==+b.dataset.hx)));
  if($("abha"))$("abha").onclick=()=>{const f=$("abhf").value,t=$("abht").value||f;if(!f){lxToast("Choose the first day of the holiday.",true);return;}if(t<f){lxToast("The last day cannot be before the first day.",true);return;}hs([...O,{f,t}].sort((a,b)=>a.f.localeCompare(b.f)));};}
/* one student: every absent or late day, ready to print for the parent */
function drawOne(B,C){const s=stu(P.one),L=C.rows.filter(a=>a.s===s.id).sort((a,b)=>a.day.localeCompare(b.day)),t=sum(L),p=pct(t.ab,C.days.length);
  const st=a=>a.kind==="late"&&a.status==="none"?["–","–"]:{none:["No excuse","بدون عذر"],waiting:["Excuse to review","عذر بانتظار المراجعة"],accepted:["Excused","عذر مقبول"],refused:["Excuse not accepted","عذر غير مقبول"]}[a.status],rs=a=>(REASON[a.reason]||" · ").split(" · ");
  B.innerHTML=`<div class="abrev"><button type="button" class="sbtn" id="abob">← All students</button><button type="button" class="sbtn" id="abop">Print or save as PDF</button></div><h3 class="abh" dir="auto">${esc(s.n)}</h3><p>${esc(s.g)} · ${span(C)[0]} · ${C.days.length} school days</p>
   <p>Attendance <b>${p}</b> · <b>${t.ab}</b> absent (${t.ex} excused, ${t.no} not excused) · <b>${t.late}</b> late</p>
   ${L.length?`<div class="abscroll"><table class="abtbl"><thead><tr><th>Day ${ar("اليوم")}</th><th>Absent or late ${ar("الحالة")}</th><th>Excuse ${ar("العذر")}</th><th>Reason ${ar("السبب")}</th></tr></thead><tbody>${L.map(a=>`<tr><td>${dEn(a.day)}</td><td>${a.kind==="late"?"Late":"Absent"}</td><td>${st(a)[0]}</td><td>${esc(rs(a)[0])}</td></tr>`).join("")}</tbody></table></div>`:"<p>No absence or lateness in this period.</p>"}`;
  $("abob").onclick=()=>{P.one=null;draw();};
  $("abop").onclick=()=>printIt(`<h1>تقرير حضور طالب<small dir="ltr">Student attendance report</small></h1><p>الطالب: <b><bdi>${esc(s.n)}</bdi></b> · الصف: <bdi>${esc(s.g)}</bdi></p><p>${span(C)[1]} · أيام الدراسة: ${C.days.length}</p>
    <p>نسبة الحضور: <b><bdi>${p}</bdi></b> · غياب: <b>${t.ab}</b> (بعذر ${t.ex}، بدون عذر ${t.no}) · تأخر: <b>${t.late}</b></p>
    ${L.length?`<table><thead><tr><th>اليوم</th><th>الحالة</th><th>العذر</th><th>السبب</th></tr></thead><tbody>${L.map(a=>`<tr><td>${dAr(a.day)}</td><td>${a.kind==="late"?"تأخر":"غياب"}</td><td>${st(a)[1]}</td><td>${esc(rs(a)[1]||"")}</td></tr>`).join("")}</tbody></table>`:"<p>لا يوجد غياب أو تأخر في هذه الفترة.</p>"}
    <section><div>إدارة المدرسة<i></i></div><div>ولي الأمر<i></i></div></section>`,`attendance-student-${C.f}-to-${C.t}`);}

/* ---------- parents ---------- */
const nk=s=>String(s||"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
function parse(tx){const by={};A.S.forEach(s=>[s.id,s.un,s.n].filter(Boolean).forEach(k=>{k=nk(k);by[k]=by[k]&&by[k]!==s?"dup":s;}));
  return tx.split(/\r?\n/).filter(l=>l.trim()).map(l=>{const c=l.split(/\t|;|,/).map(x=>x.trim().replace(/^"|"$/g,"")).filter(Boolean);let s=null,dup=false,m="",e="",n="",bad="";
    c.forEach(x=>{const h=by[nk(x)];if(!s&&h){if(h==="dup")dup=true;else s=h;}else if(x.includes("@"))e=x.toLowerCase();else if(!m&&digits(x).length>=8&&!/\p{L}/u.test(x))m=mob(x);else if(!n)n=x;});
    if(!s)bad=dup?"Two students have this name; use the student ID":"Student not found";else if(!m&&!e)bad="No mobile or email";else if(!mobOk(m))bad="Mobile number is not right";else if(!mailOk(e))bad="Email is not right";return {l,s,m,e,n:s?n:"",bad};});}
function drawPar(B){
  const miss=A.S.filter(s=>!s.pm&&!s.pe).length,q=nk(A.q),L=A.S.filter(s=>!q||nk(s.n+" "+s.g).includes(q));
  B.innerHTML=`<div class="abtop"><label class="abgrow">Find a student · بحث<input id="abq" dir="auto" value="${esc(A.q)}"></label><div class="absum"><b>${A.S.length-miss} of ${A.S.length} students have a parent contact</b><span>${miss} missing</span></div></div>
   <details class="abimp"${A.imp?" open":""}><summary>Paste many from Excel · لصق من إكسل</summary><p>Copy these columns from Excel and paste them here: <b>student name or ID, parent name, mobile, email</b>. Each student on a new line.</p><textarea id="abpt" rows="5" dir="auto">${esc(A.imp?.tx||"")}</textarea><button class="sbtn" id="abchk">Check the list</button><div id="abimpr"></div></details>
   <div id="abpl">${L.slice(0,200).map(s=>A.edit===s.id?`<div class="abrow is"><div class="abn"><b>${esc(s.n)}</b> <small>${esc(s.g)}</small></div><div class="abform"><label>Parent's name<input id="abpn" dir="auto" maxlength="80" value="${esc(s.pn)}"></label><label>Mobile<input id="abpm" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(showMob(s.pm))}"></label><label>Email<input id="abpe" inputmode="email" value="${esc(s.pe)}"></label></div><div class="abact"><button class="pbtn" id="absv">Save</button><button class="sbtn" id="abcx">Cancel</button><span id="aberr" role="alert"></span></div></div>`
     :`<div class="abrow"><div class="abn"><b>${esc(s.n)}</b> <small>${esc(s.g)}</small></div><div class="abct" dir="auto">${s.pm||s.pe?esc([s.pn,showMob(s.pm),s.pe].filter(Boolean).join(" · ")):"<i>No contact yet</i>"}</div><button class="sbtn" data-ed="${esc(s.id)}">${s.pm||s.pe?"Change":"Add"}</button></div>`).join("")||"<p>No student found.</p>"}</div>`;
  $("abq").oninput=e=>{A.q=e.target.value;A.edit=null;const p=e.target.selectionStart;draw();const i=$("abq");i.focus();i.setSelectionRange(p,p);};
  B.querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>{A.edit=b.dataset.ed;const y=scrollY;draw();scrollTo(0,y);$("abpm").focus();});
  if($("absv")){$("abcx").onclick=()=>{A.edit=null;draw();};$("absv").onclick=async()=>{const s=stu(A.edit),r={s:s.id,n:$("abpn").value.trim(),m:mob($("abpm").value),e:$("abpe").value.trim().toLowerCase()};
    if(!mobOk(r.m)||($("abpm").value.trim()&&!r.m)){$("aberr").textContent="Check the mobile number, for example 0512345678.";return;}if(!mailOk(r.e)){$("aberr").textContent="Check the email address.";return;}
    $("absv").disabled=true;try{await admApi("parents_save",{p_rows:[r]});Object.assign(s,{pn:r.n,pm:r.m,pe:r.e});A.edit=null;lxToast("Saved");draw();}catch(e){$("aberr").textContent=err(e);$("absv").disabled=false;}};}
  const res=()=>{const R=A.imp?.R;if(!R)return;const good=R.filter(r=>!r.bad),bad=R.filter(r=>r.bad),over=good.filter(r=>r.s.pm||r.s.pe).length;
    $("abimpr").innerHTML=`<p><b>${good.length} ready to save</b>${over?` (${over} will replace the contact saved before)`:""}${bad.length?` · <b>${bad.length} need checking</b>`:""}</p>${bad.length?`<ul>${bad.slice(0,30).map(r=>`<li><span dir="auto">${esc(r.l.replace(/\t/g," · "))}</span>: ${r.bad}</li>`).join("")}</ul>`:""}${good.length?`<button class="pbtn" id="abgo">Save ${good.length}</button>`:""}`;
    if($("abgo"))$("abgo").onclick=async()=>{$("abgo").disabled=true;try{await admApi("parents_save",{p_rows:good.map(r=>({s:r.s.id,n:r.n||r.s.pn,m:r.m||r.s.pm,e:r.e||r.s.pe}))});A.imp=null;lxToast(`${good.length} parents saved`);await reload();}catch(e){lxToast(err(e),true);$("abgo").disabled=false;}};};
  $("abchk").onclick=()=>{const tx=$("abpt").value;A.imp={tx,R:parse(tx)};res();};res();}

/* ---------- message and access ---------- */
function drawSet(B){
  B.innerHTML=`<label class="abl">Message to the parent · نص الرسالة<textarea id="abms" rows="10" dir="auto">${esc(SITE.absmsg||MSG)}</textarea></label><p class="abmeta">The website fills these in: {name} student, {kind} absent or late, {day} date, {link} excuse page. In English: {kind_en}, {day_en}.</p>
   <label class="abck"><input type="checkbox" id="abte"${SITE.absteach===true?" checked":""}> <span>Let teachers use this page for their own classes. When this is off, only the admin sees it.</span></label><div class="abact"><button class="pbtn" id="abss">Save</button><button class="sbtn" id="absr">Use the first message again</button></div>`;
  $("absr").onclick=()=>{$("abms").value=MSG;};
  $("abss").onclick=async()=>{const m=$("abms").value.trim();if(m&&!m.includes("{link}")){lxToast("Keep {link} in the message, so the parent can open the excuse page.",true);return;}$("abss").disabled=true;
    const site={...SITE,absmsg:m===MSG.trim()?"":m,absteach:$("abte").checked};try{await admApi("site_save",{p_site:site});SITE=site;lxToast("Saved");}catch(e){lxToast(err(e),true);}$("abss").disabled=false;};}

/* ---------- entry points ---------- */
async function openAbsence(){if(!can())return;hideAllViews();P.one=null;P.L=null;Object.assign(A,{tab:"day",day:iso(new Date()),from:back(30),to:iso(new Date()),edit:null,imp:null,q:"",ok:false,rg:""});
  const v=view();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);const who=CAL.uid;try{await load();}catch(_){}if(CAL.uid===who&&v.style.display!=="none")draw();}
window.openAbsence=openAbsence;VIEWS.absview="#absence";
const hide=()=>{const v=$("absview");if(v)v.style.display="none";};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);hide();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){hide();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){hide();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#absence"){if(can())openAbsence();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){Object.assign(A,{S:[],L:[],ok:false,imp:null});Object.assign(P,{k:"stu",p:"month",g:"",one:null,L:null,hol:false});const v=$("absview");if(v){v.style.display="none";v.innerHTML="";}return lo.apply(this,arguments);};}
META["Absence"]={c:"#c2571a",ar:"الغياب",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-3.800 3.200-6 6.500-6 1.600 0 3 .5 4.100 1.400M16 15l5 5M21 15l-5 5"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Absence"])SK_KEY["Absence"]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){if(box.id==="stiles"||!can())links=links.filter(x=>x[1]!=="#absence");else if(box.id==="tiles"&&!links.some(x=>x[1]==="#absence"))links=[...links,["Absence","#absence"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#absence"]').forEach(a=>{if(a._ab)return;a._ab=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openAbsence();},true);const g=a.querySelector(".go");if(g)g.textContent=SITE.absview===true?"Attendance reports →":"Mark absence · message parents →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#absview{width:100%;max-width:1160px}#absbody a{color:inherit;font-weight:700;text-decoration:underline}#absview *{letter-spacing:0}
.abtabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.abtabs .sbtn{min-height:44px}
.abtop{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:end;margin-bottom:12px}.abtop label,.abform label,.abl{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;gap:4px;margin:0;font-size:13px;font-weight:600}.abgrow{flex:1 1 240px}
#absview :is(input:not([type=checkbox]),select,textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px}
.absum{display:grid;gap:2px;font-size:14px}
.abrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 0;border-top:1px solid color-mix(in srgb,currentColor 15%,transparent)}.abn{flex:1 1 220px;min-width:0}.abct{flex:2 1 240px;min-width:0;overflow-wrap:anywhere}
.abseg{display:flex;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:8px;overflow:hidden}.abseg button{border:0;background:none;color:inherit;font:inherit;font-size:14px;padding:0 13px;min-height:42px;cursor:pointer}.abseg button+button{border-inline-start:1px solid color-mix(in srgb,currentColor 22%,transparent)}
.abseg [aria-pressed=true]{font-weight:700;background:#1b7a4b;color:#fff}.abseg [data-k=absent][aria-pressed=true]{background:#b42318}.abseg [data-k=late][aria-pressed=true]{background:#8a5a00}.abseg button:disabled{opacity:.5}
.abact{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.abact .sbtn:disabled{opacity:.45;cursor:default}.abact .sbtn{min-height:40px}.abmeta{flex:1 1 100%;font-size:13.5px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0}
.abst{font-size:12.5px;font-weight:700;padding:3px 10px;border-radius:99px;border:1px solid currentColor}.abst.waiting{background:#8a5a00;border-color:#8a5a00;color:#fff}.abst.accepted{background:#1b7a4b;border-color:#1b7a4b;color:#fff}.abst.refused{background:#b42318;border-color:#b42318;color:#fff}
.abex{padding:14px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.abex:first-child{border:0}.abex p{margin:6px 0}.abexh{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}.abexh b{font-size:17px}.abtx{white-space:pre-wrap;line-height:1.6;overflow-wrap:anywhere}.abrev{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.abrev input{flex:1 1 260px;width:auto!important}.abimg{max-width:100%;max-height:520px;border-radius:8px;margin-top:8px;background:#fff}
.abform{flex:1 1 100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}#aberr{color:inherit;font-weight:700}.abimp{margin:0 0 12px;padding:10px 14px;border:1px solid color-mix(in srgb,currentColor 25%,transparent);border-radius:10px}.abimp summary{cursor:pointer;font-weight:700}.abimp p{margin:8px 0}.abimp ul{margin:6px 20px}.abimp .sbtn{margin-top:8px}
.abscroll{overflow-x:auto}.abtbl{width:100%;border-collapse:collapse;min-width:640px}.abtbl :is(th,td){text-align:start;padding:9px 8px;border-bottom:1px solid color-mix(in srgb,currentColor 15%,transparent);vertical-align:top}.abck{display:flex;justify-content:flex-start;gap:10px;align-items:center;margin:14px 0;font-size:15px}.abck input{width:20px;height:20px;flex:none}
.abk{margin-top:0}.abh{margin:16px 0 4px;font-size:22px}#absbody p{margin:8px 0}.abnt{font-size:14px}#absview .abone{background:none;border:0;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;text-align:start;padding:6px 0;min-height:36px;cursor:pointer}.abtbl th .ar{display:block;font-weight:400}.abho{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0}.abhol{margin:18px 0 0}#absview button:disabled{opacity:.5;cursor:default}
#abprint{display:none}.aba4,.aba4 *{font-family:Cairo,Tajawal,Arial,sans-serif!important;color:#111!important;letter-spacing:0!important}
@media print{body.abprinting>*:not(#abprint){display:none!important}html[data-skin][data-theme] body.abprinting.abprinting,body.abprinting,html:has(body.abprinting):has(body){background:#fff!important;padding:0!important;margin:0!important;min-height:0!important}body.abprinting #abprint{display:block}
.aba4{font-size:11pt;line-height:1.6;text-align:right}.aba4 header{display:flex;justify-content:space-between;align-items:center;border-bottom:1.5pt solid #111;padding-bottom:3mm}.aba4 header div{display:grid}.aba4 header b{font-size:14pt}.aba4 header span{font-size:10pt;text-align:right}.aba4 header img{height:20mm;max-width:46mm;object-fit:contain}
.aba4 h1{font-size:18pt!important;font-weight:700!important;text-align:center;margin:5mm 0 4mm!important;line-height:1.3}.aba4 small{display:block;font-size:9pt;font-weight:400}.aba4 p{margin:0 0 2mm}.aba4 table{width:100%;border-collapse:collapse;margin:3mm 0;font-size:10pt}.aba4 :is(th,td){border:.5pt solid #777;padding:1.2mm 2mm;text-align:center;vertical-align:middle}.aba4 td[dir]{text-align:right}.aba4 thead{display:table-header-group}.aba4 tr{break-inside:avoid}.aba4 section{display:flex;justify-content:space-around;margin-top:12mm;break-inside:avoid;text-align:center}.aba4 section i{display:block;width:50mm;height:16mm;border-bottom:.75pt solid #111}}
@media(max-width:640px){.abform{grid-template-columns:1fr}.abtop label{flex:1 1 140px}.abseg{width:100%}.abseg button{flex:1;padding:0 4px}}
</style>`);
})();
