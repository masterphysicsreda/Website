/* Science Gate · AI accounts
   Every user (admin, teacher, student) can connect their OWN AI account. Order used by aiCall():
   1) the user's own account on this device (Claude, ChatGPT, Gemini, OpenRouter, any OpenAI-compatible service, or copy-and-paste with any chat AI)
   2) the school's spare account on the server (the admin's key; more spare keys can be added as ANTHROPIC_API_KEY_2, _3 …).
   Personal keys stay in this browser only (never sent to the school server). */
(function(){
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>String((typeof CAL!=="undefined"&&CAL.uid)||(typeof HS!=="undefined"&&HS.uid)||"guest");
const role=()=>{const u=(typeof CRS!=="undefined"&&CRS.user)||{};return (typeof isAdmin==="function"&&isAdmin())?"admin":u.t?"teacher":"student";};
const K=()=>"sg_ai:"+uid();
const PROV={
 claude:{n:"Claude (Anthropic)",ic:"🟠",model:"claude-sonnet-5-5",keyUrl:"https://console.anthropic.com/settings/keys",hint:"Starts with sk-ant-"},
 openai:{n:"ChatGPT (OpenAI)",ic:"🟢",model:"gpt-5-mini",keyUrl:"https://platform.openai.com/api-keys",hint:"Starts with sk-"},
 gemini:{n:"Gemini (Google)",ic:"🔵",model:"gemini-2.5-flash",keyUrl:"https://aistudio.google.com/apikey",hint:"Free key from Google AI Studio"},
 openrouter:{n:"OpenRouter (any model)",ic:"🟣",model:"openrouter/auto",keyUrl:"https://openrouter.ai/keys",hint:"One key for many AI models"},
 custom:{n:"Other (OpenAI-compatible)",ic:"⚙️",model:"",keyUrl:"",hint:"Groq, DeepSeek, Mistral, a school server …"},
 manual:{n:"My chat account, no key (copy & paste)",ic:"📋",model:"",keyUrl:"",hint:"Use claude.ai, chatgpt.com or gemini.google.com in another tab"}};
function get(){try{return JSON.parse(localStorage.getItem(K())||"null");}catch(_){return null;}}
function put(v){try{if(v)localStorage.setItem(K(),JSON.stringify(v));else localStorage.removeItem(K());}catch(_){}}
const hasOwn=()=>{const c=get();return !!(c&&(c.prov==="manual"||c.key));};

async function viaOwn(c,{prompt,system,json,max,images}){const sys=(system||"")+(json?"\nReply with only the JSON requested, no other text.":"");const mt=Math.min(16000,max||4000);
  if(c.prov==="manual")return manual(sys,prompt);
  if(c.prov==="claude"){const content=[...(images||[]).map(i=>({type:"image",source:{type:"base64",media_type:i.type,data:i.data}})),{type:"text",text:prompt}];
    const r=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"x-api-key":c.key,"anthropic-version":"2023-06-01","content-type":"application/json","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({model:c.model||PROV.claude.model,max_tokens:mt,system:sys||undefined,messages:[{role:"user",content}]})});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||("Claude error "+r.status));return (d.content||[]).filter(x=>x.type==="text").map(x=>x.text).join("");}
  if(c.prov==="gemini"){const parts=[...(images||[]).map(i=>({inline_data:{mime_type:i.type,data:i.data}})),{text:prompt}];
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model||PROV.gemini.model)}:generateContent?key=${encodeURIComponent(c.key)}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({systemInstruction:sys?{parts:[{text:sys}]}:undefined,contents:[{role:"user",parts}],generationConfig:{maxOutputTokens:mt,...(json?{responseMimeType:"application/json"}:{})}})});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||("Gemini error "+r.status));return (d.candidates?.[0]?.content?.parts||[]).map(p=>p.text||"").join("");}
  const base=c.prov==="openai"?"https://api.openai.com/v1":c.prov==="openrouter"?"https://openrouter.ai/api/v1":String(c.base||"").replace(/\/+$/,"");
  if(!/^https:\/\//.test(base))throw new Error("The service address must start with https://");
  const content=images&&images.length?[{type:"text",text:prompt},...images.map(i=>({type:"image_url",image_url:{url:`data:${i.type};base64,${i.data}`}}))]:prompt;
  const r=await fetch(base+"/chat/completions",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+c.key},body:JSON.stringify({model:c.model||PROV[c.prov]?.model||"gpt-5-mini",messages:[...(sys?[{role:"system",content:sys}]:[]),{role:"user",content}],max_completion_tokens:mt})});
  const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error?.message||("AI error "+r.status));return d.choices?.[0]?.message?.content||"";}

