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
  const tabs=[["day","Today's absence","الغياب اليومي"],["ex","Excuses"+(wait?` (${wait})`:""),"الأعذار"],["rec","Record","السجل"],["par","Parents","أولياء الأمور"],...(isAdmin()?[["set","Message","نص الرسالة"]]:[])];
  v.innerHTML=`<div class="card tbar fade" style="max-width:none"><div><h2>Absence <span class="ar" style="font-size:.7em">· الغياب</span></h2><div class="psub">Mark who is absent, message the parent, and read the excuse</div></div><div class="arow"><button class="out" id="absback">← Dashboard</button></div></div>
   <div class="abtabs" role="tablist">${tabs.map(([k,e,a])=>`<button type="button" class="sbtn${A.tab===k?" on":""}" role="tab" aria-selected="${A.tab===k}" data-abt="${k}">${e} ${ar(a)}</button>`).join("")}</div><div class="panel" id="absbody"></div>`;
  $("absback").onclick=()=>goHome();v.querySelectorAll("[data-abt]").forEach(b=>b.onclick=()=>{A.tab=b.dataset.abt;A.edit=null;A.imp=null;A.q="";draw();});
  const B=$("absbody");if(!A.ok){B.innerHTML=`<p>Could not load the students. <button class="sbtn" id="absre">Try again</button></p>`;$("absre").onclick=reload;return;}
  ({day:drawDay,ex:drawEx,rec:drawRec,par:drawPar,set:drawSet})[A.tab](B);}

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
  $("abcsv").onclick=()=>{const q=x=>{x=String(x);if(/^[=+\-@\t]/.test(x))x="'"+x;return `"${x.replace(/"/g,'""')}"`;};const t=[["Student","Class","Absent","Excused","Not excused","Late","Days"],...R.map(r=>[r.s.n,r.s.g,r.ab,r.ex,r.ab-r.ex,r.late,r.days.map(a=>a.day+(a.kind==="late"?" late":"")).join(" ; ")])].map(r=>r.map(q).join(",")).join("\r\n");
    const l=document.createElement("a");l.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));l.download=`absence-${A.from}-to-${A.to}.csv`;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),4000);};}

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
async function openAbsence(){if(!can())return;hideAllViews();Object.assign(A,{tab:"day",day:iso(new Date()),from:back(30),to:iso(new Date()),edit:null,imp:null,q:"",ok:false,rg:""});
  const v=view();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);const who=CAL.uid;try{await load();}catch(_){}if(CAL.uid===who&&v.style.display!=="none")draw();}
window.openAbsence=openAbsence;VIEWS.absview="#absence";
const hide=()=>{const v=$("absview");if(v)v.style.display="none";};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);hide();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){hide();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){hide();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#absence"){if(can())openAbsence();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){Object.assign(A,{S:[],L:[],ok:false,imp:null});const v=$("absview");if(v){v.style.display="none";v.innerHTML="";}return lo.apply(this,arguments);};}
META["Absence"]={c:"#c2571a",ar:"الغياب",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.6-3.800 3.200-6 6.500-6 1.600 0 3 .5 4.100 1.400M16 15l5 5M21 15l-5 5"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Absence"])SK_KEY["Absence"]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){if(box.id==="stiles"||!can())links=links.filter(x=>x[1]!=="#absence");else if(box.id==="tiles"&&!links.some(x=>x[1]==="#absence"))links=[...links,["Absence","#absence"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#absence"]').forEach(a=>{if(a._ab)return;a._ab=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openAbsence();},true);const g=a.querySelector(".go");if(g)g.textContent="Mark absence · message parents →";});return r;};}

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
@media(max-width:640px){.abform{grid-template-columns:1fr}.abtop label{flex:1 1 140px}.abseg{width:100%}.abseg button{flex:1;padding:0 4px}}
</style>`);
})();
