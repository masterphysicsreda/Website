/* Science Gate host for the Exam Standards Mapper: replaces the Claude page tools with the site's own (teacher sign-in, AI, shared lists, downloads). */
(function(){
  const api=async(path,body,signal)=>{const r=await fetch('/mawhiba/api/'+path,{method:'POST',credentials:'same-origin',signal,headers:{'content-type':'application/json'},body:JSON.stringify(body||{})});const j=await r.json().catch(()=>({}));
    if(!r.ok){const c=j.error||('http_'+r.status);const e=new Error(c==='signed_out'||c==='not_allowed'?'Please open this tool from Science Gate (Reports › Exam Alignment) while signed in as a teacher.':c==='no_key'?'The AI key is not set up on the website yet. The admin needs to add ANTHROPIC_API_KEY in the website settings.':c==='too_many'?'Daily AI limit reached. Try again tomorrow.':c);if(['rate_limited','prompt_too_large','image_rejected'].includes(c))e.code=c;throw e;}return j;};
  const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob);});
  async function sample(prompt,opts={}){const images=[];for(const im of opts.images||[]){let blob=im;if(blob.size>3.5e6)continue;images.push({type:blob.type||'image/jpeg',data:await b64(blob)});}
    try{return await api('t/ai',{prompt,images,json:!!opts._json,max:opts._json?24000:2000},opts.signal);}catch(e){if(e.name==='AbortError'){const x=new Error('');x.code='cancelled';throw x;}throw e;}}
  sample.json=async(prompt,opts={})=>{const {text}=await sample(prompt,{...opts,_json:true});let t=String(text||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/```\s*$/,'');
    const a=t.indexOf('{'),a2=t.indexOf('['),st=a<0?a2:a2<0?a:Math.min(a,a2),en=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));
    try{return JSON.parse(t.slice(st,en+1));}catch(_){const e=new Error('invalid_json');e.code='invalid_json';throw e;}};
  sample.limits=async()=>({images:{maxCount:8}});
  const db={collection:name=>({onSnapshot:async(cb,err)=>{try{const L=await api('t/scope/list');const P=L.plans.filter(p=>p.k.startsWith('examset:'));const docs=[];for(const p of P){const g=await api('t/scope/get',{k:p.k});if(g.data)docs.push({id:p.k.slice(8),data:()=>g.data});}cb({docs});}catch(e){err&&err(e);}}}),
    doc:path=>({set:async v=>{const id=path.split('/')[1];await api('t/scope/save',{k:'examset:'+id,data:v});}})};
  const downloads={save:async({filename,data})=>{const blob=data instanceof Blob?data:new Blob([data]);const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename||'download';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);}};
  window.claude={use:async n=>({sample,db,downloads})[n]||null};
  // tell Science Gate how tall the page is, so it can size the frame
  const post=()=>{try{parent!==window&&parent.postMessage({exh:document.documentElement.scrollHeight},location.origin);}catch(_){}};
  addEventListener('load',post);new ResizeObserver(post).observe(document.documentElement);
})();