function dlg(html,cls){const d=document.createElement("dialog");d.className="aidlg "+(cls||"");d.innerHTML=html;document.body.appendChild(d);d.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>d.close());d.addEventListener("close",()=>setTimeout(()=>d.remove(),50));d.showModal();return d;}
function manual(sys,prompt){const full=(sys?sys+"\n\n":"")+prompt;return new Promise((ok,no)=>{const d=dlg(`<h3>📋 Ask your AI chat</h3><p class="psub">1. Copy the request. 2. Paste it in your AI chat (Claude, ChatGPT, Gemini or any other). 3. Copy the whole answer and paste it below.</p>
  <textarea readonly rows="6" id="aimq">${esc(full)}</textarea><div class="aibtns"><button class="pbtn" id="aimc">📋 Copy the request</button><a class="sbtn" href="https://claude.ai/new" target="_blank" rel="noopener">Claude ↗</a><a class="sbtn" href="https://chatgpt.com/" target="_blank" rel="noopener">ChatGPT ↗</a><a class="sbtn" href="https://gemini.google.com/app" target="_blank" rel="noopener">Gemini ↗</a></div>
  <textarea rows="7" id="aima" dir="auto" placeholder="Paste the AI's answer here"></textarea><div class="aibtns"><button class="pbtn" id="aimok">Use this answer</button><button class="sbtn" data-x>Cancel</button></div>`);
  let done=false;d.querySelector("#aimc").onclick=async()=>{try{await navigator.clipboard.writeText(full);d.querySelector("#aimc").textContent="✓ Copied";}catch(_){d.querySelector("#aimq").select();}};
  d.querySelector("#aimok").onclick=()=>{const t=d.querySelector("#aima").value.trim();if(!t)return;done=true;d.close();ok(t);};d.addEventListener("close",()=>{if(!done)no(new Error("cancelled"));});});}

async function viaSchool(o){const r=role();
  if(r==="student"){const j=await saatApi("ai",{prompt:o.prompt,system:o.system||"",json:o.json?1:0,max:o.max||2000});return j.text||"";}
  const j=await mwApi("t/ai",{prompt:(o.system?o.system+"\n\n":"")+o.prompt,images:o.images||[],json:o.json?1:0,max:o.max||8000});return j.text||"";}

async function aiCall(o){const c=get();
  if(c&&(c.prov==="manual"||c.key)){try{return await viaOwn(c,o);}catch(e){if(e.message==="cancelled")throw e;if(c.noSpare)throw e;console.warn("own AI failed, using the school account",e);}}
  try{return await viaSchool(o);}catch(e){const m=String(e.message||e);if(/no_key|not_allowed|signed_out|503/.test(m)&&!c){const err=new Error("no_ai");err.code="no_ai";throw err;}throw e;}}

