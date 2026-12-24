/* Calculator and molar-mass helper: taken from Mr. Reda's "Grade 11 Chemistry Practice" page, used in SAAT chemistry, physics and math */
window.initCalc=function(){
if(typeof document==="undefined"||document.getElementById("cfab"))return;
const LSx=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const css=document.createElement("style");css.dataset.gen="1";
css.textContent=`
#gate{position:fixed;inset:0;z-index:1000;background:var(--bg);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
#gate .panel{max-width:420px;width:100%}
#gate .err{color:var(--bad);font-weight:700;min-height:1.4em}
body.locked{overflow:hidden}
#cfab{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:900;font:inherit;font-weight:700;background:var(--accent);color:var(--accent-fg);border:0;border-radius:999px;padding:12px 18px;cursor:pointer;box-shadow:0 8px 22px -10px rgba(0,0,0,.55)}
#cfab:hover{filter:brightness(1.08)}
#calc{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(72px + env(safe-area-inset-bottom,0px));z-index:950;width:360px;max-width:calc(100vw - 32px);max-height:calc(100vh - 96px);overflow:auto;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:14px;padding:14px;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;box-shadow:0 18px 40px -18px rgba(0,0,0,.6)}
#calc[hidden]{display:none}
#calc .ch{display:flex;justify-content:space-between;align-items:center;gap:8px}
#calc .ch b{font-family:var(--display);font-size:1.1rem}
#calc .x{font:inherit;background:none;border:0;color:var(--muted);font-size:1.3rem;cursor:pointer;padding:2px 6px}
#cexpr{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:1.15rem;letter-spacing:.02em}
#cout{font-family:var(--display);font-size:1.6rem;font-weight:800;text-align:right;color:var(--accent);min-height:1.3em;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
#cout.err{font-size:1rem;color:var(--bad);font-family:var(--body)}
#cprev{font-size:.85rem;color:var(--muted);text-align:right;min-height:1.2em}
.ckeys{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.ckeys button{font:inherit;font-weight:700;font-size:1rem;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 0;cursor:pointer;min-width:0}
.ckeys button:hover{border-color:var(--accent)}
.ckeys button:active{transform:scale(.96)}
.ckeys .op{color:var(--accent)}
.ckeys .eqk{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}
.ckeys .fn{font-size:.85rem}
.crow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.cchip{font:inherit;font-size:.85rem;font-weight:700;color:var(--accent);background:var(--bg);border:1px solid var(--line);border-radius:999px;padding:4px 10px;cursor:pointer}
.cchip:hover{border-color:var(--accent)}
.csec{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
#chist{display:flex;flex-direction:column;gap:4px;max-height:130px;overflow:auto}
#chist button{font:inherit;font-size:.85rem;text-align:left;color:var(--fg);background:none;border:0;border-bottom:1px dashed var(--line);padding:4px 2px;cursor:pointer;overflow-wrap:anywhere}
#chist button:hover{color:var(--accent)}
#calc select{width:auto;padding:4px 8px}
#calc details{border-top:1px solid var(--line);padding-top:8px}
#cmm{font-family:ui-monospace,Menlo,Consolas,monospace}
#cmmout{font-size:.9rem;overflow-wrap:anywhere}
@media (max-width:520px){#calc{right:8px;left:8px;width:auto;max-width:none;bottom:66px;max-height:66vh;padding:12px;gap:8px}.ckeys button{padding:8px 0}#cout{font-size:1.35rem}#cfab{right:calc(12px + env(safe-area-inset-right,0px));bottom:calc(12px + env(safe-area-inset-bottom,0px))}}
`;
document.head.appendChild(css);

// ---------------- calculator engine (no eval) ----------------
const SUP="⁰¹²³⁴⁵⁶⁷⁸⁹";
const unsup=s=>s.replace(/⁻/g,"-").replace(/⁺/g,"").replace(/[⁰-⁹¹²³]/g,c=>SUP.indexOf(c));
function tokenize(src){
  let s=src.replace(/×/g,"*").replace(/÷/g,"/").replace(/[−–]/g,"-").replace(/·/g,"*").replace(/π/g," pi ").replace(/√/g," sqrt ").replace(/\s+/g," ");
  s=s.replace(/(\d)\s*,\s*(?=\d{3}\b)/g,"$1"); // 1,000 -> 1000
  s=s.replace(/[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>"^("+unsup(m)+")"); // 10²³ -> 10^(23)
  const t=[];let i=0;
  while(i<s.length){
    const c=s[i];
    if(c===" "){i++;continue}
    const m=/^(\d+\.?\d*|\.\d+)(?:[eE]([+-]?\d+))?/.exec(s.slice(i));
    if(m){let v=parseFloat(m[0]);i+=m[0].length;
      const sci=/^\s*[*xX]\s*10\s*\^\s*\(?\s*([+-]?\d+(?:\.\d+)?)\s*\)?/.exec(s.slice(i)); // a×10^n is one number
      if(sci){v=v*Math.pow(10,parseFloat(sci[1]));i+=sci[0].length}
      t.push({t:"n",v});continue}
    const w=/^[a-zA-Z]+/.exec(s.slice(i));
    if(w){const x=w[0].toLowerCase();i+=w[0].length;
      if(x==="pi")t.push({t:"n",v:Math.PI,c:1});
      else if(x==="ans")t.push({t:"n",v:ANS,c:1});
      else if(["sqrt","log","ln"].includes(x))t.push({t:"f",v:x});
      else if(x==="x"&&t.length)t.push({t:"o",v:"*"});
      else throw new Error("Unknown word “"+w[0]+"”");
      continue}
    if("+-*/^()%²³".includes(c)){t.push({t:"o",v:c});i++;continue}
    throw new Error("Unknown sign “"+c+"”");
  }
  return t;
}
function evaluate(src){
  const t=tokenize(src);let p=0;
  const peek=()=>t[p], isO=v=>t[p]&&t[p].t==="o"&&t[p].v===v;
  const startsPrimary=()=>{const k=t[p];return k&&((k.t==="n"&&k.c)||k.t==="f"||(k.t==="o"&&k.v==="("))};
  function expr(){let v=term();while(isO("+")||isO("-")){const o=t[p++].v,r=term();v=o==="+"?v+r:v-r}return v}
  function term(){let v=power();for(;;){
    if(isO("*")||isO("/")){const o=t[p++].v,r=power();if(o==="/"&&r===0)throw new Error("You cannot divide by zero");v=o==="*"?v*r:v/r}
    else if(startsPrimary()){v=v*power()} // implicit ×, e.g. 2(3+1)
    else break}return v}
  function power(){let b=unary();if(isO("^")){p++;const e=power();b=Math.pow(b,e)}return b}
  function unary(){if(isO("-")){p++;return -power()}if(isO("+")){p++;return power()}return postfix()}
  function postfix(){let v=primary();for(;;){if(isO("%")){p++;v=v/100}else if(isO("²")){p++;v=v*v}else if(isO("³")){p++;v=v*v*v}else break}return v}
  function primary(){
    const k=peek();if(!k)throw new Error("The expression is not finished");
    if(k.t==="n"){p++;return k.v}
    if(k.t==="f"){p++;const a=isO("(")?(p++,expr()):power();if(isO(")"))p++;
      if(k.v==="sqrt"){if(a<0)throw new Error("No square root of a negative number");return Math.sqrt(a)}
      if(a<=0)throw new Error("log needs a positive number");return k.v==="log"?Math.log10(a):Math.log(a)}
    if(isO("(")){p++;const v=expr();if(isO(")"))p++;return v} // missing ) is closed automatically
    throw new Error("Check the expression near “"+k.v+"”");
  }
  if(!t.length)throw new Error("");
  const v=expr();if(p<t.length)throw new Error("Check the expression near “"+t[p].v+"”");
  if(!isFinite(v))throw new Error("The answer is too large");
  return v;
}
const supN=n=>String(n).replace(/-/g,"⁻").replace(/\d/g,d=>SUP[d]);
function sigRound(v,sf){if(!v)return 0;return Number(v.toPrecision(sf))}
function fmt(v,sf){
  if(v===0)return "0";
  if(sf){const r=Number(v.toPrecision(sf)),e=Math.floor(Math.log10(Math.abs(r)));
    if(e>=6||e<=-4){const m=(r/Math.pow(10,e)).toFixed(sf-1);return m+" × 10"+supN(e)}
    return e>=sf-1?String(r):r.toFixed(sf-1-e)}
  const a=Math.abs(v);
  if(a>=1e10||a<1e-4){let [m,e]=v.toExponential(9).split("e");m=m.replace(/\.?0+$/,"");return m+" × 10"+supN(+e)}
  return String(Number(v.toPrecision(12)));
}

// ---------------- molar mass helper ----------------
const AM={H:[1,1.008],He:[4,4.003],Li:[7,6.94],Be:[9,9.012],B:[11,10.81],C:[12,12.01],N:[14,14.01],O:[16,16.00],F:[19,19.00],Ne:[20,20.18],Na:[23,22.99],Mg:[24,24.31],Al:[27,26.98],Si:[28,28.09],P:[31,30.97],S:[32,32.07],Cl:[35.5,35.45],Ar:[40,39.95],K:[39,39.10],Ca:[40,40.08],Sc:[45,44.96],Ti:[48,47.87],V:[51,50.94],Cr:[52,52.00],Mn:[55,54.94],Fe:[56,55.85],Co:[59,58.93],Ni:[59,58.69],Cu:[63.5,63.55],Zn:[65,65.38],Ga:[70,69.72],Ge:[73,72.63],As:[75,74.92],Se:[79,78.97],Br:[80,79.90],Kr:[84,83.80],Rb:[85.5,85.47],Sr:[88,87.62],Ag:[108,107.87],Cd:[112,112.41],Sn:[119,118.71],Sb:[122,121.76],I:[127,126.90],Xe:[131,131.29],Cs:[133,132.91],Ba:[137,137.33],Pt:[195,195.08],Au:[197,196.97],Hg:[201,200.59],Pb:[207,207.2],Ra:[226,226],U:[238,238.03]};
function molar(f,precise){
  const src=f.replace(/\s+/g,"").replace(/[₀-₉]/g,c=>"₀₁₂₃₄₅₆₇₈₉".indexOf(c));
  const parts=src.split(/[·.*•]/);const tot={};
  for(const part of parts){
    const m=/^(\d*)(.*)$/.exec(part);const mult=m[1]?+m[1]:1;let s=m[2],i=0;
    const grp=()=>{const c={};while(i<s.length&&s[i]!==")"){
      if(s[i]==="("){i++;const g=grp();if(s[i]!==")")throw new Error("Close the bracket");i++;const n=num();for(const k in g)c[k]=(c[k]||0)+g[k]*n}
      else{const e=/^[A-Z][a-z]?/.exec(s.slice(i));if(!e)throw new Error("Write symbols like H, Cl, Ca");if(!AM[e[0]])throw new Error("Unknown element "+e[0]);i+=e[0].length;const n=num();c[e[0]]=(c[e[0]]||0)+n}}
      return c};
    const num=()=>{const d=/^\d+/.exec(s.slice(i));if(d){i+=d[0].length;return +d[0]}return 1};
    const c=grp();if(i<s.length)throw new Error("Check the brackets");
    for(const k in c)tot[k]=(tot[k]||0)+c[k]*mult;
  }
  if(!Object.keys(tot).length)throw new Error("");
  let sum=0;const lines=[];for(const k in tot){const a=AM[k][precise?1:0];sum+=a*tot[k];lines.push(tot[k]+" × "+k+" ("+a+")")}
  return {sum:Number(sum.toPrecision(10)),lines};
}

// ---------------- calculator UI ----------------
let ANS=0;
const fab=document.createElement("button");fab.dataset.gen="1";fab.id="cfab";fab.type="button";fab.textContent="🧮 Calculator";fab.setAttribute("aria-expanded","false");
const box=document.createElement("section");box.dataset.gen="1";box.id="calc";box.hidden=true;box.setAttribute("aria-label","Calculator");
const K=(l,ins,cls="",title="")=>`<button type="button" class="${cls}" data-i="${ins.replace(/"/g,"&quot;")}"${title?` title="${title}" aria-label="${title}"`:""}>${l}</button>`;
box.innerHTML=`<div class="ch"><b>Calculator</b><button type="button" class="x" id="cclose" aria-label="Close calculator">✕</button></div>
<div id="cqn"><p class="csec">Numbers in this question (tap to insert)</p><div class="crow" id="cnums"></div></div>
<input type="text" id="cexpr" inputmode="none" placeholder="Tap the keys, e.g. 81.0 ÷ 30.0" autocomplete="off" spellcheck="false" aria-label="Expression (you can edit any number)">
<div id="cprev" aria-live="polite"></div><div id="cout" aria-live="polite">0</div>
<div class="crow"><label class="sub" for="csf">Round to</label><select id="csf"><option value="">no rounding</option><option>2</option><option>3</option><option>4</option><option>5</option></select><span class="sub">significant figures</span></div>
<div class="ckeys">
${K("(","(","op")}${K(")",")","op")}${K("x²","²","fn","square")}${K("xʸ","^","fn","power")}${K("⌫","DEL","op","delete")}
${K("√","√(","fn","square root")}${K("log","log(","fn","log base 10")}${K("ln","ln(","fn","natural log")}${K("×10ⁿ","×10^","fn","times ten to the power")}${K("AC","AC","op","clear all")}
${K("7","7")}${K("8","8")}${K("9","9")}${K("÷","÷","op","divide")}${K("◀","LEFT","op","move left")}
${K("4","4")}${K("5","5")}${K("6","6")}${K("×","×","op","multiply")}${K("▶","RIGHT","op","move right")}
${K("1","1")}${K("2","2")}${K("3","3")}${K("−","−","op","minus")}${K("Ans","Ans","fn","last answer")}
${K("0","0")}${K(".",".")}${K("%","%","fn","percent")}${K("+","+","op","plus")}${K("=","EQ","eqk","equals")}
</div>
<div><p class="csec">Constants (inserted as numbers you can edit)</p><div class="crow" id="cconst"></div></div>
${(window.SAATL&&window.SAATL.molar)?`<details><summary>Molar mass helper</summary><div class="field" style="margin-top:8px"><label for="cmm">Formula, e.g. H2SO4, Ca(OH)2, CuSO4·5H2O</label><input type="text" id="cmm" autocomplete="off" spellcheck="false"></div>
<div class="crow"><label class="sub"><input type="radio" name="cmmv" value="0" checked> school values (H 1, O 16, Cl 35.5)</label><label class="sub"><input type="radio" name="cmmv" value="1"> periodic table</label></div>
<p id="cmmout" class="sub">Use the atomic masses given in the question when they differ.</p></details>`:""}
<div><p class="csec">History (tap a line to edit its numbers)</p><div id="chist"><span class="sub">Your calculations appear here.</span></div></div>`;
document.body.appendChild(fab);document.body.appendChild(box);

const ex=box.querySelector("#cexpr"),out=box.querySelector("#cout"),prev=box.querySelector("#cprev"),sfSel=box.querySelector("#csf");
const CONSTS=[["Avogadro 6.022×10²³","6.022×10^23"],["R 0.0821 L·atm/mol·K","0.0821"],["R 8.314 J/mol·K","8.314"],["Molar volume 22.4 L","22.4"],["Kelvin +273","273"],["1 atm = 101.3 kPa","101.3"],["1 atm = 760 mmHg","760"]];
box.querySelector("#cconst").innerHTML=CONSTS.map(([l,v])=>`<button type="button" class="cchip" data-v="${v}">${l}</button>`).join("");
const hist=[];
function insert(txt){const a=ex.selectionStart??ex.value.length,b=ex.selectionEnd??a;ex.value=ex.value.slice(0,a)+txt+ex.value.slice(b);const c=a+txt.length;ex.focus();ex.setSelectionRange(c,c);live()}
function live(){const v=ex.value.trim();if(!v){prev.textContent="";return}try{const r=evaluate(v);prev.textContent="= "+fmt(r,+sfSel.value||0)}catch(e){prev.textContent=""}}
function equals(){const v=ex.value.trim();if(!v)return;
  try{const r=evaluate(v),sf=+sfSel.value||0;ANS=sf?sigRound(r,sf):r;out.classList.remove("err");out.textContent=fmt(r,sf);prev.textContent=v+" =";
    hist.unshift([v,fmt(r,sf)]);if(hist.length>12)hist.pop();
    box.querySelector("#chist").innerHTML=hist.map(([e,r],i)=>`<button type="button" data-h="${i}">${e.replace(/</g,"&lt;")} = <b>${r}</b></button>`).join("")}
  catch(e){out.classList.add("err");out.textContent=e.message||"Check the expression"}}
box.querySelector(".ckeys").onclick=e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.i;
  if(k==="EQ")return equals();
  if(k==="AC"){ex.value="";out.classList.remove("err");out.textContent="0";prev.textContent="";ex.focus();return}
  if(k==="DEL"){const a=ex.selectionStart??ex.value.length,z=ex.selectionEnd??a;if(a!==z){ex.value=ex.value.slice(0,a)+ex.value.slice(z);ex.setSelectionRange(a,a)}else if(a>0){ex.value=ex.value.slice(0,a-1)+ex.value.slice(a);ex.setSelectionRange(a-1,a-1)}ex.focus();live();return}
  if(k==="LEFT"||k==="RIGHT"){const a=ex.selectionStart??0,n=Math.max(0,Math.min(ex.value.length,a+(k==="LEFT"?-1:1)));ex.focus();ex.setSelectionRange(n,n);return}
  insert(k)};
box.querySelector("#cconst").onclick=e=>{const b=e.target.closest("button");if(b)insert(b.dataset.v)};
box.querySelector("#cnums").onclick=e=>{const b=e.target.closest("button");if(b)insert(b.dataset.v)};
box.querySelector("#chist").onclick=e=>{const b=e.target.closest("button[data-h]");if(!b)return;ex.value=hist[+b.dataset.h][0];ex.focus();ex.setSelectionRange(ex.value.length,ex.value.length);live()};
ex.addEventListener("input",live);sfSel.onchange=()=>{live();if(out.textContent&&!out.classList.contains("err")&&hist.length)equals()};
ex.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();equals()}else if(e.key==="Escape")toggle(false)});
box.querySelector("#cclose").onclick=()=>toggle(false);
if((window.SAATL&&window.SAATL.molar)){const mi=box.querySelector("#cmm"),mo=box.querySelector("#cmmout");
  const run=()=>{const f=mi.value.trim();if(!f){mo.textContent="Use the atomic masses given in the question when they differ.";return}
    try{const pr=box.querySelector('input[name="cmmv"]:checked').value==="1",r=molar(f,pr);
      mo.innerHTML=`${r.lines.join(" + ")}<br><b>M = ${r.sum} g/mol</b> <button type="button" class="cchip" id="cmmins">Insert</button>`;
      mo.querySelector("#cmmins").onclick=()=>insert(String(r.sum))}
    catch(e){mo.textContent=e.message||"Check the formula"}};
  mi.addEventListener("input",run);box.querySelectorAll('input[name="cmmv"]').forEach(r=>r.onchange=run)}
