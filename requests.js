/* ===== Requests (الطلبات) =====
   One person sends a request to another. It is shown and printed as an A4 sheet, and each approval adds
   the approver's own saved signature. Admin only, until the admin opens it to teachers or students. */
(()=>{
if(!window.HOSTED)return;
const R={tab:"in",L:[],me:null,P:[],ok:false,cur:null,f:null,pad:null};
const KIND={leave:["Leave","إجازة"],early:["Leaving early","استئذان"],supplies:["Supplies","توفير احتياجات"],repair:["Maintenance","صيانة"],letter:["Letter or certificate","خطاب أو إفادة"],other:["Other","طلب آخر"]};
const ST={waiting:["Waiting","قيد الانتظار"],approved:["Approved","تمت الموافقة"],refused:["Not approved","لم تتم الموافقة"],withdrawn:["Withdrawn","تم سحب الطلب"]};
const can=()=>{const u=CAL.user;return !!u&&!u.preview&&(isAdmin()||(u.t?SITE.reqteach===true:SITE.reqstu===true));};
const ar=s=>`<span class="ar">${s}</span>`;
const png=s=>/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s||"")?s:"";
const no=r=>`${new Date(r.at).getFullYear()}-${String(r.id).padStart(4,"0")}`;
const D=s=>/^\d{4}-\d\d-\d\d$/.test(s)?new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8)):new Date(s);
const dAr=s=>D(s).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn",{day:"numeric",month:"long",year:"numeric"});
const dEn=s=>D(s).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const err=e=>{const m=String(e?.message||e);return /no_sign/.test(m)?"Save your signature first, in My signature.":/no_reason/.test(m)?"Write the reason, so the person knows why.":/bad_person/.test(m)?"Choose another person. Each person can sign a request once.":/bad_day/.test(m)?"The last day cannot be before the first day.":/empty/.test(m)?"Write the subject and the details.":/too_many/.test(m)?"You have sent 30 requests today. Try again tomorrow.":/not_allowed/.test(m)?"This request was changed or is no longer open to you. Go back and open it again.":/bad_sign/.test(m)?"This signature is too large. Draw it again.":"Not saved. Check the internet and try again.";};
const view=()=>{let v=$("rqview");if(v)return v;v=document.createElement("section");v.id="rqview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const who=p=>`${p.n}${p.title||p.titleAr?` · ${[p.title,p.titleAr].filter(Boolean).join(" ")}`:""}${p.me?" (me)":""}`;
const chip=s=>`<span class="rqst ${s}">${ST[s][0]} ${ar(ST[s][1])}</span>`;
const opts=(L,s)=>`<option value="">Choose a person · اختر</option>`+L.map(p=>`<option value="${p.key}"${p.key===s?" selected":""}>${esc(who(p))}</option>`).join("");

async function load(){const [s,l]=await Promise.all([admApi("req_start"),admApi("req_list")]);R.me=s.me;R.P=s.people||[];R.L=l||[];R.ok=true;count(R.L.filter(x=>x.wait).length);}

/* ---------- the A4 sheet ---------- */
const head=rows=>{const H=SITE.reqhead||{};return `<header><div><b>${esc(H.ar||BRAND.schoolAr)}</b><span dir="ltr">${esc(H.en||BRAND.school)}</span></div><img src="${H.logo==="sg"?"/img/sg-logo-sm.png":BRAND.logo}" alt=""><dl>${rows.map(x=>`<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("")}</dl></header>`;};
const box=(t,n,g,d,x)=>`<div class="rqsg"><b>${t}</b><span dir="auto">${esc(n)}</span><div class="rqink">${png(g)?`<img src="${png(g)}" alt="Signature of ${esc(n)}">`:x||""}</div><small>${d?dAr(d):"&nbsp;"}</small></div>`;
function sheet(r){const first=r.steps[0];
  return `<article class="rqa4" dir="rtl" lang="ar">${head([["رقم الطلب",`<bdi dir="ltr">${no(r)}</bdi>`],["التاريخ",dAr(r.at)]])}
   <h1>طلب ${esc(KIND[r.kind][1]).replace(/^طلب /,"")}<small dir="ltr">${KIND[r.kind][0]} request</small></h1>
   <p class="rqto">إلى: <b dir="auto">${esc(first.name)}</b> (${esc(first.titleAr)})</p><p>السلام عليكم ورحمة الله وبركاته</p>
   <p class="rqsu">الموضوع: <b dir="auto">${esc(r.subject)}</b></p>${r.from?`<p>الفترة: <b>${dAr(r.from)}</b>${r.to&&r.to!==r.from?` إلى <b>${dAr(r.to)}</b>`:""}</p>`:""}
   <div class="rqbd" dir="auto">${esc(r.body)}</div><p>وتفضلوا بقبول فائق الاحترام والتقدير.</p>
   <section class="rqme">${box("مقدم الطلب",`${r.by}${r.role?` (${r.role})`:""}`,r.sign,r.at)}</section>
   <h2>الموافقات<small dir="ltr">Approvals</small></h2><section class="rqsgs">${r.steps.map(s=>`<div class="rqcell">${box(esc(s.titleAr||s.title),s.name,s.sign,s.at,r.status==="withdrawn"?"":s.d==="waiting"?`<i>بانتظار التوقيع</i>`:"")}<p class="rqdc ${s.d}">${s.d==="approved"?"✓ أوافق":s.d==="refused"?"✕ لا أوافق":""}</p>${s.note?`<p class="rqnt" dir="auto">${esc(s.note)}</p>`:""}</div>`).join("")}</section>
   <footer>الحالة: <b>${ST[r.status][1]}</b></footer></article>`;}
function print(html,title){const old=$("rqprint");if(old)old.remove();const p=document.createElement("div");p.id="rqprint";p.innerHTML=html;document.body.append(p);document.body.classList.add("rqprinting");
  const t=document.title;document.title=title;const done=()=>{document.body.classList.remove("rqprinting");p.remove();document.title=t;removeEventListener("afterprint",done);};addEventListener("afterprint",done);
  Promise.all([...p.querySelectorAll("img")].map(i=>i.decode().catch(()=>{}))).then(()=>window.print());}

async function openOne(id){R.pad=null;const B=$("rqbody");B.innerHTML=`<p>Loading… جارٍ التحميل</p>`;let r;try{r=await admApi("req_get",{p_id:id});}catch(e){B.innerHTML=`<p>${err(e)}</p><button type="button" class="sbtn" id="rqb0">← Back</button>`;$("rqb0").onclick=()=>draw();return;}
  R.cur=r;const mine=r.status==="waiting"&&r.steps.some(s=>s.me&&s.d==="waiting"),left=R.P.filter(p=>p.open&&!p.me&&!r.steps.some(s=>s.name===p.n&&(s.title===p.title||!p.title))&&!(r.by===p.n));
  B.innerHTML=`<div class="rqbar"><button type="button" class="sbtn" id="rqbk">← Back</button>${chip(r.status)}<button type="button" class="sbtn" id="rqpr">Print or save as PDF</button>${r.mine&&r.status==="waiting"?`<button type="button" class="sbtn" id="rqwd">Withdraw this request</button>`:""}</div>
   ${mine?`<div class="rqact"><h3>Your decision ${ar("قرارك")}</h3>${png(R.me.sign)?`<p>If you approve, this signature is added to the sheet: <img class="rqmini" src="${R.me.sign}" alt="Your signature"></p>`:`<p>To approve, you need a saved signature. <button type="button" class="sbtn" id="rqgs">Add my signature</button></p>`}
     <label>Note on the sheet (needed if you do not approve)<textarea id="rqnote" rows="2" maxlength="500" dir="auto"></textarea></label><label>After my approval, send it to (optional)<select id="rqnext">${opts(left)}</select></label><p id="rqerr" role="alert"></p>
     <div class="rqrow"><button type="button" class="pbtn" id="rqyes"${png(R.me.sign)?"":" disabled"}>Approve and sign</button><button type="button" class="sbtn" id="rqno">Do not approve</button></div></div>`:""}
   <div class="rqscroll" id="rqsheet">${sheet(r)}</div>`;
  fit();$("rqbk").onclick=()=>draw();$("rqpr").onclick=()=>print($("rqsheet").innerHTML,`Request ${no(R.cur)}`);
  if($("rqwd"))$("rqwd").onclick=async()=>{if(!confirm("Withdraw this request? Nobody can approve it after that."))return;try{await admApi("req_withdraw",{p_id:id});lxToast("Withdrawn");await load();draw();openOne(id);}catch(e){lxToast(err(e),true);}};
  if($("rqgs"))$("rqgs").onclick=()=>{R.tab="sig";draw();};
  if(mine){const go=async ok=>{const note=$("rqnote").value.trim();if(!ok&&note.length<2){$("rqerr").textContent=err("no_reason");$("rqnote").focus();return;}$("rqyes").disabled=$("rqno").disabled=true;
      try{await admApi("req_decide",{p_id:id,p_ok:ok,p_note:note,p_next:ok&&$("rqnext").value||null});lxToast(ok?"Approved and signed":"Sent: not approved");await load();draw();openOne(id);}catch(e){$("rqerr").textContent=err(e);$("rqno").disabled=false;$("rqyes").disabled=!png(R.me.sign);}};
    $("rqyes").onclick=()=>go(true);$("rqno").onclick=()=>go(false);}}
/* the sheet keeps its A4 shape and becomes smaller on a phone */
function fit(h=$("rqsheet")){const s=h?.querySelector(".rqa4");if(!s||!h.clientWidth)return;s.style.zoom=1;s.style.zoom=Math.min(1,h.clientWidth/s.offsetWidth);}
addEventListener("resize",()=>{if($("rqview")?.style.display!=="none")fit();});

/* ---------- lists, new request, signature, settings ---------- */
function draw(){const v=view(),w=R.L.filter(x=>x.wait).length,T=CAL.user?.t;R.cur=null;
  const tabs=[...(T?[["in",`To sign${w?` (${w})`:""}`,"بانتظار توقيعي"]]:[]),["new","New request","طلب جديد"],["my","My requests","طلباتي"],...(T?[["done","Signed","وقّعتها"]]:[]),...(isAdmin()?[["all","All requests","كل الطلبات"]]:[]),["sig","My signature","توقيعي"],...(isAdmin()?[["set","Settings","الإعدادات"]]:[])];
  if(!tabs.some(t=>t[0]===R.tab))R.tab=tabs[0][0];
  v.innerHTML=`<div class="card tbar fade"><div><h2>Requests ${ar("الطلبات")}</h2><div class="cls">Send a request, sign it, and print it on A4</div></div><button class="out" id="rqout" style="margin-top:0">← Dashboard</button></div>
   <div class="rqtabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" class="sbtn${t[0]===R.tab?" on":""}" aria-selected="${t[0]===R.tab}" data-rt="${t[0]}">${t[1]} ${ar(t[2])}</button>`).join("")}</div><div class="panel" id="rqbody"></div>`;
  $("rqout").onclick=()=>goHome();v.querySelectorAll("[data-rt]").forEach(b=>b.onclick=()=>{R.tab=b.dataset.rt;draw();});
  const B=$("rqbody");if(R.tab==="new")return drawNew(B);if(R.tab==="sig")return drawSig(B);if(R.tab==="set")return drawSet(B);
  const L=R.L.filter(x=>R.tab==="in"?x.wait:R.tab==="my"?x.mine:R.tab==="done"?x.signed:true),E={in:"Nothing is waiting for your signature.",my:"You have not sent a request yet.",done:"You have not signed a request yet.",all:"There are no requests yet."}[R.tab];
  B.innerHTML=L.length?`<ul class="rqls">${L.map(x=>`<li><button type="button" data-o="${x.id}"><span class="rqt"><b dir="auto">${esc(x.subject)}</b><small>${KIND[x.kind][0]} ${ar(KIND[x.kind][1])} · <bdi>${esc(x.by)}</bdi> · ${dEn(x.at)}${x.status==="waiting"&&x.with?` · with <bdi>${esc(x.with)}</bdi>`:""}</small></span>${chip(x.status)}</button></li>`).join("")}</ul>`:`<p>${E}</p>${R.tab==="my"?`<button type="button" class="pbtn" id="rqn1">Write a request</button>`:""}`;
  if($("rqn1"))$("rqn1").onclick=()=>{R.tab="new";draw();};B.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>openOne(+b.dataset.o));}
