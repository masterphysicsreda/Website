/* ===== School staff (منسوبو المدرسة) =====
   Administration board, principal, vice principals, supervisors, heads of department, teachers and the Mawhiba team.
   The admin writes the list. Admin only, until the admin opens it to teachers or students. Students never see contacts. */
(()=>{
if(!window.HOSTED)return;
const G=[["board","Administration board","مجلس الإدارة"],["principal","Principal","مدير المدرسة"],["vice","Vice principals","وكلاء المدرسة"],["super","Academic supervisors","المشرفون الأكاديميون"],["hod","Heads of department","رؤساء الأقسام"],["teacher","Teachers","المعلمون"],["mawhiba","Mawhiba team","فريق موهبة"],["office","Office and support","الإداريون والخدمات المساندة"]];
const S={L:[],q:"",ed:null,many:null,tab:"list"};
const can=()=>{const u=CAL.user;return !!u&&!u.preview&&(isAdmin()||(u.t?SITE.staffteach===true:SITE.staffstu===true));};
const ar=s=>`<span class="ar">${s}</span>`;
const pic=p=>/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p||"")?p:"";
const mailOk=m=>/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(m||"");
const err=e=>{const m=String(e?.message||e);return /no_group/.test(m)?"Choose at least one group.":/no_name/.test(m)?"Write the name in Arabic or English.":/bad_photo/.test(m)?"This photo could not be saved. Choose another one.":/too_many/.test(m)?"The list is full (400 people).":/gone/.test(m)?"This person was already removed. Go back to the list.":/not_allowed|not_admin/.test(m)?"This page is not open to you.":"Not saved. Check the internet and try again.";};
const fold=s=>String(s||"").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
const view=()=>{let v=$("sfview");if(v)return v;v=document.createElement("section");v.id="sfview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const load=async()=>{S.L=await admApi("staff_list")||[];};
const main=p=>p.ar||p.n,initials=p=>{const w=(p.n||p.ar).replace(/^(mr|mrs|ms|dr|أ|د)\s*[.\/]\s*/i,"").trim().split(/\s+/);return p.n?w.slice(0,2).map(x=>x[0]).join("").toUpperCase():w[0][0];};
const shown=()=>{const q=fold(S.q.trim());return S.L.filter(p=>!q||fold([p.n,p.ar,p.t,p.tar,p.sub,...G.filter(g=>p.g.includes(g[0])).flatMap(g=>[g[1],g[2]])].join(" ")).includes(q));};

/* ---------- the list ---------- */
function card(p,g,i,n){const A=isAdmin(),tel=String(p.tel||"").replace(/[^\d+]/g,"");
  return `<li><div class="sfp">${pic(p.photo)?`<img src="${p.photo}" alt="" loading="lazy">`:`<span aria-hidden="true">${esc(initials(p))}</span>`}</div><div class="sft"><b dir="auto">${esc(main(p))}</b>${p.ar&&p.n?`<span dir="ltr">${esc(p.n)}</span>`:""}${p.tar||p.t||p.sub?`<small dir="auto">${esc([p.tar||p.t,p.sub].filter(Boolean).join(" · "))}</small>`:""}${mailOk(p.mail)?`<a href="mailto:${esc(p.mail)}" dir="ltr">${esc(p.mail)}</a>`:""}${tel?`<a href="tel:${tel}" dir="ltr">${esc(p.tel)}</a>`:""}
   ${A?`<div class="sfa"><button type="button" data-ed="${p.id}" aria-label="Edit ${esc(main(p))}">Edit</button>${S.q?"":`<button type="button" data-mv="${g}|${p.id}|-1" aria-label="Move ${esc(main(p))} earlier"${i?"":" disabled"}>↑</button><button type="button" data-mv="${g}|${p.id}|1" aria-label="Move ${esc(main(p))} later"${i<n-1?"":" disabled"}>↓</button>`}</div>`:""}</div></li>`;}
function groups(){const L=shown(),h=G.map(g=>{const P=L.filter(p=>p.g.includes(g[0]));return P.length?`<section class="panel sfg"><h3>${g[1]} ${ar(g[2])}</h3><ul>${P.map((p,i)=>card(p,g[0],i,P.length)).join("")}</ul></section>`:"";}).join("");
  const B=$("sfls");B.innerHTML=h||`<div class="panel"><p>${S.L.length?"Nobody matches this search.":isAdmin()?"The list is empty. Add the first person, or paste a list from Excel.":"The list is not ready yet."}</p></div>`;
  B.querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>edit(S.L.find(p=>p.id===+b.dataset.ed)));
  B.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{const [g,id,d]=b.dataset.mv.split("|");move(g,+id,+d);});}