// numbers of the current question
function scanNums(){
  const pr=document.querySelector("#app .prompt"),wrap=box.querySelector("#cqn"),row=box.querySelector("#cnums");
  const txt=pr?pr.textContent:"";const found=[];
  const re=/(\d+(?:\.\d+)?)(?:\s*[×x]\s*10(\^?[-−]?\d+|[⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/g;let m;
  while((m=re.exec(txt))){
    const before=m.index?txt[m.index-1]:"";if(/[A-Za-z₀-₉0-9.]/.test(before))continue; // skip digits inside formulas like H2O
    let v=m[1];if(m[2]){const e=unsup(m[2].replace("^","").replace("−","-"));v+="×10^"+e}
    const after=txt.slice(m.index+m[0].length,m.index+m[0].length+1);if(/[A-Z]/.test(after)&&!m[2])continue; // skip coefficients like 2H2
    if(!found.includes(v))found.push(v)}
  const list=found.slice(0,14);wrap.hidden=!list.length;
  row.innerHTML=list.map(v=>`<button type="button" class="cchip" data-v="${v}">${v.replace(/×10\^(-?\d+)/,(a,b)=>"×10"+supN(b))}</button>`).join("");
}
function toggle(v){box.hidden=!v;fab.setAttribute("aria-expanded",String(v));fab.textContent=v?"✕ Close calculator":"🧮 Calculator";if(v){scanNums();setTimeout(()=>ex.focus(),30)}}
fab.onclick=()=>toggle(box.hidden);
// iPad / phone: when the on-screen keyboard opens, keep the calculator and its button above the keyboard
const vv=window.visualViewport;
function place(){if(!vv)return;const kb=Math.max(0,window.innerHeight-vv.height-vv.offsetTop);
  if(kb>100){fab.style.bottom=(kb+10)+"px";box.style.bottom=(kb+62)+"px";box.style.maxHeight=Math.max(180,vv.height-80)+"px"}
  else{fab.style.bottom="";box.style.bottom="";box.style.maxHeight=""}}
if(vv){vv.addEventListener("resize",place);vv.addEventListener("scroll",place)}
window.addEventListener("focusin",()=>setTimeout(place,350));window.addEventListener("focusout",()=>setTimeout(place,350));
new MutationObserver(()=>{if(!box.hidden)scanNums()}).observe(document.getElementById("app"),{childList:true,subtree:true});
document.getElementById("app").style.paddingBottom="70px";
// test hooks
window.__calc={evaluate,fmt,molar};
};