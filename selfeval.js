/* ===== Self evaluation (التقييم الذاتي) =====
   A teacher rates themself on the 11 points of the Ministry's teacher form, a manager approves with their
   saved signature, and the result prints on A4. Needs requests.js (letterhead, signature box, printing).
   Points, weights and levels: الدليل الإرشادي لإدارة الأداء الوظيفي لشاغلي الوظائف التعليمية، الإصدار الثاني. */
(()=>{
if(!window.HOSTED||!window.A4)return;
const GUIDE="https://moe.gov.sa/ar/reference-and-support/employee-portal/performance";
const PT=[
["أداء الواجبات الوظيفية","Doing job duties",10,["يُظهر الحد الأدنى للواجبات الوظيفية ويتأخر أو يتغيب عن العمل دون مبرر","يُظهر التزامًا محدودًا ويحتاج إلى توجيه مستمر","يلتزم بمتطلبات الواجبات الوظيفية الأساسية ويحافظ على المواعيد","يلتزم التزامًا كاملًا بالأنظمة واللوائح ويبادر بتحمّل المسؤوليات ويدعم زملاءه","يمثل قدوة في الالتزام والانضباط ويبتكر ممارسات تُعتمد كنموذج يحتذى به"]],
["التفاعل مع المجتمع المهني","Working with the professional community",10,["مشاركة محدودة جدًا في الأنشطة المهنية","يُشارك أحيانًا دون فعالية كبيرة","يُشارك بانتظام ويتعاون مع الزملاء عند الحاجة","يُشارك بفاعلية في مجتمعات التعلم المهنية وينقل خبراته للزملاء","يقود مبادرات نوعية (ورش، بحوث، شبكات تعلم) يتم تبنيها على نطاق أوسع"]],
["التفاعل مع أولياء الأمور","Working with parents",10,["يتواصل بشكل محدود جدًا عند الضرورة","يتواصل بشكل متقطع بمعلومات غير كافية","يتواصل عند الحاجة بانتظام مقبول ويُقدّم معلومات واضحة","يُحافظ على تواصل مستمر ودوري ويشركهم في متابعة تعلم أبنائهم","يقود مبادرات ابتكارية للتواصل يتم تبنيها كنموذج متميز"]],
["التنويع في إستراتيجيات التدريس","Using varied teaching strategies",10,["يعتمد فقط على الطرق التقليدية المباشرة","إستراتيجيات تقليدية مع استخدام محدود للطرق الحديثة","إستراتيجيات مناسبة متنوعة بشكل منتظم وقد يواجه صعوبة في التطبيق","إستراتيجيات متنوعة تراعي الفروق الفردية ويشارك خبراته","يبتكر إستراتيجيات جديدة مبنية على الأدلة ويتم اعتمادها كنموذج"]],
["تحسين نتائج المتعلمين","Improving students' results",10,["نادرًا ما يوفر أي دعم للمتعلمين الذين يواجهون صعوبات","بعض الدعم غير كافٍ","يُقدم دعمًا إضافيًا لذوي الأداء الضعيف ويضع أهدافًا","يُشخّص مواطن الضعف ويُطبق خططًا علاجية ويُظهر تحسنًا ملحوظًا","يقود مبادرات نوعية لرفع نتائج التعلم بشكل شامل"]],
["إعداد وتنفيذ خطة التعلم","Preparing and carrying out the learning plan",10,["نادرًا ما يقوم بإعداد خطة التعلم","خطة بأهداف غير واضحة ومواد جاهزة","خطة بأهداف واضحة ومحددة تراعي الفروق الفردية","خطط متكاملة ويُشارك زملاءه في تطويرها وفق نتائج الأداء","يبتكر خطط تعلم مرنة وذكية تُعتمد كنموذج"]],
["توظيف تقنيات ووسائل التعلم المناسبة","Using suitable technology and learning aids",10,["نادرًا ما يستخدم التقنيات والوسائل","استخدام محدود لا يتناسب مع المحتوى","يستخدم أغلب التقنيات والوسائل المناسبة بشكل منتظم","يُوظف التقنيات بفاعلية عالية ويُبادر إلى تدريب زملائه","يبتكر أدوات تعليمية رقمية جديدة ويقود مبادرات تقنية"]],
["تهيئة بيئة تعليمية","Preparing a learning environment",5,["نادرًا ما يخلق بيئة محفزة أو داعمة للتعلم النشط","بيئة تعزز الفهم بشكل جزئي","بيئة تعزز الفهم وتراعي الفروق الفردية","بيئة صفية آمنة ومحفزة ويشجع التعاون والعمل الجماعي","يبتكر بيئات تعليمية إبداعية ويقود مبادرات تعزز الثقافة التعليمية الإيجابية"]],
["الإدارة الصفية","Classroom management",5,["نادرًا ما يُدير الصف بفاعلية","يُدير الصف دون مراعاة القوانين والتعليمات الصفية","يُدير الصف بفاعلية ويوجه المتعلمين لتطبيق القوانين","يُدير الصف بفاعلية ويُشرك المتعلمين في وضع القوانين الصفية","يبتكر نماذج إدارة صفية متقدمة يتم اعتمادها كنموذج"]],
["تحليل نتائج المتعلمين وتشخيص مستوياتهم","Analysing results and finding students' levels",10,["نادرًا ما يقوم بتحليل النتائج بشكل منهجي","تحليل محدود دون أدوات دقيقة","تحليل أساسي باستخدام بعض الأدوات","يجمع بيانات متنوعة ويحللها بانتظام ويُصدر تقارير تشخيصية","يبتكر أدوات تحليل وتشخيص متقدمة ويقود مبادرات"]],
["تنوع أساليب التقويم","Using varied assessment methods",10,["نادرًا ما يستخدم أساليب وأدوات تقييم مناسبة","يعتمد على نوع واحد فقط","أساليب وأدوات مناسبة على أسس علمية","أدوات تقويم متنوعة (كتابية، عملية، إلكترونية) ويقترح تحسينات بناءً على نتائجها","يطور أدوات تقويم مبتكرة ويقود مبادرات"]]];
const LV=[null,["غير مرضٍ","Unsatisfactory"],["بحاجة إلى تطوير","Needs development"],["وافق التوقعات","Met expectations"],["تخطى التوقعات","Exceeded expectations"],["مثالي","Ideal"]];
const TM=[["Whole year","العام كاملًا"],["First term","الفصل الأول"],["Second term","الفصل الثاني"]];
const ST={draft:["Draft","مسودة"],sent:["Waiting for approval","بانتظار الاعتماد"],returned:["Returned for changes","أعيد للتعديل"],approved:["Approved","معتمد"]},SC={draft:"",sent:"waiting",returned:"refused",approved:"approved"};
const {head,box,print,fit,sigBox,png,dAr,dEn,who,opts}=A4;
const S={tab:"my",L:[],P:[],staff:[],me:null,f:null,cur:null,sum:null};
const can=()=>{const u=CAL.user;return !!u&&!u.preview&&!!u.t&&(isAdmin()||SITE.selfteach===true);};
const ar=s=>`<span class="ar">${s}</span>`;
const chip=s=>`<span class="rqst ${SC[s]}">${ST[s][0]} ${ar(ST[s][1])}</span>`;
const thisYear=()=>{const d=new Date();return d.getFullYear()-(d.getMonth()<7?1:0);};
const yr=y=>`${y}/${y+1}`;
const done=m=>PT.filter((_,i)=>m[i+1]?.r).length;
const total=m=>done(m)<11?null:Math.round(PT.reduce((a,p,i)=>a+m[i+1].r*p[2],0))/100;
const lvl=t=>LV[Math.min(5,Math.max(1,Math.floor(t+.5)))];
const err=e=>{const m=String(e?.message||e);return /no_sign/.test(m)?"Save your signature first, in My signature.":/no_reason/.test(m)?"Write what needs to change, so the teacher knows.":/bad_person/.test(m)?"Choose who approves it.":/not_done/.test(m)?"Rate all 11 points first.":/exists/.test(m)?"You already have a self evaluation for this year and term. Choose another term, or open the one in your list.":/not_allowed/.test(m)?"This self evaluation was changed or is no longer open to you. Go back and open it again.":/bad_sign/.test(m)?"This signature is too large. Draw it again.":"Not saved. Check the internet and try again.";};
const view=()=>{let v=$("seview");if(v)return v;v=document.createElement("section");v.id="seview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
async function load(){const s=await admApi("self_start");S.me=s.me;S.P=s.people||[];S.staff=s.staff||[];S.L=s.list||[];count(S.L.filter(x=>x.wait).length);}

/* ---------- the A4 sheet ---------- */
function sheet(e){const t=total(e.marks),txt=(a,en,s)=>`<section class="sebx"><h2>${a}<small dir="ltr">${en}</small></h2><div class="rqbd" dir="auto">${esc(s)||"—"}</div></section>`;
  return `<article class="rqa4 sea4" dir="rtl" lang="ar">${head([["العام الدراسي",`<bdi dir="ltr">${yr(e.year)}</bdi>`],["الفترة",TM[e.term][1]],["التاريخ",dAr(e.sentAt||e.at)]])}
   <h1>نموذج التقييم الذاتي للمعلم<small dir="ltr">Teacher self evaluation</small></h1>
   <p class="sewho"><span>الاسم: <b dir="auto">${esc(e.n)}</b></span><span>الوظيفة: <b dir="auto">${esc(e.titleAr||"المعلم")}</b></span>${e.subject?`<span>المادة: <b dir="auto">${esc(e.subject)}</b></span>`:""}</p>
   <table><thead><tr><th>م</th><th>عنصر التقييم</th><th>الوزن</th><th>التقدير (1–5)</th><th>الشواهد</th></tr></thead><tbody>${PT.map((p,i)=>{const m=e.marks[i+1]||{};return `<tr><td>${i+1}</td><td>${p[0]}</td><td>${p[2]}%</td><td><b>${m.r||"—"}</b></td><td dir="auto">${esc(m.e||"")}</td></tr>`;}).join("")}</tbody></table>
   <p class="setot"><span>التقدير العام: <b>${t==null?"—":`${t.toFixed(2)} من 5`}</b></span><span>المستوى: <b>${t==null?"—":lvl(t)[0]}</b></span></p>
   ${txt("نقاط القوة","Strengths",e.strong)}${txt("الجوانب التي تحتاج إلى التحسين","Points to improve",e.better)}${txt("الأهداف التطويرية","Development goals",e.goals)}
   <section class="sesg">${box("المعلم",e.n,e.sign,e.sentAt)}<div>${box(esc(e.revTitleAr||"المدير المباشر"),e.rev,e.revSign,e.status==="approved"?e.revAt:null,e.status==="sent"?"<i>بانتظار الاعتماد</i>":"")}${e.status==="approved"?`<p class="rqdc">✓ معتمد</p>`:""}${e.note&&e.status!=="sent"?`<p class="rqnt" dir="auto">${esc(e.note)}</p>`:""}</div></section>
   <footer>هذا التقييم رأي المعلم في أدائه، ولا يدخل في احتساب درجة التقييم النهائي. العناصر والأوزان من الدليل الإرشادي لإدارة الأداء الوظيفي لشاغلي الوظائف التعليمية، الإصدار الثاني، وزارة التعليم.</footer></article>`;}

/* ---------- one self evaluation: read, approve, print ---------- */
const wait=B=>{B.innerHTML="<p>Loading… جارٍ التحميل</p>";};
async function openOne(id,show){const B=$("sebody");wait(B);let e;try{e=await admApi("self_get",{p_id:id});}catch(x){if(!B.isConnected)return;B.innerHTML=`<p>${err(x)}</p><button type="button" class="sbtn" id="seb0">← Back</button>`;$("seb0").onclick=()=>draw();return;}
  if(!B.isConnected)return;
  if(e.mine&&!show&&(e.status==="draft"||e.status==="returned")){S.f={id:e.id,year:e.year,term:e.term,subject:e.subject,marks:e.marks||{},strong:e.strong,better:e.better,goals:e.goals,status:e.status,note:e.note,rev:e.rev,key:S.P.find(p=>p.key===S.key)?.key||(S.P.length===1?S.P[0].key:"")};S.tab="form";draw();return;}
  S.cur=e;const g=png(S.me.sign),edit=e.mine&&(e.status==="draft"||e.status==="returned");
  B.innerHTML=`<div class="rqbar"><button type="button" class="sbtn" id="sebk">← Back${edit?" to the form":""}</button>${chip(e.status)}<button type="button" class="sbtn" id="sepr">Print or save as PDF</button>${e.mine&&e.status==="sent"?`<button type="button" class="sbtn" id="setb">Take it back to edit</button>`:""}</div>
   ${e.can?`<div class="rqact"><h3>Your decision ${ar("قرارك")}</h3>${g?`<p>If you approve, this signature is added to the sheet: <img class="rqmini" src="${g}" alt="Your signature"></p>`:`<p>To approve, you need a saved signature. <button type="button" class="sbtn" id="segs">Add my signature</button></p>`}
     <label>Note on the sheet (needed if you return it)<textarea id="senote" rows="2" maxlength="500" dir="auto"></textarea></label><p id="seerr" role="alert"></p>
     <div class="rqrow"><button type="button" class="pbtn" id="seyes"${g?"":" disabled"}>Approve and sign</button><button type="button" class="sbtn" id="seno">Return for changes</button></div></div>`:""}
   <div class="rqscroll" id="sesheet">${sheet(e)}</div>`;
  fit($("sesheet"));$("sebk").onclick=()=>edit?openOne(id):draw();$("sepr").onclick=()=>print($("sesheet").innerHTML,`Self evaluation ${e.n} ${e.year}-${e.year+1}`);
  if($("setb"))$("setb").onclick=async()=>{if(!confirm("Take it back? You can change it and send it again."))return;try{await admApi("self_back",{p_id:id});await load();openOne(id);}catch(x){lxToast(err(x),true);}};
  if($("segs"))$("segs").onclick=()=>{S.tab="sig";draw();};
  if(e.can){const go=async ok=>{const note=$("senote").value.trim();if(!ok&&note.length<2){$("seerr").textContent=err("no_reason");$("senote").focus();return;}$("seyes").disabled=$("seno").disabled=true;
      try{await admApi("self_decide",{p_id:id,p_ok:ok,p_note:note});lxToast(ok?"Approved and signed":"Returned for changes");await load();draw();openOne(id,true);}catch(x){if(!$("seerr"))return;$("seerr").textContent=err(x);$("seno").disabled=false;$("seyes").disabled=!g;}};
    $("seyes").onclick=()=>go(true);$("seno").onclick=()=>go(false);}}
addEventListener("resize",()=>{if($("sesheet"))fit($("sesheet"));});

/* ---------- the form: saved by itself while the teacher writes ---------- */
let timer=0,busy=null;
const state=(t,bad)=>{const s=$("sesv");if(s){s.textContent=t;s.classList.toggle("bad",!!bad);}};
function touch(){const f=S.f;if(!f)return;f.dirty=(f.dirty||0)+1;state("Saving…");clearTimeout(timer);timer=setTimeout(()=>flush().catch(()=>{}),1200);}
/* one save at a time, always with the newest text */
async function flush(){clearTimeout(timer);const f=S.f;if(!f)return;while(busy)await busy.catch(()=>{});if(!f.dirty)return;const n=f.dirty;
  busy=(async()=>{const r=await admApi("self_save",{p_id:f.id||null,p_year:f.year,p_term:f.term,p_subject:f.subject,p_marks:f.marks,p_strong:f.strong,p_better:f.better,p_goals:f.goals});f.id=r.id;if(f.dirty===n)f.dirty=0;})();
  try{await busy;busy=null;if(S.f===f&&!f.dirty)state("Saved ✓");}catch(x){busy=null;if(S.f===f)state(err(x),true);throw x;}if(f.dirty)return flush();}
function drawForm(B){const f=S.f,Y=thisYear(),ys=[...new Set([Y-1,Y,Y+1,f.year])].sort();
  B.innerHTML=`<div class="rqbar"><button type="button" class="sbtn" id="sebk">← Back</button>${chip(f.status)}<span id="sesv" role="status">${f.dirty?"Saving…":f.id?"Saved ✓":"Nothing saved yet"}</span></div>
   ${f.status==="returned"&&f.note?`<div class="rqact"><h3>${esc(f.rev)} asked for changes</h3><p dir="auto">${esc(f.note)}</p></div>`:""}
   <p>Choose a rating from 1 to 5 for each point, and write what shows it (الشواهد). This is your own opinion of your work. It does not count in the official final score.</p>
   <div class="rqform se3"><label>School year ${ar("العام الدراسي")}<select data-f="year">${ys.map(y=>`<option value="${y}"${y===f.year?" selected":""}>${yr(y)}</option>`).join("")}</select></label><label>Term ${ar("الفترة")}<select data-f="term">${[1,2,0].map(t=>`<option value="${t}"${t===f.term?" selected":""}>${TM[t][0]} · ${TM[t][1]}</option>`).join("")}</select></label><label>Subject ${ar("المادة")}<input data-f="subject" maxlength="80" dir="auto" value="${esc(f.subject)}"></label></div>
   <ol class="sepl">${PT.map((p,i)=>{const n=i+1,m=f.marks[n]||{};return `<li data-p="${n}"><div class="seh"><h3 id="sep${n}"><span dir="rtl" lang="ar">${n}. ${p[0]}</span><small>${p[1]} · ${p[2]}%</small></h3><div class="ser" role="radiogroup" aria-labelledby="sep${n}">${[1,2,3,4,5].map(r=>`<label><input type="radio" name="ser${n}" value="${r}"${m.r===r?" checked":""} aria-label="${r}, ${LV[r][1]}"><span>${r}</span></label>`).join("")}</div></div><p class="sed" aria-live="polite"></p>
     <details><summary>What each rating means</summary><ol dir="rtl" lang="ar">${p[3].map((d,k)=>`<li><b>${LV[k+1][0]}:</b> ${d}</li>`).join("")}</ol></details><label class="see">Evidence ${ar("الشواهد")}<input data-e="${n}" maxlength="300" dir="auto" value="${esc(m.e||"")}"></label></li>`;}).join("")}</ol>
   <p class="setotal" id="setotal" aria-live="polite"></p>
   <div class="rqform">${[["strong","Strengths","نقاط القوة"],["better","Points to improve","الجوانب التي تحتاج إلى التحسين"],["goals","Development goals","الأهداف التطويرية"]].map(x=>`<label class="w">${x[1]} ${ar(x[2])}<textarea data-f="${x[0]}" rows="3" maxlength="1000" dir="auto">${esc(f[x[0]])}</textarea></label>`).join("")}<label class="w">Send to, for approval ${ar("يعتمده")}<select id="sekey">${opts(S.P,f.key)}</select></label></div>
   ${S.P.length?"":`<p>Nobody can approve yet. The admin adds job titles in Requests, Settings.</p>`}<p>${png(S.me.sign)?`Your signature is added when you send it: <img class="rqmini" src="${S.me.sign}" alt="Your signature">`:`You need a saved signature to send it. <button type="button" class="sbtn" id="segs">Add my signature</button>`}</p><p id="seerr" role="alert"></p>
   <div class="rqrow"><button type="button" class="pbtn" id="sesend">Sign and send</button><button type="button" class="sbtn" id="sepv">See the A4 sheet</button>${f.status==="draft"?`<button type="button" class="sbtn" id="sedl">Delete this draft</button>`:""}</div>`;
  const desc=n=>{const r=f.marks[n]?.r,li=B.querySelector(`[data-p="${n}"]`);li.querySelector(".sed").innerHTML=r?`<b>${LV[r][1]} ${ar(LV[r][0])}</b><span dir="rtl" lang="ar">${PT[n-1][3][r-1]}</span>`:"";},tot=()=>{const t=total(f.marks);$("setotal").innerHTML=t==null?`${done(f.marks)} of 11 points rated`:`Total: <b>${t.toFixed(2)} of 5</b> · ${lvl(t)[1]} ${ar(lvl(t)[0])}`;};
  PT.forEach((_,i)=>desc(i+1));tot();
  B.querySelectorAll(".ser input").forEach(x=>x.onchange=()=>{const n=+x.name.slice(3);f.marks[n]={...(f.marks[n]||{e:""}),r:+x.value};desc(n);tot();touch();});
  B.querySelectorAll("[data-e]").forEach(x=>x.oninput=()=>{const n=x.dataset.e;f.marks[n]={...(f.marks[n]||{r:null}),e:x.value};touch();});
  B.querySelectorAll("[data-f]").forEach(x=>x.oninput=()=>{const k=x.dataset.f;f[k]=k==="year"||k==="term"?+x.value:x.value;touch();});
  $("sekey").onchange=()=>{S.key=f.key=$("sekey").value;};
  const safe=async go=>{try{await flush();await go();}catch(x){if($("seerr"))$("seerr").textContent=err(x);}};
  $("sebk").onclick=()=>safe(async()=>{S.f=null;S.tab="my";wait(B);await load().catch(()=>{});draw();});
  if($("segs"))$("segs").onclick=()=>safe(()=>{S.tab="sig";draw();});
  $("sepv").onclick=()=>safe(()=>f.id?openOne(f.id,true):($("seerr").textContent="Rate a point first."));
  if($("sedl"))$("sedl").onclick=async()=>{if(!confirm("Delete this draft? It cannot be brought back."))return;clearTimeout(timer);while(busy)await busy.catch(()=>{});f.dirty=0;try{if(f.id)await admApi("self_del",{p_id:f.id});S.f=null;S.tab="my";await load();draw();}catch(x){$("seerr").textContent=err(x);}};
  $("sesend").onclick=()=>{const miss=PT.findIndex((_,i)=>!f.marks[i+1]?.r),m=miss>=0?`Rate point ${miss+1} first. All 11 points need a rating.`:!f.key?err("bad_person"):!png(S.me.sign)?err("no_sign"):"";$("seerr").textContent=m;if(miss>=0){const q=B.querySelector(`[data-p="${miss+1}"]`);q.scrollIntoView({block:"center"});q.querySelector("input").focus({preventScroll:true});lxToast(m,true);}if(m)return;
    $("sesend").disabled=true;safe(async()=>{await admApi("self_send",{p_id:f.id,p_key:f.key});const id=f.id;S.f=null;S.tab="my";lxToast("Sent for approval");await load();draw();openOne(id);}).finally(()=>{if($("sesend"))$("sesend").disabled=false;});};}

/* ---------- lists, summary, settings ---------- */
function list(L,empty,names){return L.length?`<ul class="rqls">${L.map(x=>`<li><button type="button" data-o="${x.id}"><span class="rqt"><b dir="auto">${names?esc(x.n):`${yr(x.year)} · ${TM[x.term][0]}`}</b><small>${names?`${yr(x.year)} · ${TM[x.term][0]}`:ar(TM[x.term][1])} · ${dEn(x.at)}${x.score!=null?` · ${(+x.score).toFixed(2)} of 5`:""}${x.status==="sent"&&x.with?` · with <bdi>${esc(x.with)}</bdi>`:""}</small></span>${chip(x.status)}</button></li>`).join("")}</ul>`:`<p>${empty}</p>`;}
function draw(){const v=view(),w=S.L.filter(x=>x.wait).length,A=isAdmin(),tabs=[["my","My self evaluation","تقييمي الذاتي"],...(w||A||S.L.some(x=>!x.mine)?[["in",`To approve${w?` (${w})`:""}`,"بانتظار اعتمادي"]]:[]),...(A?[["sum","Summary","الملخص"]]:[]),["sig","My signature","توقيعي"],...(A?[["set","Settings","الإعدادات"]]:[])],on=S.tab==="form"?"my":S.tab;
  if(S.tab!=="form"&&!tabs.some(t=>t[0]===S.tab))S.tab="my";if(S.tab==="form"&&!S.f)S.tab="my";S.cur=null;
  v.innerHTML=`<div class="card tbar fade"><div><h2>Self evaluation ${ar("التقييم الذاتي")}</h2><div class="cls">Rate your work on the Ministry's 11 points, and print it on A4</div></div><button class="out" id="seout" style="margin-top:0">← Dashboard</button></div>
   <div class="rqtabs" role="tablist">${tabs.map(t=>`<button type="button" role="tab" class="sbtn${t[0]===on?" on":""}" aria-selected="${t[0]===on}" data-st="${t[0]}">${t[1]} ${ar(t[2])}</button>`).join("")}</div><div class="panel" id="sebody"></div>`;
  const leave=go=>async()=>{if(S.tab==="form"&&S.f?.dirty){try{await flush();}catch(x){if(!confirm(`${err(x)}\n\nLeave without saving the last changes?`))return;S.f.dirty=0;}}go();};
  $("seout").onclick=leave(()=>goHome());v.querySelectorAll("[data-st]").forEach(b=>b.onclick=leave(async()=>{if(S.tab==="form")await load().catch(()=>{});const t=b.dataset.st,back=t==="my"&&S.f&&S.tab==="sig";if(t!=="sig"&&!back)S.f=null;S.tab=back?"form":t;draw();}));
  const B=$("sebody");if(S.tab==="form")return drawForm(B);if(S.tab==="sum")return drawSum(B);if(S.tab==="set")return drawSet(B);
  if(S.tab==="sig")return sigBox(B,S.me.sign,async s=>{await admApi("self_sign",{p_sign:s});S.me.sign=s;if(S.f)S.tab="form";draw();});
  const mine=S.tab==="my",L=S.L.filter(x=>mine?x.mine:x.wait),O=mine?[]:S.L.filter(x=>!x.wait&&!x.mine);
  B.innerHTML=mine?`${list(L,"You have not started a self evaluation yet.")}<p><button type="button" class="pbtn" id="senew">Start a self evaluation</button></p><p><small>The points and weights come from the <a href="${GUIDE}" target="_blank" rel="noopener">Ministry of Education guide</a>, second edition.</small></p>`:`${list(L,"Nothing is waiting for your approval.",true)}${O.length?`<h3>Others ${ar("أخرى")}</h3>${list(O,"",true)}`:""}`;
  if($("senew"))$("senew").onclick=()=>{const y=thisYear(),free=[new Date().getMonth()<7&&new Date().getMonth()>0?2:1,1,2,0].find(t=>!S.L.some(x=>x.mine&&x.year===y&&x.term===t));S.f={id:null,year:y,term:free??0,subject:"",marks:{},strong:"",better:"",goals:"",status:"draft",key:S.P.length===1?S.P[0].key:""};S.tab="form";draw();scrollTo(0,0);};
  B.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>openOne(+b.dataset.o));}
function drawSum(B){const q=S.sum||(S.sum={year:S.L[0]?.year||thisYear(),term:S.L[0]?.term??1}),ys=[...new Set([thisYear(),q.year,...S.L.map(x=>x.year)])].sort(),L=S.L.filter(x=>x.year===q.year&&x.term===q.term&&x.status!=="draft"),rows=[...S.staff.map(p=>({n:p.n,x:L.find(x=>x.key===p.key)})),...L.filter(x=>!S.staff.some(p=>p.key===x.key)).map(x=>({n:x.n,x}))],R=L.filter(x=>x.status!=="returned"&&x.r?.every(Boolean)),
    avg=PT.map((p,i)=>({p,i,a:R.length?R.reduce((s,x)=>s+x.r[i],0)/R.length:0}));
  B.innerHTML=`<div class="rqform se3"><label>School year<select id="sesy">${ys.map(y=>`<option value="${y}"${y===q.year?" selected":""}>${yr(y)}</option>`).join("")}</select></label><label>Term<select id="sest">${[1,2,0].map(t=>`<option value="${t}"${t===q.term?" selected":""}>${TM[t][0]} · ${TM[t][1]}</option>`).join("")}</select></label></div>
   <h3>Teachers ${ar("المعلمون")}</h3><div class="sesc"><table class="setb"><thead><tr><th>Name</th><th>Status</th><th>Total of 5</th><th>Level</th></tr></thead><tbody>${rows.map(r=>`<tr><td dir="auto">${r.x?`<button type="button" class="selk" data-o="${r.x.id}">${esc(r.n)}</button>`:esc(r.n)}</td><td>${r.x?chip(r.x.status):"Not sent yet"}</td><td>${r.x?.score!=null?(+r.x.score).toFixed(2):"—"}</td><td>${r.x?.score!=null?`${lvl(+r.x.score)[1]} ${ar(lvl(+r.x.score)[0])}`:"—"}</td></tr>`).join("")||`<tr><td colspan="4">There are no teachers yet.</td></tr>`}</tbody></table></div>
   ${R.length?`<h3>Average of each point ${ar("متوسط كل عنصر")}</h3><p>Lowest first. These are good topics for training. ${R.length===1?"1 self evaluation is counted.":`${R.length} self evaluations are counted.`}</p><ul class="seav">${[...avg].sort((a,b)=>a.a-b.a||a.i-b.i).map(o=>`<li><span dir="rtl" lang="ar">${o.p[0]}</span><small>${o.p[1]}</small><i aria-hidden="true"><u style="width:${o.a*20}%"></u></i><b>${o.a.toFixed(1)}</b></li>`).join("")}</ul>`:""}`;
  $("sesy").onchange=()=>{q.year=+$("sesy").value;drawSum(B);};$("sest").onchange=()=>{q.term=+$("sest").value;drawSum(B);};B.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>openOne(+b.dataset.o));}
function drawSet(B){B.innerHTML=`<h3>Who can use this page ${ar("من يستخدم الصفحة")}</h3><label class="rqck"><input type="checkbox" id="sete"${SITE.selfteach===true?" checked":""}> <span>Teachers</span></label><p>The admin can always use it. Students never see it.</p><button type="button" class="pbtn" id="sess">Save</button>
   <h3>Who can approve ${ar("من يعتمد")}</h3><p>The admin, and each teacher with a job title, for example Principal · مدير المدرسة. Titles, the school name and the logo on the sheet are set in Requests.</p><ul>${S.P.map(p=>`<li dir="auto">${esc(who(p))}</li>`).join("")}</ul><button type="button" class="sbtn" id="serq">Open Requests settings</button>`;
  $("sess").onclick=async()=>{const site={...SITE,selfteach:$("sete").checked};$("sess").disabled=true;try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;await load();lxToast("Saved");draw();}catch(e){lxToast(err(e),true);$("sess").disabled=false;}};$("serq").onclick=()=>A4.tab("set");}

