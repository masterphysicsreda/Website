/* Science Gate · Lesson resources board
   In every lesson, unit, course and SAAT section, teachers and admins add simulations, videos, links, sheets,
   documents, pictures and their own HTML. They are embedded as an interactive board (cards, tabs or a
   step-by-step presentation), with a design editor and a developer mode (edit the JSON, CSS and HTML directly).
   Saved in the site database (scope lres:<place>); students see the board read-only. */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const isT=()=>typeof CRS!=="undefined"&&!!CRS.user&&!!CRS.user.t;
const key=id=>"lres:"+String(id).replace(/[^A-Za-z0-9:|_.\-]/g,"_").slice(0,110);
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const toast=(m,b)=>typeof lxToast==="function"?lxToast(m,b):alert(m);
const R={cur:null,data:null,edit:false,mode:null,loading:null};
const TYPES={video:["🎬","Video"],sim:["🧪","Simulation"],link:["🔗","Website"],sheet:["📊","Sheet"],doc:["📄","Document"],slides:["🖥️","Slides"],pdf:["📕","PDF"],image:["🖼️","Picture"],html:["🧩","Custom HTML"],note:["📝","Text card"]};

/* ---------- turn any link into an embeddable source ---------- */
function embed(url){let u;try{u=new URL(url);}catch(_){return null;}const h=u.hostname.replace(/^www\.|^m\./,""),p=u.pathname;
  let m;
  if(h==="youtu.be"||/youtube(-nocookie)?\.com$/.test(h)){const id=h==="youtu.be"?p.slice(1):u.searchParams.get("v")||(p.match(/\/(shorts|embed|live)\/([\w-]{6,})/)||[])[2];if(id)return {t:"video",src:"https://www.youtube-nocookie.com/embed/"+id+"?rel=0",th:"https://i.ytimg.com/vi/"+id+"/hqdefault.jpg"};}
  if(h==="vimeo.com"&&(m=p.match(/\/(\d{5,})/)))return {t:"video",src:"https://player.vimeo.com/video/"+m[1]};
  if(h==="phet.colorado.edu"){if(/\.html$/.test(p))return {t:"sim",src:u.href};if(m=p.match(/\/simulations?\/([\w-]+)/))return {t:"sim",src:`https://phet.colorado.edu/sims/html/${m[1]}/latest/${m[1]}_all.html`};return {t:"sim",src:u.href};}
  if(/geogebra\.org$/.test(h)){if(m=p.match(/\/(m|material\/show\/id|classic)\/([\w]+)/))return {t:"sim",src:"https://www.geogebra.org/material/iframe/id/"+m[2]};return {t:"sim",src:u.href};}
  if(/desmos\.com$/.test(h))return {t:"sim",src:u.href+(u.search?"&":"?")+"embed"};
  if(h==="docs.google.com"){const kind=(p.match(/^\/(document|spreadsheets|presentation|forms)\//)||[])[1];const base=u.href.replace(/\/(edit|view|pub|htmlview)[^]*$/,"");
    if(kind==="presentation")return {t:"slides",src:base+"/embed?start=false&loop=false"};if(kind==="spreadsheets")return {t:"sheet",src:base+"/htmlview?widget=true&headers=false"};if(kind==="forms")return {t:"doc",src:base+"/viewform?embedded=true"};return {t:"doc",src:base+"/preview"};}
  if(h==="drive.google.com"&&(m=p.match(/\/file\/d\/([\w-]{10,})/)))return {t:"doc",src:"https://drive.google.com/file/d/"+m[1]+"/preview"};
  if(/(sharepoint\.com|onedrive\.live\.com|1drv\.ms)$/.test(h))return {t:"doc",src:u.href.includes("embed")?u.href:u.href+(u.search?"&":"?")+"action=embedview"};
  if(/\.(pptx?|docx?|xlsx?)$/i.test(p))return {t:/xlsx?$/i.test(p)?"sheet":/pptx?$/i.test(p)?"slides":"doc",src:"https://view.officeapps.live.com/op/embed.aspx?src="+encodeURIComponent(u.href)};
  if(/\.pdf$/i.test(p))return {t:"pdf",src:u.href};
  if(/\.(png|jpe?g|gif|webp|svg)$/i.test(p))return {t:"image",src:u.href};
  if(/\.(mp4|webm|ogg)$/i.test(p))return {t:"video",src:u.href,v:1};
  if(/(netlogoweb\.org|labxchange\.org|chemcollective\.org|biointeractive\.org|wordwall\.net|quizlet\.com|kahoot\.it|padlet\.com|canva\.com|genial\.ly|mentimeter\.com|h5p\.org|scratch\.mit\.edu)$/.test(h))return {t:"sim",src:u.href};
  return {t:"link",src:u.href};}

/* ---------- storage ---------- */
async function load(id){if(isT()){const r=await mwApi("t/scope/get",{k:key(id)});return r&&r.data;}const r=await saatApi("lres",{k:key(id)});return r.data;}
async function save(){const s=JSON.stringify(R.data);if(s.length>480000){toast("This board is too big. Use links for big files.",true);return false;}await mwApi("t/scope/save",{k:key(R.cur.id),data:R.data});return true;}
const blank=()=>({v:1,layout:"cards",items:[],css:"",title:""});

/* ---------- rendering ---------- */
function frame(it,big){const e=it.src?{t:it.type,src:it.src}:embed(it.url||"");if(it.type==="note")return `<div class="lrnote" dir="auto">${noteHtml(it.text)}</div>`;
  if(it.type==="html")return `<iframe class="lrf" sandbox="allow-scripts allow-forms allow-popups" srcdoc="${esc(it.html||"")}" style="height:${it.h||420}px" title="${esc(it.title||"Custom")}"></iframe>`;
  if(!e)return `<p class="psub">This link is not valid.</p>`;
  if(it.type==="image"||e.t==="image")return `<img class="lrimg" src="${esc(e.src)}" alt="${esc(it.title||"Picture")}" loading="lazy">`;
  if(e.v)return `<video class="lrf" src="${esc(e.src)}" controls preload="metadata" style="height:auto"></video>`;
  if(it.type==="link"&&!it.frame)return `<a class="lrlink" href="${esc(it.url)}" target="_blank" rel="noopener"><b>${esc(it.title||it.url)}</b><span>${esc(new URL(it.url).hostname)} ↗</span></a>`;
  return `<div class="lrwrap" style="${it.h?`height:${it.h}px`:"aspect-ratio:16/10"}"><button class="lrplay" data-play><span>▶</span>${e.th?`<img src="${esc(e.th)}" alt="">`:""}<b>${esc(it.title||TYPES[it.type]?.[1]||"Open")}</b><small>Tap to load</small></button><iframe class="lrf" data-src="${esc(e.src)}" allow="fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen loading="lazy" title="${esc(it.title||"Resource")}" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;}
function noteHtml(t){return esc(t||"").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\n/g,"<br>");}
function card(it,i){const ty=TYPES[it.type]||TYPES.link,T=isT()&&R.edit;
  return `<article class="lrc w${it.w||1}" data-i="${i}" style="--lc:${it.color||"#1f6fb2"}"><header><span class="lric">${ty[0]}</span><div><b dir="auto">${esc(it.title||ty[1])}</b>${it.desc?`<small dir="auto">${esc(it.desc)}</small>`:""}</div>
   <span class="lract">${it.url?`<a class="ssb" href="${esc(it.url)}" target="_blank" rel="noopener" title="Open in a new tab">↗</a>`:""}<button class="ssb" data-big="${i}" title="Full screen">⛶</button>${T?`<button class="ssb" data-up="${i}" title="Move up">↑</button><button class="ssb" data-dn="${i}" title="Move down">↓</button><button class="ssb" data-ed="${i}" title="Edit">✏️</button><button class="ssb del" data-rm="${i}" title="Delete">✕</button>`:""}</span></header>
   <div class="lrbody">${frame(it)}</div>${it.task?`<p class="lrtask" dir="auto">🎯 ${esc(it.task)}</p>`:""}</article>`;}
function draw(host){const D=R.data,T=isT(),L=D.items;host.innerHTML=`<div class="lrhead"><h3>📚 ${esc(D.title||"Lesson resources")} <span class="ar">مصادر الدرس</span></h3><span class="psub">${L.length} item${L.length===1?"":"s"}</span><span class="lrsp"></span>
   ${L.length?`<button class="sbtn" data-present>▶ Present</button>`:""}${T?`<button class="sbtn${R.edit?" on":""}" data-edit>${R.edit?"✓ Done":"✏️ Design"}</button>`:""}${T&&R.edit?`<button class="pbtn" data-add>＋ Add resource</button><button class="sbtn" data-dev>🛠 Developer</button>`:""}</div>
   ${T&&R.edit?`<div class="lrbar"><label>Layout <select data-layout>${[["cards","Cards grid"],["tabs","Tabs"],["stack","One under another"]].map(([v,n])=>`<option value="${v}" ${D.layout===v?"selected":""}>${n}</option>`).join("")}</select></label><label>Board title <input data-btitle value="${esc(D.title||"")}" placeholder="Lesson resources" dir="auto"></label><span class="psub">Paste any link: YouTube, PhET, GeoGebra, Desmos, Google Docs / Sheets / Slides, OneDrive, PDF, pictures, or write your own HTML.</span></div>`:""}
   ${!L.length?`<p class="psub lrempty">${T?"No resources yet. Press “✏️ Design” then “＋ Add resource”.":"Your teacher has not added resources here yet."}</p>`:
     D.layout==="tabs"?`<div class="lrtabs" role="tablist">${L.map((it,i)=>`<button role="tab" class="lrtab${i===(R.tab||0)?" on":""}" data-tab="${i}">${(TYPES[it.type]||TYPES.link)[0]} ${esc(it.title||"Item "+(i+1))}</button>`).join("")}</div><div class="lrgrid one">${card(L[Math.min(R.tab||0,L.length-1)],Math.min(R.tab||0,L.length-1))}</div>`:
     `<div class="lrgrid ${D.layout==="stack"?"one":""}">${L.map(card).join("")}</div>`}
   ${D.css?`<style>${String(D.css).replace(/<\/style/gi,"")}</style>`:""}`;
  wire(host);}
function wire(host){const D=R.data;
  host.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>{const f=b.parentNode.querySelector("iframe");f.src=f.dataset.src;b.remove();});
  host.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{R.tab=+b.dataset.tab;draw(host);});
  host.querySelectorAll("[data-big]").forEach(b=>b.onclick=()=>present(+b.dataset.big));
  const pr=host.querySelector("[data-present]");if(pr)pr.onclick=()=>present(0);
  const ed=host.querySelector("[data-edit]");if(ed)ed.onclick=()=>{R.edit=!R.edit;draw(host);};
  const ad=host.querySelector("[data-add]");if(ad)ad.onclick=()=>itemDlg(null,host);
  const dv=host.querySelector("[data-dev]");if(dv)dv.onclick=()=>devDlg(host);
  const ly=host.querySelector("[data-layout]");if(ly)ly.onchange=async()=>{D.layout=ly.value;await save();draw(host);};
  const bt=host.querySelector("[data-btitle]");if(bt)bt.onchange=async()=>{D.title=bt.value.trim();await save();draw(host);};
  host.querySelectorAll("[data-ed]").forEach(b=>b.onclick=()=>itemDlg(+b.dataset.ed,host));
  host.querySelectorAll("[data-rm]").forEach(b=>b.onclick=async()=>{const i=+b.dataset.rm;if(!confirm(`Delete “${D.items[i].title||"this resource"}”?`))return;D.items.splice(i,1);await save();draw(host);});
  host.querySelectorAll("[data-up],[data-dn]").forEach(b=>b.onclick=async()=>{const i=+(b.dataset.up??b.dataset.dn),j=b.dataset.up!=null?i-1:i+1;if(j<0||j>=D.items.length)return;[D.items[i],D.items[j]]=[D.items[j],D.items[i]];await save();draw(host);});}
function dlg(html,cls){const d=document.createElement("dialog");d.className="lrdlg "+(cls||"");d.innerHTML=html;document.body.appendChild(d);d.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>d.close());d.addEventListener("close",()=>setTimeout(()=>d.remove(),50));d.showModal();return d;}
function itemDlg(i,host){const D=R.data,it=i==null?{type:"link",w:1}:{...D.items[i]};
  const d=dlg(`<h3>${i==null?"＋ Add a resource":"✏️ Edit resource"}</h3>
   <div class="lrtypes">${Object.entries(TYPES).map(([k,v])=>`<label class="lrty${it.type===k?" on":""}"><input type="radio" name="lrt" value="${k}" ${it.type===k?"checked":""}><span>${v[0]}</span>${v[1]}</label>`).join("")}</div>
   <label class="lrf2 lurl">Link (URL)<input id="lru" dir="ltr" placeholder="https://…" value="${esc(it.url||"")}"></label>
   <label class="lrf2">Title<input id="lrti" dir="auto" value="${esc(it.title||"")}"></label>
   <label class="lrf2">Short description<input id="lrde" dir="auto" value="${esc(it.desc||"")}"></label>
   <label class="lrf2">Task for students (optional)<input id="lrta" dir="auto" placeholder="e.g. Change the mass and record what happens to the speed" value="${esc(it.task||"")}"></label>
   <label class="lrf2 lnote">Text<textarea id="lrtx" rows="5" dir="auto" placeholder="Use **bold** for key words">${esc(it.text||"")}</textarea></label>
   <label class="lrf2 lhtml">HTML (runs in a safe sandbox: HTML, CSS and JavaScript)<textarea id="lrht" rows="10" dir="ltr" spellcheck="false" placeholder="<h2>My activity</h2>\n<button onclick=&quot;alert('Hi')&quot;>Try</button>">${esc(it.html||"")}</textarea></label>
   <div class="lrrow"><label class="lrf2">Width<select id="lrw"><option value="1" ${it.w==1?"selected":""}>Normal</option><option value="2" ${it.w==2?"selected":""}>Wide</option><option value="3" ${it.w==3?"selected":""}>Full width</option></select></label>
    <label class="lrf2">Height (px, empty = auto)<input id="lrh" type="number" min="150" max="1400" value="${esc(it.h||"")}"></label><label class="lrf2">Colour<input id="lrc" type="color" value="${esc(it.color||"#1f6fb2")}"></label>
    <label class="lrf2 lframe"><span><input type="checkbox" id="lrfr" ${it.frame?"checked":""}> Show the website inside the page</span></label></div>
   <div class="lrprev" id="lrpv"></div><p class="psub" id="lrmsg"></p>
   <div class="prepbtns"><button class="pbtn" id="lrok">${i==null?"Add":"Save"}</button><button class="sbtn" id="lrpb">👁 Preview</button><button class="sbtn" data-x>Cancel</button></div>`,"lritem");
  const sync=()=>{const t=d.querySelector("[name=lrt]:checked").value;d.querySelectorAll(".lrty").forEach(l=>l.classList.toggle("on",l.querySelector("input").checked));d.querySelector(".lurl").hidden=t==="note"||t==="html";d.querySelector(".lnote").hidden=t!=="note";d.querySelector(".lhtml").hidden=t!=="html";d.querySelector(".lframe").hidden=t!=="link";};
  d.querySelectorAll("[name=lrt]").forEach(x=>x.onchange=sync);sync();
  d.querySelector("#lru").oninput=()=>{const e=embed(d.querySelector("#lru").value.trim());if(e){const r=d.querySelector(`[name=lrt][value="${e.t}"]`);if(r&&i==null){r.checked=true;sync();}}};
  const read=()=>{const t=d.querySelector("[name=lrt]:checked").value;const v={id:it.id||nid(),type:t,title:d.querySelector("#lrti").value.trim(),desc:d.querySelector("#lrde").value.trim(),task:d.querySelector("#lrta").value.trim(),w:+d.querySelector("#lrw").value||1,h:+d.querySelector("#lrh").value||0,color:d.querySelector("#lrc").value,frame:d.querySelector("#lrfr").checked};
    if(t==="note")v.text=d.querySelector("#lrtx").value;else if(t==="html")v.html=d.querySelector("#lrht").value;else v.url=d.querySelector("#lru").value.trim();if(!v.h)delete v.h;return v;};
  d.querySelector("#lrpb").onclick=()=>{const v=read();d.querySelector("#lrpv").innerHTML=frame(v);d.querySelectorAll("#lrpv [data-play]").forEach(b=>b.onclick=()=>{const f=b.parentNode.querySelector("iframe");f.src=f.dataset.src;b.remove();});};
  d.querySelector("#lrok").onclick=async()=>{const v=read();if(v.type!=="note"&&v.type!=="html"&&!/^https:\/\//.test(v.url||"")){d.querySelector("#lrmsg").textContent="Paste a full link starting with https://";return;}
    if(!v.title&&v.url){try{v.title=new URL(v.url).hostname.replace(/^www\./,"");}catch(_){}}
    if(i==null)D.items.push(v);else D.items[i]=v;if(await save()){d.close();draw(host);toast("Saved");}};}
function devDlg(host){const D=R.data;const d=dlg(`<h3>🛠 Developer mode</h3><p class="psub">Edit the whole board as JSON, add your own CSS (it only styles this board), or add an item of type <code>html</code> with any HTML, CSS and JavaScript. Changes apply after Save.</p>
   <div class="lrdevtabs"><button class="sbtn on" data-dt="json">Board JSON</button><button class="sbtn" data-dt="css">CSS</button></div>
   <textarea id="lrdj" class="lrcode" rows="18" spellcheck="false" dir="ltr">${esc(JSON.stringify({...D,css:undefined},null,2))}</textarea><textarea id="lrdc" class="lrcode" rows="18" spellcheck="false" dir="ltr" hidden placeholder=".lrc header{background:#13294b;color:#fff}">${esc(D.css||"")}</textarea>
   <p class="psub" id="lrdm"></p><div class="prepbtns"><button class="pbtn" id="lrds">💾 Save</button><button class="sbtn" id="lrdx">⬇ Export</button><label class="sbtn">⬆ Import<input type="file" id="lrdi" accept=".json" hidden></label><button class="sbtn" data-x>Close</button></div>`,"lrdev");
  d.querySelectorAll("[data-dt]").forEach(b=>b.onclick=()=>{d.querySelectorAll("[data-dt]").forEach(x=>x.classList.toggle("on",x===b));d.querySelector("#lrdj").hidden=b.dataset.dt!=="json";d.querySelector("#lrdc").hidden=b.dataset.dt!=="css";});
  d.querySelector("#lrds").onclick=async()=>{let j;try{j=JSON.parse(d.querySelector("#lrdj").value);}catch(e){d.querySelector("#lrdm").textContent="JSON error: "+e.message;return;}
    if(!Array.isArray(j.items)){d.querySelector("#lrdm").textContent="The JSON needs an \"items\" list.";return;}j.items.forEach(x=>{if(!x.id)x.id=nid();});R.data={...blank(),...j,css:d.querySelector("#lrdc").value};if(await save()){d.close();draw(host);toast("Saved");}};
  d.querySelector("#lrdx").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(R.data,null,2)],{type:"application/json"}));a.download="lesson-resources.json";a.click();};
  d.querySelector("#lrdi").onchange=async e=>{const f=e.target.files[0];if(f)d.querySelector("#lrdj").value=await f.text();};}
function present(start){const L=R.data.items;if(!L.length)return;let k=start||0;const d=dlg(`<div class="lrpres"><div class="lrph"><b id="lrpt"></b><span class="lrsp"></span><span id="lrpn" class="psub"></span><button class="sbtn" id="lrpp">‹ Back</button><button class="sbtn" id="lrpx2">Next ›</button><button class="sbtn" data-x>✕</button></div><div class="lrpb" id="lrpbody"></div></div>`,"lrfull");
  const show=()=>{const it=L[k];d.querySelector("#lrpt").textContent=((TYPES[it.type]||TYPES.link)[0])+" "+(it.title||"");d.querySelector("#lrpn").textContent=`${k+1} / ${L.length}`;
    const b=d.querySelector("#lrpbody");b.innerHTML=frame({...it,h:0,frame:true})+(it.task?`<p class="lrtask" dir="auto">🎯 ${esc(it.task)}</p>`:"");const f=b.querySelector("iframe[data-src]");if(f){f.src=f.dataset.src;b.querySelector("[data-play]")?.remove();}};
  d.querySelector("#lrpp").onclick=()=>{k=(k-1+L.length)%L.length;show();};d.querySelector("#lrpx2").onclick=()=>{k=(k+1)%L.length;show();};
  d.addEventListener("keydown",e=>{if(e.key==="ArrowRight"&&!e.target.closest("input,textarea")){k=(k+1)%L.length;show();}if(e.key==="ArrowLeft"&&!e.target.closest("input,textarea")){k=(k-1+L.length)%L.length;show();}});show();
  try{d.requestFullscreen?.();}catch(_){}}

/* ---------- placing the board in the current lesson / section / course ---------- */
async function mount(){const ctx=typeof nfCtx==="function"&&typeof CRS!=="undefined"&&CRS.user?nfCtx():null;
  const lv=$("lessonview"),cv=$("coursesview");const host0=lv&&lv.style.display==="block"?lv:cv&&cv.style.display==="block"?$("crsbody"):null;
  if(!ctx||!host0){return;}
  let box=host0.querySelector(":scope > #lrbox, :scope #lrbox");
  if(box&&box.dataset.ctx===ctx.id)return;
  if(R.loading===ctx.id)return;
  if(!box){box=document.createElement("section");box.id="lrbox";box.className="lrbox";const pb=host0.querySelector("#prepbarx");if(lv&&host0===lv){const inner=lv.querySelector(".lxwrap,.lxbody")||lv;inner.appendChild(box);}else if(pb)pb.after(box);else host0.prepend(box);}
  box.dataset.ctx=ctx.id;R.loading=ctx.id;R.cur=ctx;R.edit=false;R.tab=0;box.innerHTML="";
  let d=null;try{d=await load(ctx.id);}catch(_){}R.loading=null;if(box.dataset.ctx!==ctx.id)return;
  R.data=d&&Array.isArray(d.items)?d:blank();
  if(!R.data.items.length&&!isT()){box.hidden=true;return;}box.hidden=false;draw(box);}
setInterval(mount,900);
window.LRES={embed,mount};
})();