function drawNew(B){const f=R.f||(R.f={kind:"leave",subject:"",body:"",from:"",to:"",key:""}),P=R.P.filter(p=>p.open&&(!p.me||isAdmin()));
  B.innerHTML=`<div class="rqform"><label>Type ${ar("نوع الطلب")}<select data-f="kind">${Object.entries(KIND).map(([k,x])=>`<option value="${k}"${f.kind===k?" selected":""}>${x[0]} · ${x[1]}</option>`).join("")}</select></label><label>Send to ${ar("إلى")}<select data-f="key">${opts(P,f.key)}</select></label>
   <label class="w">Subject ${ar("الموضوع")}<input data-f="subject" maxlength="160" dir="auto" value="${esc(f.subject)}"></label><label class="w">Details ${ar("التفاصيل")}<textarea data-f="body" rows="6" maxlength="3000" dir="auto">${esc(f.body)}</textarea></label>
   <label>First day (optional)<input type="date" data-f="from" value="${f.from}"></label><label>Last day (optional)<input type="date" data-f="to" value="${f.to}"></label></div>
   <p>${png(R.me?.sign)?`Your signature is added to the sheet. <img class="rqmini" src="${R.me.sign}" alt="Your signature">`:"You have no saved signature, so the sheet shows your name only. You can add one in My signature."}</p><p id="rqerr" role="alert"></p><button type="button" class="pbtn" id="rqsend">Send request</button>`;
  B.querySelectorAll("[data-f]").forEach(i=>i.oninput=()=>{f[i.dataset.f]=i.value;});
  $("rqsend").onclick=async()=>{const m=!f.key?"Choose who receives the request.":f.subject.trim().length<3||f.body.trim().length<3?err("empty"):f.to&&!f.from?"Choose the first day too.":f.to&&f.to<f.from?err("bad_day"):"";$("rqerr").textContent=m;if(m)return;$("rqsend").disabled=true;
    try{const r=await admApi("req_new",{p_kind:f.kind,p_subject:f.subject,p_body:f.body,p_from:f.from||null,p_to:f.to||null,p_key:f.key});R.f=null;lxToast("Request sent");await load();R.tab="my";draw();openOne(r.id);}catch(e){$("rqerr").textContent=err(e);$("rqsend").disabled=false;}};}