/* ---------- entry points ---------- */
async function openSelf(){if(!can())return;hideAllViews();const v=view();v.style.display="block";v.innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;scrollTo(0,0);const id=CAL.uid;S.tab="my";S.f=null;
  try{await load();}catch(_){if(CAL.uid===id&&v.style.display!=="none"){v.innerHTML=`<div class="panel"><p>Could not open the self evaluation. Check the internet and try again.</p><button type="button" class="sbtn" id="sere">Try again</button></div>`;$("sere").onclick=openSelf;}return;}
  if(CAL.uid!==id||v.style.display==="none")return;if(S.L.some(x=>x.wait))S.tab="in";draw();}
window.openSelf=openSelf;VIEWS.seview="#selfeval";
const off=()=>{if(S.f?.dirty&&HS.token)flush().catch(()=>lxToast("The last changes in your self evaluation were not saved.",true));const v=$("seview");if(v){v.style.display="none";v.innerHTML="";}};
addEventListener("beforeunload",e=>{if(S.f?.dirty)e.preventDefault();});
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u==="#selfeval"){if(can())openSelf();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();clearTimeout(timer);Object.assign(S,{L:[],P:[],staff:[],me:null,f:null,cur:null,sum:null,key:null,n:null,asked:null});return lo.apply(this,arguments);};}
META["Self evaluation"]={c:"#2f7d6b",ar:"التقييم الذاتي",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h14v18H5z"/><path d="M8 8l1.200 1.200L11.500 7M8 13l1.200 1.200L11.500 12M14 8.500h2.500M14 13.500h2.500M8 17.500h8.500"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY["Self evaluation"])SK_KEY["Self evaluation"]="tools";
const label=a=>{const g=a.querySelector(".go");if(g)g.textContent=S.n?`${S.n} waiting for your approval →`:"Rate your work and print →";};
function count(n){S.n=n;document.querySelectorAll('.tile[href="#selfeval"]').forEach(label);}
{const rt=renderTiles;renderTiles=function(box,links){
  if(Array.isArray(links)){links=links.filter(x=>x[1]!=="#selfeval");if(box.id==="tiles"&&can())links=[...links,["Self evaluation","#selfeval"]];}
  const r=rt.call(this,box,links);box.querySelectorAll('a[href="#selfeval"]').forEach(a=>{if(a._se)return;a._se=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openSelf();},true);label(a);
    if(HS.token&&S.asked!==HS.token){const t=S.asked=HS.token;admApi("self_count").then(n=>{if(HS.token===t)count(+n||0);}).catch(()=>{});}});return r;};}