/* change places with the neighbour in the same group */
async function move(g,id,d){if(S.busy)return;const P=S.L.filter(p=>p.g.includes(g)),o=P[P.findIndex(p=>p.id===id)+d];if(!o)return;const old=S.L,L=[...S.L],a=L.findIndex(p=>p.id===id),b=L.indexOf(o);[L[a],L[b]]=[L[b],L[a]];S.L=L;S.busy=true;groups();
  const f=document.querySelector(`#sfls [data-mv="${g}|${id}|${d}"]`);(f&&!f.disabled?f:document.querySelector(`#sfls [data-mv="${g}|${id}|${-d}"]`))?.focus();
  try{await admApi("staff_order",{p_ids:L.map(p=>p.id)});}catch(e){S.L=old;if($("sfls"))groups();lxToast(err(e),true);}S.busy=false;}
function draw(){const v=view(),A=isAdmin();S.ed=null;
  v.innerHTML=`<div class="card tbar fade"><div><h2>School staff ${ar("منسوبو المدرسة")}</h2><div class="cls">The people who lead and teach in our school</div></div><button class="out" id="sfout" style="margin-top:0">← Dashboard</button></div>
   <div class="sfbar"><input type="search" id="sfq" placeholder="Search by name, job or subject" aria-label="Search the staff" dir="auto" value="${esc(S.q)}">${A?`<button type="button" class="pbtn" id="sfnew">Add a person</button><button type="button" class="sbtn" id="sfmany">Paste a list</button><button type="button" class="sbtn" id="sfset">Who can see it</button>`:""}${CAL.user.t&&window.A4&&S.L.length?`<button type="button" class="sbtn" id="sfpr">Print the list</button>`:""}</div><div id="sfls"></div>`;
  $("sfout").onclick=()=>goHome();$("sfq").oninput=()=>{S.q=$("sfq").value;groups();};groups();
  if($("sfpr"))$("sfpr").onclick=()=>A4.print(sheet(),"School staff");
  if(A){$("sfnew").onclick=()=>edit(null);$("sfmany").onclick=many;$("sfset").onclick=settings;}}
function sheet(){const L=shown();return `<article class="rqa4 sfa4" dir="rtl" lang="ar">${A4.head([["التاريخ",A4.dAr(new Date().toISOString())],["العدد",L.length]])}<h1>بيان منسوبي المدرسة<small dir="ltr">School staff</small></h1>
  ${G.map(g=>{const P=L.filter(p=>p.g.includes(g[0]));return P.length?`<table><colgroup><col style="width:10mm"><col style="width:50mm"><col style="width:42mm"><col style="width:30mm"><col></colgroup><thead><tr><th colspan="5">${g[2]}</th></tr><tr><th>م</th><th>الاسم</th><th>الوظيفة</th><th>المادة</th><th>التواصل</th></tr></thead><tbody>${P.map((p,i)=>`<tr><td>${i+1}</td><td dir="auto">${esc(main(p))}</td><td dir="auto">${esc(p.tar||p.t)}</td><td dir="auto">${esc(p.sub)}</td><td dir="ltr">${[p.tel,p.mail].filter(Boolean).map(esc).join("<br>")}</td></tr>`).join("")}</tbody></table>`:"";}).join("")}</article>`;}