function drawSig(B){sigBox(B,R.me?.sign,async s=>{await admApi("req_sign",{p_sign:s});R.me.sign=s;draw();});}
/* the signature box is shared with the self evaluation page */
function sigBox(B,sign,save){const g=png(sign);
  B.innerHTML=`<h3>My signature ${ar("توقيعي")}</h3>${g?`<p>Saved signature:</p><div class="rqsaved"><img src="${g}" alt="Your saved signature"></div>`:`<p>You have no saved signature yet.</p>`}<p>${g?"To change it, sign":"Sign"} in the box with a finger, a pen or the mouse.</p><canvas id="rqpad" width="1200" height="420" aria-label="Signature box"></canvas>
   <p id="rqerr" role="alert"></p><div class="rqrow"><button type="button" class="pbtn" id="rqsv">Save this signature</button><button type="button" class="sbtn" id="rqcl">Clear the box</button><label class="sbtn rqfile">Use a photo of my signature<input type="file" id="rqup" accept="image/*"></label>${g?`<button type="button" class="sbtn" id="rqrm">Remove my saved signature</button>`:""}</div><p><small>Only you can add your signature to a sheet. A new signature does not change sheets you have already signed.</small></p>`;
  const c=$("rqpad"),x=c.getContext("2d",{willReadFrequently:true});x.lineWidth=7;x.lineCap=x.lineJoin="round";x.strokeStyle="#14284b";let on=false,l=null;
  const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];};
  c.onpointerdown=e=>{e.preventDefault();on=true;l=at(e);try{c.setPointerCapture(e.pointerId);}catch(_){}x.beginPath();x.moveTo(...l);x.lineTo(l[0]+.1,l[1]);x.stroke();};
  c.onpointermove=e=>{if(!on)return;const p=at(e);x.beginPath();x.moveTo(...l);x.quadraticCurveTo(...l,(l[0]+p[0])/2,(l[1]+p[1])/2);x.lineTo(...p);x.stroke();l=p;};c.onpointerup=c.onpointercancel=()=>{on=false;};
  $("rqcl").onclick=()=>{x.clearRect(0,0,c.width,c.height);$("rqerr").textContent="";};
  /* a photo: keep the dark ink, drop the paper */
  $("rqup").onchange=async e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const s=Math.min(c.width/im.naturalWidth,c.height/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;x.clearRect(0,0,c.width,c.height);x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,(c.width-w)/2,(c.height-h)/2,w,h);
      const d=x.getImageData(0,0,c.width,c.height),q=d.data,H=new Uint32Array(256);for(let i=0;i<q.length;i+=4)H[(q[i]*3+q[i+1]*6+q[i+2])/10|0]++;let paper=255,sum=0;const half=q.length/8;for(;paper>0&&sum<half;paper--)sum+=H[paper];
      for(let i=0;i<q.length;i+=4){const y=(q[i]*3+q[i+1]*6+q[i+2])/10,a=Math.max(0,Math.min(1,(paper*.78-y)/(paper*.22)));q[i]=20;q[i+1]=40;q[i+2]=75;q[i+3]=a*255;}x.putImageData(d,0,0);$("rqerr").textContent="Check the signature in the box, then save it.";}catch(_){$("rqerr").textContent="This photo could not be opened. Try a JPG or PNG photo.";}URL.revokeObjectURL(u);e.target.value="";};
  $("rqsv").onclick=async()=>{const s=trim(c);if(!s){$("rqerr").textContent="Sign in the box first.";return;}$("rqsv").disabled=true;try{await save(s);lxToast("Signature saved");}catch(e){$("rqerr").textContent=err(e);$("rqsv").disabled=false;}};
  if($("rqrm"))$("rqrm").onclick=async()=>{if(!confirm("Remove your saved signature?"))return;try{await save(null);}catch(e){lxToast(err(e),true);}};}