document.head.insertAdjacentHTML("beforeend",`<style>
#seview{width:100%;max-width:1060px}#seview *{letter-spacing:0}#sebody h3{margin:22px 0 8px}#sebody h3:first-child{margin-top:0}#sebody p{margin:10px 0}#sebody a{color:inherit;text-decoration:underline}
#sesv{font-size:14px;font-weight:600}.rqbar:has(#sesv) .rqst{margin-inline-end:0}#sesv.bad{flex-basis:100%;font-weight:700}
.rqform.se3{grid-template-columns:repeat(3,1fr)}
.sepl{list-style:none;margin:18px 0 0;padding:0}.sepl>li{padding:16px 0;border-top:1px solid color-mix(in srgb,currentColor 22%,transparent)}.seh{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between}#sebody .seh h3{margin:0;display:grid;justify-items:start;gap:2px;font-size:18px;line-height:1.5}.seh small{font-size:14px;font-weight:400}
.ser{display:flex;gap:6px}#seview .ser label{margin:0;position:relative;cursor:pointer;display:block}.ser input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}#seview .ser input{min-height:0;padding:0}.ser span{display:grid;place-items:center;width:46px;height:46px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font-weight:700;font-size:17px}.ser input:checked+span{background:#1f6f5c;border-color:#1f6f5c;color:#fff}.ser input:focus-visible+span{outline:3px solid #e0a100;outline-offset:2px}
#sebody .sed{display:grid;gap:2px;margin:10px 0 0;font-size:15px}.sed:empty{display:none!important}.sed span[dir]{justify-self:start;text-align:right}#sebody details{margin:10px 0}#sebody summary{cursor:pointer;font-size:14px;font-weight:600;min-height:32px;display:inline-flex;align-items:center;text-decoration:underline}#sebody details ol{margin:6px 0;padding:0 22px 0 0;font-size:15px;line-height:1.8;text-align:right}
#seview .see{display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;gap:5px;margin:0;font-size:14px;font-weight:600}#sebody .setotal{font-size:19px;padding:16px 0;border-block:1px solid color-mix(in srgb,currentColor 22%,transparent);margin:0 0 18px}
.sesc{overflow-x:auto}.setb{width:100%;border-collapse:collapse;font-size:15px}.setb :is(th,td){text-align:start;padding:11px 10px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}.selk{background:none;border:0;color:inherit;font:inherit;font-weight:700;text-decoration:underline;cursor:pointer;min-height:32px;padding:0}
.seav{list-style:none;margin:0;padding:0}.seav li{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1.3fr) minmax(80px,1fr) 34px;gap:4px 14px;align-items:center;padding:8px 0}.seav small{font-size:14px}.seav i{height:10px;border-radius:5px;background:color-mix(in srgb,currentColor 18%,transparent);overflow:hidden}.seav u{display:block;height:100%;background:#3fa58b}
@media(max-width:700px){.rqform.se3{grid-template-columns:1fr}.ser{width:100%}#seview .ser label{flex:1}.ser span{width:100%}.seav li{grid-template-columns:1fr 34px}.seav :is(span,small){grid-column:1/-1;justify-self:start}}
.sea4{font-size:11pt;line-height:1.5}.sea4 header img{height:18mm}.sea4 h1{font-size:17pt!important;margin:3mm 0 2mm!important}.sea4 h1 small{font-size:10pt;margin-top:1mm}.sewho,.setot{display:flex;flex-wrap:wrap;gap:1mm 10mm}
.sea4 table{width:100%;border-collapse:collapse;font-size:10pt;line-height:1.4}.sea4 :is(th,td){border:.75pt solid #777;padding:1mm 2mm;text-align:right;overflow-wrap:anywhere}.sea4 th{font-weight:700;background:#eee}.sea4 :is(th,td):is(:nth-child(1),:nth-child(3),:nth-child(4)){text-align:center;white-space:nowrap}.sea4 :is(th,td):nth-child(2){width:68mm}.sea4 td[dir]{text-align:start}.sea4 tr{break-inside:avoid}
.sea4 .setot{margin:2mm 0!important;font-size:12.5pt}.sea4 .sebx h2{font-size:11.5pt!important;border:0;margin:1.5mm 0 0!important;padding:0;break-after:avoid}.sea4 .sebx h2 small{font-size:9.5pt}.sea4 .sebx .rqbd{margin:0;font-size:10.5pt}
.sesg{display:grid;grid-template-columns:1fr 1fr;gap:10mm;align-items:start;margin-top:3mm;break-inside:avoid}.sesg>div{text-align:center}.sea4 .rqink{height:14mm}.sea4 .rqink img{max-height:14mm}.sea4 footer{font-size:8.5pt;line-height:1.5;padding-top:2mm;break-inside:avoid}
</style>`);
})();