function setup(opts={}){const c=get()||{prov:"claude"};const r=role();
  const d=dlg(`<h3>🤖 My AI account <span class="ar">حساب الذكاء الاصطناعي</span></h3>
  <p class="psub">${opts.first?"<b>Welcome!</b> Connect your own AI account so the AI tools work for you. ":""}Choose any AI you use. Your key is kept <b>only in this browser</b> on this device and is sent only to the AI company you choose. If yours stops working, the school's spare account is used${r==="student"?" (with a small daily limit)":""}.</p>
  <div class="aiprov">${Object.entries(PROV).map(([k,p])=>`<label class="aip${c.prov===k?" on":""}"><input type="radio" name="aipv" value="${k}" ${c.prov===k?"checked":""}><span class="ic">${p.ic}</span><b>${p.n}</b><small>${p.hint}</small></label>`).join("")}</div>
  <div id="aiflds"></div><p class="psub" id="aimsg" aria-live="polite"></p>
  <div class="aibtns"><button class="pbtn" id="aisave">Save on this device</button><button class="sbtn" id="aitest">Test</button>${hasOwn()?`<button class="sbtn" id="aidel">Remove my account</button>`:""}<button class="sbtn" data-x>Close</button></div>`,"aisetup");
  const draw=()=>{const k=d.querySelector("[name=aipv]:checked").value,p=PROV[k];d.querySelectorAll(".aip").forEach(l=>l.classList.toggle("on",l.querySelector("input").checked));
    d.querySelector("#aiflds").innerHTML=k==="manual"?`<p class="psub">No key needed. When a tool asks the AI, you get the request to copy into your own chat (Claude, ChatGPT, Gemini, Copilot …) and paste the answer back.</p>`:
     `${k==="custom"?`<label class="aif">Service address (base URL)<input id="aibase" dir="ltr" placeholder="https://api.groq.com/openai/v1" value="${esc(c.prov===k?c.base||"":"")}"></label>`:""}
      <label class="aif">API key ${p.keyUrl?`<a href="${p.keyUrl}" target="_blank" rel="noopener">get a key ↗</a>`:""}<input id="aikey" type="password" autocomplete="off" dir="ltr" placeholder="${esc(p.hint)}" value="${esc(c.prov===k?c.key||"":"")}"></label>
      <label class="aif">Model (optional)<input id="aimodel" dir="ltr" placeholder="${esc(p.model||"model name")}" value="${esc(c.prov===k?c.model||"":"")}"></label>`;};
  d.querySelectorAll("[name=aipv]").forEach(x=>x.onchange=draw);draw();
  const read=()=>{const k=d.querySelector("[name=aipv]:checked").value;return {prov:k,key:d.querySelector("#aikey")?.value.trim()||"",model:d.querySelector("#aimodel")?.value.trim()||"",base:d.querySelector("#aibase")?.value.trim()||""};};
  const msg=t=>d.querySelector("#aimsg").textContent=t;
  d.querySelector("#aisave").onclick=()=>{const v=read();if(v.prov!=="manual"&&!v.key){msg("Paste your API key first, or choose “My chat account, no key”.");return;}put(v);msg("✓ Saved on this device.");setTimeout(()=>d.close(),700);aiBadge();};
  d.querySelector("#aitest").onclick=async()=>{const v=read();msg("Testing…");try{const t=await viaOwn(v,{prompt:"Reply with the single word: ready",max:20});msg("✓ Working: "+String(t).trim().slice(0,60));}catch(e){msg("✗ "+(e.message==="cancelled"?"Cancelled":e.message));}};
  const del=d.querySelector("#aidel");if(del)del.onclick=()=>{put(null);msg("Removed. The school's spare account will be used.");aiBadge();};
  try{sessionStorage.setItem("sg_ai_seen:"+uid(),"1");}catch(_){}return d;}
function aiBadge(){document.querySelectorAll("[data-aistate]").forEach(e=>{const c=get();e.textContent=c?(PROV[c.prov]?.ic+" "+PROV[c.prov]?.n):"School account (spare)";});}
function maybeAsk(){if(hasOwn())return;try{if(sessionStorage.getItem("sg_ai_seen:"+uid()))return;}catch(_){}setup({first:true});}
window.SGAI={call:aiCall,setup,hasOwn,get,maybeAsk,badge:aiBadge,PROV};
})();