function trim(c){const q=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let a=c.width,b=c.height,r=-1,d=-1,n=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(q[(y*c.width+x)*4+3]>40){n++;if(x<a)a=x;if(x>r)r=x;if(y<b)b=y;if(y>d)d=y;}
  if(n<400||r-a<40)return null;const p=8,w=r-a+1+2*p,h=d-b+1+2*p,k=Math.min(1,520/w,220/h),o=document.createElement("canvas");o.width=Math.round(w*k);o.height=Math.round(h*k);o.getContext("2d").drawImage(c,a-p,b-p,w,h,0,0,o.width,o.height);return o.toDataURL("image/png");}
function drawSet(B){const H=SITE.reqhead||{};
  B.innerHTML=`<h3>Who can use this page ${ar("من يستخدم الصفحة")}</h3><label class="rqck"><input type="checkbox" id="rqte"${SITE.reqteach===true?" checked":""}> <span>Teachers</span></label><label class="rqck"><input type="checkbox" id="rqstu"${SITE.reqstu===true?" checked":""}> <span>Students</span></label><p>The admin can always use it. A teacher can receive requests only when Teachers is on.</p>
   <h3>Top of the sheet ${ar("رأس الورقة")}</h3><div class="rqform"><label>School name (Arabic)<input id="rqha" dir="rtl" maxlength="120" value="${esc(H.ar||"")}" placeholder="${esc(BRAND.schoolAr)}"></label><label>School name (English)<input id="rqhe" dir="ltr" maxlength="120" value="${esc(H.en||"")}" placeholder="${esc(BRAND.school)}"></label><label>Logo<select id="rqhl"><option value="">School logo</option><option value="sg"${H.logo==="sg"?" selected":""}>Science Gate logo</option></select></label></div><button type="button" class="pbtn" id="rqss">Save</button>
   <h3>Job titles ${ar("المسميات الوظيفية")}</h3><p>The title is printed above the person's signature, for example Principal · مدير المدرسة. Only the admin can change it.</p><div class="rqtt">${R.P.map((p,i)=>`<div><b>${esc(p.n)}</b><input aria-label="Title in English for ${esc(p.n)}" data-te="${i}" maxlength="80" value="${esc(p.title)}" placeholder="Title in English"><input aria-label="Title in Arabic for ${esc(p.n)}" data-ta="${i}" dir="rtl" maxlength="80" value="${esc(p.titleAr)}" placeholder="المسمى بالعربي"><button type="button" class="sbtn" data-ts="${i}">Save title</button></div>`).join("")}</div>`;
  $("rqss").onclick=async()=>{const site={...SITE,reqteach:$("rqte").checked,reqstu:$("rqstu").checked,reqhead:{ar:$("rqha").value.trim(),en:$("rqhe").value.trim(),logo:$("rqhl").value}};$("rqss").disabled=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;await load();lxToast("Saved");draw();}catch(e){lxToast(err(e),true);$("rqss").disabled=false;}};
  B.querySelectorAll("[data-ts]").forEach(b=>b.onclick=async()=>{const i=b.dataset.ts,p=R.P[i],t=B.querySelector(`[data-te="${i}"]`).value.trim(),a=B.querySelector(`[data-ta="${i}"]`).value.trim();b.disabled=true;try{await admApi("req_title",{p_key:p.key,p_title:t,p_title_ar:a});p.title=t;p.titleAr=a;if(p.me){R.me.title=t;R.me.titleAr=a;}lxToast("Title saved");}catch(e){lxToast(err(e),true);}b.disabled=false;});}