/* ---------- add, edit, paste, settings (admin) ---------- */
const shell=(t,a,b)=>{const v=view();v.innerHTML=`<div class="card tbar fade"><div><h2>${t} ${ar(a)}</h2></div><button class="out" id="sfbk" style="margin-top:0">← Staff list</button></div><div class="panel" id="sfbody">${b}</div>`;scrollTo(0,0);};
function edit(p){const f=S.ed={id:p?.id||null,g:[...(p?.g||["teacher"])],n:p?.n||"",ar:p?.ar||"",t:p?.t||"",tar:p?.tar||"",sub:p?.sub||"",mail:p?.mail||"",tel:p?.tel||"",photo:p?.photo||""},was=JSON.stringify(f);
  const inp=(k,l,a,o="")=>`<label>${l} ${ar(a)}<input data-f="${k}" ${o} value="${esc(f[k])}"></label>`;
  shell(p?"Edit person":"Add a person",p?"تعديل":"إضافة",`<fieldset class="sfgr"><legend>Group ${ar("المجموعة")} <small>You can choose more than one.</small></legend>${G.map(g=>`<label><input type="checkbox" value="${g[0]}"${f.g.includes(g[0])?" checked":""}> <span>${g[1]} ${ar(g[2])}</span></label>`).join("")}</fieldset>
   <div class="sfform">${inp("ar","Name in Arabic","الاسم بالعربي",'dir="rtl" maxlength="120"')}${inp("n","Name in English","الاسم بالإنجليزي",'dir="ltr" maxlength="120"')}${inp("tar","Job title in Arabic","الوظيفة بالعربي",'dir="rtl" maxlength="80" placeholder="مثال: وكيل الشؤون التعليمية"')}${inp("t","Job title in English","الوظيفة بالإنجليزي",'dir="ltr" maxlength="80"')}${inp("sub","Subject or department","المادة أو القسم",'dir="auto" maxlength="80"')}<div class="sfph"><b>Photo (optional) ${ar("الصورة")}</b><div class="sfrow" id="sfpb"></div></div>${inp("mail","Work email (optional)","البريد",'dir="ltr" type="email" maxlength="160"')}${inp("tel","Work phone (optional)","الهاتف",'dir="ltr" type="tel" maxlength="40"')}</div>
   <p>Students never see the email or the phone. Teachers see them if you open the page to teachers.</p><p id="sferr" role="alert"></p><div class="sfrow"><button type="button" class="pbtn" id="sfsv">Save</button>${p?`<button type="button" class="sbtn" id="sfrm">Remove from the list</button>`:`<button type="button" class="sbtn" id="sfsn">Save and add another</button>`}</div>`);
  const B=$("sfbody"),E=m=>{if($("sferr"))$("sferr").textContent=m;};
  const ph=()=>{$("sfpb").innerHTML=`${pic(f.photo)?`<img src="${f.photo}" alt="Chosen photo">`:""}<label class="sbtn sffile">${f.photo?"Change the photo":"Choose a photo"}<input type="file" id="sfpf" accept="image/*"></label>${f.photo?`<button type="button" class="sbtn" id="sfpx">Remove photo</button>`:""}`;
    $("sfpf").onchange=async e=>{const x=e.target.files[0];if(!x)return;try{const r=await shrink(x);if(S.ed!==f)return;f.photo=r;E("");ph();}catch(_){E("This photo could not be opened. Try a JPG or PNG photo.");}};if($("sfpx"))$("sfpx").onclick=()=>{f.photo="";ph();};};ph();
  B.querySelectorAll("[data-f]").forEach(i=>i.oninput=()=>{f[i.dataset.f]=i.value;});B.querySelectorAll(".sfgr input").forEach(i=>i.onchange=()=>{f.g=[...B.querySelectorAll(".sfgr input:checked")].map(x=>x.value);});
  $("sfbk").onclick=()=>{if(JSON.stringify(f)!==was&&!confirm("Leave without saving the changes?"))return;draw();};
  const save=async more=>{const m=!f.g.length?err("no_group"):!f.n.trim()&&!f.ar.trim()?err("no_name"):f.mail.trim()&&!mailOk(f.mail.trim())?"Check the email.":"";E(m);if(m)return;const bs=B.querySelectorAll("button");bs.forEach(b=>b.disabled=true);
    try{const {id,...x}=f;await admApi("staff_save",{p_id:id,p_person:x});await load().catch(()=>{});lxToast("Saved");if(S.ed!==f||!$("sfbody"))return;if(more){edit({g:f.g});$("sfbody").querySelector('[data-f="ar"]').focus();}else draw();}catch(e){E(err(e));bs.forEach(b=>b.disabled=false);}};
  $("sfsv").onclick=()=>save(false);if($("sfsn"))$("sfsn").onclick=()=>save(true);
  if($("sfrm"))$("sfrm").onclick=async()=>{if(!confirm(`Remove ${main(p)} from the staff list? This does not change their login account.`))return;try{await admApi("staff_del",{p_id:p.id});S.L=S.L.filter(x=>x.id!==p.id);lxToast("Removed");draw();}catch(e){E(err(e));}};}
