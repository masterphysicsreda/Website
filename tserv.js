/* ===== Teacher services (خدمات المعلم) =====
   Book a room, refer a student, and read and answer class visit reports. Off until the admin opens it (site setting qmsteach);
   the storage checks that again on every call and returns only the teacher's own records. Records land in School management. */
(()=>{
if(!window.HOSTED)return;
const KEY="#tserv",NAME="Teacher services",AR="خدمات المعلم";
const ar=s=>`<span class="ar">${s}</span>`,E=s=>esc(String(s??""));
const S={tab:"room",me:null,adm:null,see:false};
const can=()=>{const u=CAL.user;return !!u&&!u.preview&&!!u.t&&(isAdmin()||SITE.qmsteach===true);};
const ST={waiting:["Waiting for approval","بانتظار الموافقة","y"],approved:["Approved","تمت الموافقة","g"],refused:["Not approved","لم تتم الموافقة","r"],open:["Received","تم الاستلام","y"],doing:["In progress","قيد التنفيذ","b"],done:["Done","منجز","g"]};
const chip=s=>{const x=ST[s];return x?`<span class="qms ${x[2]}">${x[0]} ${ar(x[1])}</span>`:"";};
const day=d=>d?new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"";
const plus=(d,n)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const err=e=>{const m=String(e?.message||e);return /taken/.test(m)?"Someone has just booked this time. Choose another period.":/day_off/.test(m)?"The school is closed on this day. Choose another date.":/bad_date/.test(m)?"Choose a date from today up to 90 days ahead.":/bad_student/.test(m)?"Choose a student from your classes.":/too_many/.test(m)?"You have reached the limit for now. Cancel one you do not need, or try again tomorrow.":/gone/.test(m)?"This was changed or removed. Open the page again.":/name_used/.test(m)?"This name is already linked to another account.":/not_allowed|not_admin/.test(m)?"This page is not open to you now.":"Not saved. Check the internet and try again.";};
const view=()=>{let v=$("tsview");if(v)return v;v=document.createElement("section");v.id="tsview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const load=async()=>{S.me=await admApi("qt_start");};
const loadA=async()=>{S.adm=await admApi("qt_admin");};
const opt=(L,v,none)=>`${none?`<option value="">${none}</option>`:""}${L.map(x=>`<option value="${E(x)}"${x===v?" selected":""}>${E(x)}</option>`).join("")}`;
const shell=(sub,back,fn)=>{view().innerHTML=`<div class="card tbar fade"><div><h2>${NAME} ${ar(AR)}</h2><div class="cls">${sub}</div></div><button class="out" id="tsbk" style="margin-top:0">← ${back}</button></div><div id="tsb"></div>`;$("tsbk").onclick=fn;};

/* ---------- the teacher's page ---------- */
function draw(){const m=S.me,n=m.visits.filter(v=>!v.read).length;
  shell(E(m.name),isAdmin()?"Settings":"Dashboard",()=>{if(isAdmin()){S.see=false;openT();}else goHome();});
  const T=[["room","Book a room","حجز مرفق"],["ref","Refer a student","إحالة طالب"],["vis","My class visits","زياراتي الصفية"]];
  $("tsb").innerHTML=`<div class="tstabs" role="group" aria-label="Pages">${T.map(t=>`<button type="button" class="${S.tab===t[0]?"pbtn":"sbtn"}" data-t="${t[0]}" aria-pressed="${S.tab===t[0]}">${t[1]} ${ar(t[2])}${t[0]==="vis"&&n?` <b>(${n} new)</b>`:""}</button>`).join("")}</div><div id="tsp"></div>`;
  $("tsb").querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;draw();});
  ({room,ref,vis})[S.tab]();}
async function after(msg){lxToast(msg);try{await load();}catch(_){lxToast("Saved, but the list could not be refreshed. Open the page again.",true);return;}if($("tsp"))draw();}
/* one tap asks, the second confirms in the browser's own box */
function cancels(t,msg){$("tsp").querySelectorAll("[data-x]").forEach(b=>b.onclick=async()=>{if(!confirm(t))return;b.disabled=true;try{await admApi("qt_cancel",{p_id:+b.dataset.x});}catch(e){lxToast(err(e),true);b.disabled=false;return;}after(msg);});}

function room(){const m=S.me,B=$("tsp"),f={date:m.today,room:m.rooms.length===1?m.rooms[0]:"",per:""};
  const mine=m.bookings.length?`<div class="panel"><h3>My bookings ${ar("حجوزاتي")}</h3><ul class="tsl">${m.bookings.map(b=>`<li><span><b dir="auto">${E(b.room)}</b><small>${day(b.date)} · <bdi>${E(b.per)}</bdi>${b.grade?` · <bdi>${E(b.grade)}</bdi>`:""}</small></span>${chip(b.s)}${b.date>=m.today&&b.s!=="refused"?`<button type="button" class="sbtn" data-x="${b.id}" aria-label="Cancel ${E(b.room)}, ${day(b.date)}">Cancel</button>`:""}</li>`).join("")}</ul></div>`:"";
  if(!m.rooms.length||!m.bells.length){B.innerHTML=`<div class="panel"><p>${m.rooms.length?"The bell schedule":"The list of rooms"} is not ready yet. The school administration adds it.</p></div>${mine}`;cancels("Cancel this booking?","Booking cancelled");return;}
  const gr=[...new Set(m.students.map(s=>s.g).filter(Boolean))];
  B.innerHTML=`<div class="panel"><form id="tsf" novalidate><div class="tsg"><label>Date ${ar("التاريخ")}<input type="date" id="tsd" value="${f.date}" min="${m.today}" max="${plus(m.today,90)}"></label><label>Room ${ar("المرفق")}<select id="tsr">${opt(m.rooms,f.room,"Choose · اختر")}</select></label></div>
   <fieldset id="tsper"><legend>Period ${ar("الحصة")}</legend><div id="tspl"></div></fieldset>
   <div class="tsg"><label>Class ${ar("الصف / الشعبة")}<input id="tsc" list="tscl" maxlength="60" dir="auto" autocomplete="off"></label><label>Subject ${ar("المادة")}<select id="tss">${opt(m.subjects,"","Choose · اختر")}</select></label><label class="w">Purpose ${ar("الغرض")}<textarea id="tsw" rows="2" maxlength="2000" dir="auto"></textarea></label></div><datalist id="tscl">${opt(gr)}</datalist>
   <p id="tserr" role="alert"></p><button type="submit" class="pbtn" id="tsgo">Send booking</button></form></div>${mine}`;
  const closed=()=>{if(!f.date)return"Choose a date.";if(f.date<m.today||f.date>plus(m.today,90))return err("bad_date");const w=new Date(f.date+"T12:00:00").getDay(),h=m.holidays.find(x=>f.date>=x.from&&f.date<=x.to);return h?`The school is closed: ${h.n}`:w===5||w===6?"The school is closed on Friday and Saturday.":"";};
  const pers=()=>{const c=closed(),P=$("tspl");f.per="";if(c||!f.room){P.innerHTML=`<p>${E(c||"Choose a room to see the free periods.")}</p>`;return;}
    P.innerHTML=m.bells.map((b,i)=>{const t=m.busy.some(x=>x.date===f.date&&x.room===f.room&&x.per===b.n);return `<label class="tspr${t?" off":""}"><input type="radio" name="tsp" value="${i}"${t?" disabled":""}><span><b dir="auto">${E(b.n)}</b><small>${t?"Booked محجوزة":`<bdi dir="ltr">${E(b.from)}–${E(b.to)}</bdi>`}</small></span></label>`;}).join("");
    P.querySelectorAll("input").forEach(i=>i.onchange=()=>{f.per=m.bells[+i.value].n;$("tserr").textContent="";});};
  $("tsd").onchange=()=>{f.date=$("tsd").value;pers();};$("tsr").onchange=()=>{f.room=$("tsr").value;pers();};pers();
  $("tsf").onsubmit=async e=>{e.preventDefault();const say=t=>{$("tserr").textContent=t;},c=closed();if(c)return say(c);if(!f.room)return say("Choose a room.");if(!f.per)return say("Choose a period.");
    $("tsgo").disabled=true;try{await admApi("qt_book",{p_date:f.date,p_room:f.room,p_per:f.per,p_grade:$("tsc").value,p_subject:$("tss").value,p_why:$("tsw").value});}
    catch(x){if(!$("tserr"))return;say(err(x));$("tsgo").disabled=false;if(/taken/.test(String(x?.message||x))){m.busy.push({date:f.date,room:f.room,per:f.per});pers();}return;}
    after("Booking sent. It is waiting for approval.");};
  cancels("Cancel this booking?","Booking cancelled");}

function ref(){const m=S.me,B=$("tsp"),G=[...new Set(m.students.map(s=>s.g||""))];
  B.innerHTML=`<div class="panel">${m.students.length?`<form id="tsf" novalidate><div class="tsg"><label>Class ${ar("الصف / الشعبة")}<select id="tsc">${opt(G,G.length===1?G[0]:"",G.length===1?"":"Choose · اختر")}</select></label><label>Student ${ar("الطالب")}<select id="tsu"></select></label>
    <label>Refer to ${ar("الإحالة إلى")}<select id="tst"><option value="">Choose · اختر</option><option value="Supervisor">Supervisor · المشرف</option><option value="Counsellor">Counsellor · الموجه</option></select></label><label>Subject ${ar("المادة")}<select id="tss">${opt(m.subjects,"","Choose · اختر")}</select></label>
    <label class="w">Reason ${ar("السبب")}${m.reasons.length?`<select id="tsy">${opt(m.reasons,"","Choose · اختر")}</select>`:`<input id="tsy" maxlength="400" dir="auto">`}</label><label class="w">What you already did ${ar("ما قمت به")}<textarea id="tsw" rows="3" maxlength="4000" dir="auto"></textarea></label></div>
    <p>If a student may be in danger, tell the administration in person now. Do not wait for this form.</p><p id="tserr" role="alert"></p><button type="submit" class="pbtn" id="tsgo">Send referral</button></form>`:`<p>No students are linked to your classes yet. The admin sets your classes in Admin Panel.</p>`}</div>
   ${m.referrals.length?`<div class="panel"><h3>My referrals ${ar("إحالاتي")}</h3><p>The follow-up stays with the person handling it. You see the state only.</p><ul class="tsl">${m.referrals.map(r=>`<li><span><b dir="auto">${E(r.stu)}</b><small>${day(r.date)} · <bdi>${E(r.grade)}</bdi> · <bdi>${E(r.why)}</bdi></small></span>${chip(r.s)}${r.s==="open"?`<button type="button" class="sbtn" data-x="${r.id}" aria-label="Take back the referral of ${E(r.stu)}">Take back</button>`:""}</li>`).join("")}</ul></div>`:""}`;
  cancels("Take back this referral?","Referral taken back");if(!$("tsf"))return;
  const fill=()=>{const g=$("tsc").value;$("tsu").innerHTML=`<option value="">${g||G.length===1?"Choose · اختر":"Choose the class first"}</option>`+m.students.filter(s=>(s.g||"")===g).map(s=>`<option value="${E(s.id)}">${E(s.n)}</option>`).join("");};$("tsc").onchange=fill;fill();
  $("tsf").onsubmit=async e=>{e.preventDefault();for(const [i,t] of [["tsu","Choose the student."],["tst","Choose who to refer to."],["tsy","Write the reason."]])if($(i).value.trim().length<(i==="tsy"?2:1)){$("tserr").textContent=t;$(i).focus();return;}
    $("tsgo").disabled=true;try{await admApi("qt_refer",{p_student:$("tsu").value,p_to:$("tst").value,p_why:$("tsy").value,p_did:$("tsw").value,p_subject:$("tss").value});}catch(x){if($("tserr")){$("tserr").textContent=err(x);$("tsgo").disabled=false;}return;}after("Referral sent");};}

function vis(){const m=S.me,B=$("tsp");if(!m.linked){B.innerHTML=`<div class="panel"><p>Your account is not linked to your name in the visit records yet. Ask the admin to link it in Teacher services.</p></div>`;return;}
  if(!m.visits.length){B.innerHTML=`<div class="panel"><p>No visit reports have been published for you yet.</p></div>`;return;}
  B.innerHTML=m.visits.map(v=>{const M=(v.m||[]).filter(x=>x.v!=null),w=M.reduce((a,x)=>a+(+x.w||0),0),p=w?Math.round(M.reduce((a,x)=>a+x.v*x.w,0)/(w*(v.max||5))*100):null,tx=(a,b,t)=>t?`<h4>${a} ${ar(b)}</h4><p class="tstx" dir="auto">${E(t)}</p>`:"";
    return `<details class="panel tsv" data-v="${v.id}"${v.read?"":" open"}><summary><span><b>${E(v.tool)}${p==null?"":` · ${p}%`}</b><small>${day(v.date)}${v.by?` · <bdi>${E(v.by)}</bdi>`:""}${v.grade?` · <bdi>${E(v.grade)}</bdi>`:""}</small></span>${v.read?`<span class="qms g">Read ${ar("تم الاطلاع")}</span>`:`<span class="qms y">New ${ar("جديد")}</span>`}</summary>
     ${tx("Strengths","نقاط القوة",v.good)}${tx("To improve","فرص التحسين",v.better)}${M.length?`<h4>Marks ${ar("الدرجات")}</h4><table><tbody>${M.map(x=>`<tr><td dir="auto">${E(x.n)}</td><td>${E(x.v)} / ${E(v.max)}</td></tr>`).join("")}</tbody></table>`:""}
     <label>My reply ${ar("ردّي")}<textarea rows="3" maxlength="4000" dir="auto">${E(v.reply)}</textarea></label><p role="alert"></p><button type="button" class="pbtn">${v.read?"Save reply":"I have read it"}</button></details>`;}).join("");
  B.querySelectorAll("[data-v]").forEach(d=>{const b=d.querySelector(".pbtn"),t=d.querySelector("textarea"),was=t.value,read=b.textContent==="Save reply";const lab=()=>{const c=t.value.trim()&&t.value!==was;b.textContent=read?"Save reply":c?"I have read it, send my reply":"I have read it";b.disabled=read&&!c;};t.oninput=lab;lab();
    b.onclick=async()=>{b.disabled=true;try{await admApi("qt_reply",{p_id:+d.dataset.v,p_reply:t.value});}catch(x){const a=d.querySelector("[role=alert]");if(a)a.textContent=err(x);b.disabled=false;return;}after("Saved");};});}

/* ---------- the admin's page: switch, names, what is waiting ---------- */
function admin(){const a=S.adm,on=SITE.qmsteach===true;shell(on?"Open to teachers":"Closed. Only you can see this page.","Dashboard",()=>goHome());
  const W=[["bookings","Room bookings to approve","حجوزات بانتظار الموافقة"],["referrals","Referrals not started","إحالات لم تبدأ متابعتها"],["visits","Visit reports not read yet","تقارير زيارات لم تُقرأ"]];
  $("tsb").innerHTML=`<div class="panel"><h3>Open to teachers ${ar("إتاحة الصفحة للمعلمين")}</h3><p>Teachers can book rooms, refer students from their own classes, and read and answer their own published visit reports. They cannot see the plan, other teachers' records or any other school management tool.</p>
    <p>${on?"Teachers see the page the next time they log in.":"Open it after the school approves."}${a.rooms?"":" Room booking needs the rooms first: add them in Rooms and labs."}</p><p id="tserr" role="alert"></p><div class="tstabs"><button type="button" class="${on?"sbtn":"pbtn"}" id="tson">${on?"Close to teachers":"Open to teachers"}</button><button type="button" class="sbtn" id="tssee">See the teacher page</button>${a.rooms?"":`<button type="button" class="sbtn" data-go="rooms">Add rooms</button>`}</div></div>
   <div class="panel"><h3>Waiting ${ar("بانتظار المتابعة")}</h3><ul class="tsl">${W.map(w=>`<li><span><b>${w[1]}</b><small>${ar(w[2])}</small></span><b class="tsn">${a[w[0]]}</b><button type="button" class="sbtn" data-go="${w[0]}" aria-label="Open ${w[1]}">Open</button></li>`).join("")}</ul></div>
   <div class="panel"><h3>Names in the visit records ${ar("الأسماء في سجل الزيارات")}</h3><p>A teacher reads visit reports only after you link the account to the exact name written in Class visits.</p>${a.teachers.length?`<ul class="tsl">${a.teachers.map((t,i)=>`<li><label><span><b dir="auto">${E(t.n)}</b> <small><bdi>${E((t.cls||[]).join(", "))}</bdi></small></span><input data-i="${i}" list="tsnm" maxlength="200" dir="auto" autocomplete="off" placeholder="Not linked · غير مرتبط" value="${E(t.ln)}"></label><button type="button" class="sbtn" data-s="${i}" disabled>Save</button></li>`).join("")}</ul><datalist id="tsnm">${opt(a.names)}</datalist>`:`<p>There are no teacher accounts yet.</p>`}<p id="tser2" role="alert"></p></div>`;
  $("tson").onclick=async()=>{if(!on&&!confirm("Open this page to all teachers?"))return;const site={...SITE,qmsteach:!on};$("tson").disabled=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;lxToast(on?"Closed to teachers":"Open to teachers");admin();}catch(e){$("tserr").textContent=err(e);$("tson").disabled=false;}};
  $("tssee").onclick=()=>{S.see=true;openT();};
  $("tsb").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{navGo("#qms");window.QMS_OPEN?.(b.dataset.go);});
  $("tsb").querySelectorAll("[data-i]").forEach(i=>{const t=a.teachers[+i.dataset.i],b=$("tsb").querySelector(`[data-s="${i.dataset.i}"]`);i.oninput=()=>{b.disabled=i.value.trim()===(t.ln||"");};
    b.onclick=async()=>{b.disabled=true;$("tser2").textContent="";const x=i.value.trim();try{await admApi("qt_link",{p_user:t.id,p_name:x});t.ln=x;lxToast(x?"Linked":"Link removed");}catch(e){$("tser2").textContent=err(e);b.disabled=false;}};});}