/* ---------- entry points ---------- */
async function openRequests(){if(!can())return;hideAllViews();const v=view();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);const id=CAL.uid;R.tab=R.next||"in";R.next=null;
  try{await load();}catch(_){if(CAL.uid===id){v.innerHTML=`<div class="panel"><p>Could not open the requests. Check the internet and try again.</p><button type="button" class="sbtn" id="rqre">Try again</button></div>`;$("rqre").onclick=openRequests;}return;}
  if(CAL.uid!==id||v.style.display==="none")return;if(R.tab==="in"&&!R.L.some(x=>x.wait))R.tab="my";draw();}
window.openRequests=openRequests;window.A4={head,box,print,fit,sigBox,png,dAr,dEn,who,opts,tab:t=>{R.next=t;openRequests();}};VIEWS.rqview="#requests";
const off=()=>{const v=$("rqview");if(v){v.style.display="none";v.innerHTML="";}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#requests"){if(can())openRequests();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){Object.assign(R,{L:[],P:[],me:null,ok:false,cur:null,f:null,n:null,asked:null});const v=$("rqview");if(v){v.style.display="none";v.innerHTML="";}return lo.apply(this,arguments);};}
META["Requests"]={c:"#5b6bc0",ar:"الطلبات",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 9h6M9 12h6"/><path d="M9 17.500c1.200-1.800 2-1.800 2.400 0s1.200 1.300 1.800 0 1.400-.9 2.300 0"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Requests"])SK_KEY["Requests"]="tools";
const label=a=>{const g=a.querySelector(".go");if(g)g.textContent=R.n?`${R.n} waiting for your signature →`:"Send, sign and print →";};
function count(n){R.n=n;document.querySelectorAll('.tile[href="#requests"]').forEach(label);}
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!=="#requests");if(CAL.user&&(box.id==="tiles"&&CAL.user.t||box.id==="stiles"&&!CAL.user.t)&&can())links=[...links,["Requests","#requests"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#requests"]').forEach(a=>{if(a._rq)return;a._rq=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openRequests();},true);label(a);
    if(CAL.user?.t&&HS.token&&R.asked!==HS.token){const t=R.asked=HS.token;admApi("req_count").then(n=>{if(HS.token===t)count(+n||0);}).catch(()=>{});}});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