/* a small square photo, cut around the upper middle where the face usually is */
async function shrink(x){const u=URL.createObjectURL(x);try{const im=new Image();im.src=u;await im.decode();const w=im.naturalWidth,h=im.naturalHeight,s=Math.min(w,h);for(const [z,q] of [[240,.8],[240,.6],[180,.6]]){const c=document.createElement("canvas");c.width=c.height=z;const k=c.getContext("2d");k.fillStyle="#fff";k.fillRect(0,0,z,z);k.drawImage(im,(w-s)/2,(h-s)*.25,s,s,0,0,z,z);const r=c.toDataURL("image/jpeg",q);if(r.length<40000)return r;}throw 0;}finally{URL.revokeObjectURL(u);}}
/* copied Excel rows arrive with tabs between the cells */
function rows(t,g){return t.split(/\r?\n/).map((l,i)=>[l,i+1]).filter(x=>x[0].trim()).map(([l,at])=>{const [n,t2,s,m,p]=(l.includes("\t")?l.split("\t"):l.split(/\s*[,،;|]\s*/)).map(x=>x.trim().replace(/^"|"$/g,"")),A=/[\u0600-\u06FF]/;
  return {at,g:[g],n:A.test(n)?"":n||"",ar:A.test(n)?n:"",t:A.test(t2||"")?"":t2||"",tar:A.test(t2||"")?t2:"",sub:s||"",mail:m||"",tel:p||""};});}