/* ---------- entry points ---------- */
async function openT(){if(!can())return;hideAllViews();const v=view(),A=isAdmin()&&!S.see,id=CAL.uid,k=S.go=Symbol();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);
  const live=()=>CAL.uid===id&&S.go===k&&v.style.display!=="none";
  try{await(A?loadA():load());}catch(e){if(live()){v.innerHTML=`<div class="panel"><p>${/not_allowed/.test(String(e?.message||e))?err(e):"Could not open this page. Check the internet and try again."}</p><button type="button" class="sbtn" id="tsre">Try again</button></div>`;$("tsre").onclick=openT;}return;}
  if(live())A?admin():draw();}
VIEWS.tsview=KEY;
const off=()=>{const v=$("tsview");if(v){v.style.display="none";v.innerHTML="";}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u===KEY){if(can()){S.see=false;openT();}else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();Object.assign(S,{tab:"room",me:null,adm:null,see:false});return lo.apply(this,arguments);};}
META[NAME]={c:"#2f8f83",ar:AR,svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16M9 15.500l2 2 4-4"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY[NAME])SK_KEY[NAME]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!==KEY);if(box.id==="tiles"&&can())links=[...links,[NAME,KEY]];}
  const r=rt.call(this,box,links);box.querySelectorAll(`a[href="${KEY}"]`).forEach(a=>{if(a._ts)return;a._ts=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();S.see=false;openT();},true);const g=a.querySelector(".go");if(g)g.textContent=isAdmin()?"Settings and waiting items →":"Rooms, referrals, visits →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#tsview{width:100%;max-width:960px}#tsview *{letter-spacing:0}#tsview .ar{unicode-bidi:isolate}#tsview .panel{margin-bottom:14px}#tsview h3{margin:0 0 8px}#tsview h4{margin:16px 0 4px;font-size:15px}#tsview p{margin:8px 0;max-width:72ch}#tsview [role=alert]{font-weight:700}#tsview [role=alert]:empty{display:none}
#tsview :is(.sbtn,.pbtn){min-height:44px;margin:0}#tsf>.pbtn,#tsview .tsv>.pbtn{margin-top:14px!important}#tsview button:disabled{opacity:.5;cursor:default}.tstabs{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
#tsview :is(input:not([type=radio]),select,textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}#tsview ::placeholder{color:#5b6b76;opacity:1}
.tsg{display:grid;grid-template-columns:1fr 1fr;gap:14px}.tsg .w{grid-column:1/-1}#tsview :is(.tsg,.tsl,.tsv) label{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;align-content:start;gap:5px;margin:0;font-size:14px;font-weight:600}#tsview label>.ar{justify-self:start}
#tsper{border:0;margin:16px 0;padding:0}#tsper legend{padding:0;font-size:14px;font-weight:600}#tspl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:8px;margin-top:6px}#tspl p{grid-column:1/-1}#tsview .tspr{position:relative;display:block;margin:0;cursor:pointer}.tspr input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.tspr span{display:grid;gap:2px;padding:10px 12px;min-height:56px;border:1px solid #8fa0ae;border-radius:8px;background:#fff;color:#10232f}.tspr small{font-size:13px}.tspr input:checked+span{background:#1f6f5c;border-color:#1f6f5c;color:#fff}.tspr input:focus-visible+span{outline:3px solid #e0a100;outline-offset:2px}.tspr.off{cursor:default}.tspr.off span{background:transparent;color:inherit;border-style:dashed}.tspr.off b{text-decoration:line-through}
.tsl{list-style:none;margin:8px 0 0;padding:0}.tsl li{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:10px 0;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.tsl li>:first-child{flex:1 1 240px;min-width:0;overflow-wrap:anywhere}.tsl small,.tsv small{display:block;font-size:14px;font-weight:400}#tsview .tsl label{gap:8px}.tsn{font-size:24px;min-width:2ch;text-align:center}
.tsv summary{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;cursor:pointer}.tsv summary b{font-size:17px}.tstx{white-space:pre-wrap;overflow-wrap:anywhere}.tsv table{width:100%;border-collapse:collapse;font-size:15px}.tsv td{padding:7px 4px;border-bottom:1px solid color-mix(in srgb,currentColor 14%,transparent)}.tsv td:last-child{white-space:nowrap;text-align:end;font-weight:700}#tsview .tsv label{margin-top:16px}
@media(max-width:700px){.tsg{grid-template-columns:1fr}.tstabs button{flex:1 1 100%}}
</style>`);
})();
