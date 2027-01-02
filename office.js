/* ===== Administration (الإدارة) =====
   One section under Admin Panel, in the side menu and on the first page after login, for every user.
   Each page decides who may open it (and its storage checks again); this file only gathers what this person is allowed to see.
   Keep this script after all the page scripts. The admin also sets here, in one table, which pages teachers and students get. */
(()=>{
if(!window.HOSTED)return;
/* address, setting for teachers, setting for students ("" = never) */
const P=[["#qms","",""],["#tserv","qmsteach",""],["#requests","reqteach","reqstu"],["#absence","absteach",""],["#staff","staffteach","staffstu"],["#roles","",""],["#selfeval","selfteach",""],["#training","trainteach",""],["#mwfile","mawteach",""],["#frontedit","",""],["#profile"]];
const IN=new Set(P.map(p=>p[0])),KEY="#office",NAME="Administration";let L=[];
const ar=s=>`<span class="ar">${s}</span>`;
const on=()=>!!CAL.user&&!CAL.user.preview;
const view=()=>{let v=$("ofview");if(v)return v;v=document.createElement("section");v.id="ofview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
META[NAME]={c:"#46c48a",ar:"الإدارة",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V9l7-5 7 5v12"/><path d="M10 21v-5h4v5M9 11.500h.01M15 11.500h.01M12 11.500h.01"/></svg>'};
META["My profile"]={c:"#4f8fd6",ar:"ملفي الشخصي",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c.7-4.200 3.800-6.500 8-6.500s7.300 2.300 8 6.500"/></svg>'};
if(typeof SK_KEY!=="undefined"){SK_KEY[NAME]=SK_KEY[NAME]||"tools";SK_KEY["My profile"]=SK_KEY["My profile"]||"tools";}

/* ---------- the page ---------- */
function draw(){const v=view(),A=isAdmin();
  v.innerHTML=`<div class="card tbar fade"><div><h2>${NAME} ${ar("الإدارة")}</h2><div class="cls">${A?"All the administrative pages, and who can open them":(SITE.post&&window.SGROLE?`Your role: ${SGROLE(SITE.post,SITE.branch)[0]} ${ar(SGROLE(SITE.post,SITE.branch)[1])}`:"The administrative pages open to you")}</div></div><button class="out" id="ofout" style="margin-top:0">← Dashboard</button></div>
   <div class="tiles" id="oftiles"></div>${A?`<div class="panel" id="ofwho"></div>`:""}`;
  $("ofout").onclick=()=>goHome();
  const B=$("oftiles");L.forEach(([,k])=>{const t=document.querySelector(`.ofhome .tile[href="${k}"]`);if(!t)return;const c=t.cloneNode(true);c.onclick=e=>{e.preventDefault();navGo(k);};B.appendChild(c);});
  if(A)who();}
function who(){const R=P.filter(p=>(p[1]||p[2])&&L.some(x=>x[1]===p[0])),W=$("ofwho");if(!R.length){W.remove();return;}
  const nm=k=>L.find(x=>x[1]===k)[0],box=(p,i)=>p[i]?`<label><input type="checkbox" data-w="${p[i]}"${SITE[p[i]]===true?" checked":""} aria-label="${esc(nm(p[0]))}: ${i===1?"teachers":"students"}"></label>`:`<span aria-label="Never">—</span>`;
  W.innerHTML=`<h3>Who can open each page ${ar("من يفتح كل صفحة")}</h3><p>You always see every page. Tick a box to open a page to teachers or students.</p>
   <table><thead><tr><th scope="col">Page</th><th scope="col">Teachers ${ar("المعلمون")}</th><th scope="col">Students ${ar("الطلاب")}</th></tr></thead><tbody>${R.map(p=>`<tr><th scope="row">${esc(nm(p[0]))} ${ar(META[nm(p[0])].ar)}</th><td>${box(p,1)}</td><td>${box(p,2)}</td></tr>`).join("")}</tbody></table>
   <p>Teachers see only their own classes in Absence. Students never see staff emails or phone numbers.</p><p id="oferr" role="alert"></p><button type="button" class="pbtn" id="ofsv" disabled>Save</button>`;
  const I=[...W.querySelectorAll("[data-w]")];I.forEach(i=>i.onchange=()=>{$("ofsv").disabled=!I.some(x=>x.checked!==(SITE[x.dataset.w]===true));});
  $("ofsv").onclick=async()=>{const site={...SITE};I.forEach(i=>{site[i.dataset.w]=i.checked;});$("ofsv").disabled=true;$("oferr").textContent="";
    try{await admApi("site_save",{p_site:site});SITE=site;if(CAL.user)CAL.user.site=site;lxToast("Saved. People see the change the next time they log in.");}
    catch(_){if($("oferr")){$("oferr").textContent="Not saved. Check the internet and try again.";$("ofsv").disabled=false;}}};}
function openOffice(){if(!on())return;hideAllViews();view().style.display="block";scrollTo(0,0);draw();}
window.openOffice=openOffice;VIEWS.ofview=KEY;

/* ---------- entry points ---------- */
const off=()=>{const v=$("ofview");if(v){v.style.display="none";v.innerHTML="";}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u===KEY){openOffice();return;}if(u==="#profile"){openProfile();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();L=[];document.querySelectorAll(".ofhome").forEach(e=>e.remove());return lo.apply(this,arguments);};}

/* first page after login: these tiles move out of the main list into their own section below it */
{const rt=renderTiles;renderTiles=function(box,links){const main=box.id==="tiles"||box.id==="stiles";if(!main||!Array.isArray(links))return rt.apply(this,arguments);
  links=links.filter(x=>x[1]!==KEY&&x[1]!=="#admin"&&x[1]!=="#profile");if(on())links=[...links,["My profile","#profile"]];
  const r=rt.call(this,box,links);document.querySelectorAll(".ofhome").forEach(e=>e.remove());
  const all=NAVLINKS||[];L=P.map(p=>all.find(x=>x[1]===p[0])).filter(Boolean);
  NAVLINKS=all.filter(x=>!IN.has(x[1]));
  if(!L.length)return r;
  const S=document.createElement("div");S.className="ofhome";S.innerHTML=`<h2 class="sect">${NAME} ${ar("الإدارة")}</h2><div class="tiles"></div>`;
  L.forEach(([,k])=>{const t=box.querySelector(`a.tile[href="${k}"]`);if(!t)return;S.lastChild.appendChild(t);
    if(k==="#profile"){t.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openProfile();},true);t.querySelector(".go").textContent="Photo, email and mobile →";}});
  box.after(S);
  if(CAL.user.t&&canManage())NAVLINKS.push([isAdmin()?"Admin Panel":"Manage Content","#admin"]);
  NAVLINKS.push([NAME,KEY]);return r;};}
/* side menu: directly under Admin Panel, and lit while one of its pages is open */
{const bn=buildNav;buildNav=function(a){if(NAVLINKS){const o=NAVLINKS.find(x=>x[1]===KEY);if(o){const i=NAVLINKS.indexOf(o);if(i<NAVLINKS.length-1){NAVLINKS.splice(i,1);NAVLINKS.push(o);}}}
  return bn.call(this,IN.has(a)&&a!=="#profile"?KEY:a);};}
NAVMENUS[KEY]=()=>L.length?{h:[NAME,"الإدارة"],rows:L.map(([n,k])=>({t:n,a:META[n].ar,ic:META[n].svg,c:META[n].c,go:()=>navGo(k)}))}:null;

document.head.insertAdjacentHTML("beforeend",`<style>
#ofview{width:100%;max-width:1060px}#ofview *{letter-spacing:0}.ofhome{margin-top:30px}#oftiles{margin:16px 0}
#ofwho h3{margin:0 0 6px}#ofwho p{margin:8px 0}#ofwho table{width:100%;max-width:680px;border-collapse:collapse;margin:12px 0}#ofwho :is(th,td){padding:6px 8px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent);text-align:center}#ofwho tr>:first-child{text-align:start}#ofwho tbody th{font-weight:600;font-size:16px}
#ofwho label{display:grid;place-content:center;place-items:center;min-height:44px;margin:0;cursor:pointer}#ofwho input{width:22px;height:22px;margin:0}#ofwho .pbtn{min-height:44px}#ofwho button:disabled{opacity:.5;cursor:default}#oferr{font-weight:700}#oferr:empty{display:none}
html[data-theme] #sidenav [data-nav="#office"]{padding-inline:0!important}html[data-theme] #sidenav [data-nav="#office"] .nvl{font-size:min(9.500px,1.300vh)!important;letter-spacing:-.2px;overflow:visible;white-space:nowrap}@media(max-width:760px){html[data-theme] #sidenav [data-nav="#office"] .nvl{font-size:10.500px!important}}
#navcrs .ic svg{width:20px;height:20px}
@media(max-width:640px){#ofwho thead .ar,#ofwho tbody .ar{display:block}}
</style>`);
})();