function many(){const f={g:"teacher",t:""};
  shell("Paste a list","لصق قائمة",`<p>Copy the rows from Excel and paste them here. Put one person on each line, in this order: name, job title, subject, email, phone. Only the name is needed.</p><div class="sfform"><label>Group ${ar("المجموعة")}<select id="sfmg">${G.map(g=>`<option value="${g[0]}"${g[0]===f.g?" selected":""}>${g[1]} · ${g[2]}</option>`).join("")}</select></label><label class="w">List ${ar("القائمة")}<textarea id="sfmt" rows="8" dir="auto"></textarea></label></div><div id="sfmp"></div><p id="sferr" role="alert"></p><button type="button" class="pbtn" id="sfmo" disabled>Add</button>`);
  $("sfbk").onclick=()=>{if(f.t.trim()&&!confirm("Leave without adding this list?"))return;draw();};let R=[];
  const see=()=>{f.g=$("sfmg").value;f.t=$("sfmt").value;R=rows(f.t,f.g);const no=R.findIndex(r=>!r.n&&!r.ar),dup=R.filter(r=>S.L.some(p=>fold(main(p))===fold(r.ar||r.n)||r.n&&fold(p.n)===fold(r.n))).length,big=R.length>200;
    $("sfmp").innerHTML=R.length?`<p>${R.length===1?"1 person":`${R.length} people`} found. Check the columns before you add them.${dup?` ${dup===1?"1 name is":`${dup} names are`} already in the staff list.`:""}</p><div class="sfsc"><table><thead><tr><th>Name</th><th>Job title</th><th>Subject</th><th>Email</th><th>Phone</th></tr></thead><tbody>${R.slice(0,8).map(r=>`<tr>${[r.ar||r.n,r.tar||r.t,r.sub,r.mail,r.tel].map(c=>`<td dir="auto">${esc(c)||"—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${R.length>8?`<p>and ${R.length-8} more</p>`:""}`:"";
    $("sferr").textContent=no>=0?`Line ${R[no].at} has no name.`:big?"Paste 200 people or fewer at a time.":"";$("sfmo").disabled=!R.length||no>=0||big;$("sfmo").textContent=R.length?`Add ${R.length===1?"1 person":`${R.length} people`}`:"Add";};
  $("sfmt").oninput=$("sfmg").onchange=see;
  $("sfmo").onclick=async()=>{$("sfmo").disabled=true;try{const r=await admApi("staff_add",{p_people:R.map(({at,...x})=>x)});await load().catch(()=>{});lxToast(`Added: ${r.n}`);draw();}catch(e){if($("sferr")){$("sferr").textContent=err(e);$("sfmo").disabled=false;}}};}
function settings(){shell("Who can see the staff list","من يرى القائمة",`<label class="sfck"><input type="checkbox" id="sfte"${SITE.staffteach===true?" checked":""}> <span>Teachers</span></label><label class="sfck"><input type="checkbox" id="sfstu"${SITE.staffstu===true?" checked":""}> <span>Students (without email and phone)</span></label><p>The admin always sees it, and only the admin can change it.</p><button type="button" class="pbtn" id="sfss">Save</button>`);
  $("sfbk").onclick=draw;$("sfss").onclick=async()=>{const site={...SITE,staffteach:$("sfte").checked,staffstu:$("sfstu").checked};$("sfss").disabled=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;lxToast("Saved");draw();}catch(e){lxToast(err(e),true);if($("sfss"))$("sfss").disabled=false;}};}

/* ---------- entry points ---------- */
async function openStaff(){if(!can())return;hideAllViews();const v=view();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);const id=CAL.uid;S.q="";
  try{await load();}catch(_){if(CAL.uid===id&&v.style.display!=="none"){v.innerHTML=`<div class="panel"><p>Could not open the staff list. Check the internet and try again.</p><button type="button" class="sbtn" id="sfre">Try again</button></div>`;$("sfre").onclick=openStaff;}return;}
  if(CAL.uid!==id||v.style.display==="none")return;draw();}