:is(#rqview,#seview,#trview){width:100%;max-width:1060px}:is(#rqview,#seview,#trview) *{letter-spacing:0}:is(#rqview,#seview,#trview,#sfview,#absview,#ofview) .ar{unicode-bidi:isolate}:is(#rqbody,#sebody,#trbody) h3{margin:22px 0 8px}:is(#rqbody,#sebody,#trbody) h3:first-child{margin-top:0}:is(#rqbody,#sebody,#trbody) p{margin:10px 0}
.rqtabs,.rqrow,.rqbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.rqtabs{margin:14px 0}:is(#rqview,#seview,#trview) .sbtn{min-height:44px}.rqbar{margin-bottom:14px}.rqbar .rqst{margin-inline-end:auto}:is(#rqview,#seview,#trview) button:disabled{opacity:.5;cursor:default}
:is(#rqview,#seview,#trview) :is(input:not([type=checkbox],[type=file]),select,textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}
.rqform{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:12px}.rqform .w{grid-column:1/-1}:is(#rqview,#seview,#trview) :is(.rqform,.rqact) label{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;align-content:start;gap:5px;margin:0;font-size:14px;font-weight:600}:is(#rqview,#seview,#trview) label .ar{justify-self:start}
.rqst{font-size:13px;font-weight:700;padding:5px 12px;border-radius:99px;color:#fff;background:#56616b;white-space:nowrap}.rqst.waiting{background:#8a5a00}.rqst.approved{background:#1b7a4b}.rqst.refused{background:#b42318}:is(#rqview,#seview,#trview) .rqst .ar{color:inherit}
.rqls{list-style:none;margin:0;padding:0}.rqls li+li{border-top:1px solid color-mix(in srgb,currentColor 15%,transparent)}.rqls button{width:100%;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;background:none;border:0;color:inherit;font:inherit;text-align:start;padding:14px 4px;cursor:pointer}.rqls button:hover b{text-decoration:underline}.rqt{display:grid;gap:3px;flex:1 1 260px;min-width:0;overflow-wrap:anywhere}.rqt b{font-size:17px}.rqt small{font-size:14px}
.rqact{display:grid;gap:12px;padding:16px 18px;margin-bottom:16px;border:1px solid color-mix(in srgb,currentColor 30%,transparent);border-radius:10px}.rqact :is(h3,p){margin:0!important}.rqmini{height:44px;max-width:170px;object-fit:contain;background:#fff;border-radius:6px;padding:4px 8px;vertical-align:middle}
:is(#rqerr,#seerr,#trerr){font-weight:700;min-height:1.3em}#rqpad{display:block;width:100%;max-width:700px;aspect-ratio:1200/420;background:#fff;border:2px dashed #8fa0ae;border-radius:10px;touch-action:none;cursor:crosshair}.rqsaved{display:inline-block;background:#fff;border-radius:8px;padding:10px 16px}.rqsaved img{display:block;max-height:110px;max-width:100%}
.rqfile{position:relative;display:inline-flex;align-items:center;cursor:pointer}.rqfile input{position:absolute;inset:0;opacity:0;cursor:pointer}.rqck{display:flex;justify-content:flex-start;gap:10px;align-items:center;margin:8px 0;font-size:16px}.rqck input{width:22px;height:22px;flex:none}
.rqtt>div{display:grid;grid-template-columns:1.2fr 1fr 1fr auto;gap:8px;align-items:center;padding:8px 0;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent)}
@media(max-width:700px){.rqform,.rqtt>div{grid-template-columns:1fr}}
.rqscroll{overflow:hidden}.rqa4,.rqa4 *{font-family:Cairo,Tajawal,Arial,sans-serif!important;color:#111!important;letter-spacing:0!important}
.rqa4{box-sizing:border-box;width:210mm;min-height:297mm;margin:0 auto;padding:14mm 18mm;background:#fff;font-size:12.5pt;line-height:1.65;display:flex;flex-direction:column;text-align:right}.rqa4 *{box-sizing:border-box}.rqa4 p{margin:0 0 2mm!important}
.rqa4 header{display:grid;grid-template-columns:1fr auto 1fr;gap:6mm;align-items:center;padding-bottom:3mm;border-bottom:1.5pt solid #111}.rqa4 header>div{display:grid}.rqa4 header>div b{font-size:15pt}.rqa4 header>div span{font-size:10.5pt;text-align:right}.rqa4 header img{height:22mm;max-width:46mm;object-fit:contain}.rqa4 header dl{margin:0;justify-self:end;font-size:11pt}.rqa4 header dl div{display:flex;gap:3mm}.rqa4 dt{min-width:20mm}.rqa4 dd{margin:0;font-weight:700}
.rqa4 h1{font-size:21pt!important;font-weight:700!important;text-align:center;margin:6mm 0 5mm!important;line-height:1.3}.rqa4 :is(h1,h2) small{display:block;font-size:11pt;font-weight:400}.rqa4 h2{font-size:14pt!important;font-weight:700!important;margin:5mm 0 3mm!important;padding-top:3mm;border-top:.75pt solid #111;text-align:right}.rqa4 h2 small{display:inline;margin-right:3mm}
.rqbd{white-space:pre-wrap;overflow-wrap:anywhere;margin:2mm 0 4mm;text-align:start}.rqme{width:70mm;margin-right:auto;break-inside:avoid}.rqsgs{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}.rqcell{break-inside:avoid;border:.75pt solid #777;padding:3mm;text-align:center}
.rqsg{display:grid;justify-items:center;text-align:center;line-height:1.5}.rqsg>span{font-size:11pt}.rqink{height:17mm;display:grid;place-items:center;width:100%}.rqink img{max-height:17mm;max-width:100%;object-fit:contain}.rqink i{font-style:normal;font-size:10pt;color:#555!important}.rqsg small{font-size:10pt}.rqa4 .rqdc{margin:1mm 0 0!important;font-weight:700}.rqa4 .rqnt{margin:1mm 0 0!important;font-size:10.5pt;line-height:1.5;overflow-wrap:anywhere}.rqa4 footer{display:block;margin-top:auto;padding-top:5mm;font-size:11pt;text-align:right}
#rqprint{display:none}
@media print{body.rqprinting>*:not(#rqprint){display:none!important}html[data-skin][data-theme] body.rqprinting.rqprinting,body.rqprinting,html:has(body.rqprinting):has(body){background:#fff!important;padding:0!important;margin:0!important;min-height:0!important}body.rqprinting #rqprint{display:block}body.rqprinting #rqprint .rqa4{zoom:1!important;width:auto;min-height:0;padding:0;margin:0}body.rqprinting *{print-color-adjust:exact}}
</style><style media="print" id="rqpage"></style>`);
addEventListener("beforeprint",()=>{$("rqpage").textContent=document.body.classList.contains("rqprinting")?"@page{size:A4;margin:14mm 18mm}":"";});
})();