window.openStaff=openStaff;VIEWS.sfview="#staff";
const off=()=>{const v=$("sfview");S.ed=null;if(v){v.style.display="none";v.innerHTML="";}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#staff"){if(can())openStaff();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();S.L=[];S.q="";return lo.apply(this,arguments);};}
META["School staff"]={c:"#3c6fa8",ar:"منسوبو المدرسة",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="3"/><path d="M6.500 20v-3a5.500 5.500 0 0 1 11 0v3"/><circle cx="4.500" cy="10" r="1.800"/><circle cx="19.500" cy="10" r="1.800"/><path d="M1.800 18v-1.500a3 3 0 0 1 2.700-3M22.200 18v-1.500a3 3 0 0 0-2.700-3"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["School staff"])SK_KEY["School staff"]="tools";
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!=="#staff");if(CAL.user&&(box.id==="tiles"&&CAL.user.t||box.id==="stiles"&&!CAL.user.t)&&can())links=[...links,["School staff","#staff"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#staff"]').forEach(a=>{if(a._sf)return;a._sf=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openStaff();},true);const g=a.querySelector(".go");if(g)g.textContent="Who works in our school →";});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#sfview{width:100%;max-width:1060px}#sfview *{letter-spacing:0}#sfview :is(.sbtn,.pbtn){min-height:44px;text-align:center;justify-content:center}#sfview button:disabled{opacity:.45;cursor:default}
.sfbar,.sfrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.sfbar{margin:14px 0}#sfview .sfbar input{flex:1 1 260px;width:auto}
#sfview :is(input:not([type=checkbox],[type=file]),select,textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}#sfview ::placeholder{color:#5b6b76;opacity:1}
#sfview .sfg{margin-bottom:14px}#sfview .sfg h3{margin:0 0 14px}.sfg ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:20px 24px}.sfg li{display:flex;gap:14px;align-items:flex-start;min-width:0}
.sfp{flex:none;width:68px;height:68px}.sfp :is(img,span){width:100%;height:100%;border-radius:50%;object-fit:cover}.sfp span{display:grid;place-items:center;background:#24506e;color:#fff;font-size:23px;font-weight:600}
.sft{display:grid;justify-items:start;gap:2px;min-width:0;overflow-wrap:anywhere}.sft b{font-size:17px;line-height:1.4}.sft :is(span,small,a){font-size:14px;line-height:1.5}.sft a{color:inherit;text-decoration:underline;text-underline-offset:3px;padding:3px 0}
.sfa{display:flex;gap:4px;margin-top:4px}.sfa button{min-width:40px;min-height:36px;padding:0 10px;border-radius:7px;border:1px solid color-mix(in srgb,currentColor 35%,transparent);background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer}.sfa button:not(:disabled):hover{border-color:currentColor}
.sfform{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:14px 0}.sfform .w{grid-column:1/-1}#sfview .sfform label:not(.sffile){display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;align-content:start;gap:5px;margin:0;font-size:14px;font-weight:600}#sfview .sfform label .ar{justify-self:start}.sfph{grid-column:1/-1;font-size:14px}.sfph .sfrow{margin-top:6px}.sfph img{width:84px;height:84px;border-radius:50%;object-fit:cover}
.sffile{position:relative;display:inline-flex;align-items:center;cursor:pointer}.sffile input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}#sfview .sffile:focus-within{outline:3px solid #e0a100;outline-offset:2px}
.sfgr{border:0;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:2px 18px}.sfgr legend{font-weight:700;padding:0;margin-bottom:6px}.sfgr legend small{font-weight:400;font-size:14px}#sfview :is(.sfgr label,.sfck){display:flex;justify-content:flex-start;align-items:center;gap:10px;min-height:40px;margin:0;font-size:15px;font-weight:400}#sfview :is(.sfgr,.sfck) input{width:22px;height:22px;flex:none;margin:0}
#sfbody p{margin:10px 0}#sferr{font-weight:700;min-height:1.3em}.sfsc{overflow-x:auto}.sfsc table{width:100%;border-collapse:collapse;font-size:14px}.sfsc :is(th,td){text-align:start;padding:8px 10px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}
@media(max-width:640px){.sfform{grid-template-columns:1fr}.sfbar>*{flex:1 1 auto}}
.sfa4{font-size:11pt}.sfa4 h1{font-size:18pt!important;margin:3mm 0!important}.sfa4 table{width:100%;border-collapse:collapse;font-size:10.5pt;line-height:1.4;margin-bottom:5mm;table-layout:fixed}.sfa4 :is(th,td){border:.75pt solid #777;padding:1.2mm 2mm;text-align:right;overflow-wrap:anywhere}.sfa4 th{font-weight:700;background:#eee}.sfa4 tr:first-child th[colspan]{font-size:12pt;background:#ddd}.sfa4 tr{break-inside:avoid}.sfa4 td[dir=ltr]{font-size:9pt}
</style>`);
})();
