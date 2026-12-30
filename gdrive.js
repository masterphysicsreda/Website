/* Science Gate → the user's own Google Drive.
   Each user connects his own Google account. The site then keeps a folder "Science Gate · <name>" in his Drive with:
     Notes/          one PDF per notebook note (My notes)
     Slide writing/  each SAAT slide he wrote on, as a picture with his writing
     My records      a Google Sheet of his progress (SAAT sections, practice, lessons, notes)
   Only files that changed are uploaded again. The site can see only the files it made (Google scope drive.file).
   The Google access token stays in this browser tab's memory; nothing about the Drive is stored on the school server. */
(function () {
  "use strict";
  const SCOPE = "https://www.googleapis.com/auth/drive.file", API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
  const FOLDER = "application/vnd.google-apps.folder";
  let tok = null, tokExp = 0, client = null, busy = false, timer = null, lastErr = "";
  const uid = () => String((typeof CAL !== "undefined" && CAL.uid) || "");
  const me = () => (typeof CAL !== "undefined" && CAL.user) || {};
  const cid = () => { try { return (typeof SITE !== "undefined" && SITE.gdrive) || ""; } catch (_) { return ""; } };
  const LK = k => "sg_gd:" + uid() + ":" + k;
  const lget = (k, d) => { try { const v = localStorage.getItem(LK(k)); return v == null ? d : JSON.parse(v); } catch (_) { return d; } };
  const lset = (k, v) => { try { localStorage.setItem(LK(k), JSON.stringify(v)); } catch (_) {} };
  const inApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const toast = (t, bad) => { try { lxToast(t, bad); } catch (_) {} };
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + ":" + s.length; };
  const safe = s => String(s || "").replace(/[\\/:*?"<>|#\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "Untitled";

  /* ---------- Google sign-in (Google Identity Services, in the browser) ---------- */
  function gis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    return new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = () => ok(); s.onerror = () => no(new Error("Google sign-in could not load. Check the internet.")); document.head.appendChild(s); });
  }
  async function token(interactive) {
    if (tok && Date.now() < tokExp - 60e3) return tok;
    if (!cid()) throw Object.assign(new Error("Google Drive is not set up for this website yet. Ask the admin."), { code: "no_client" });
    await gis();
    return new Promise((ok, no) => {
      client = google.accounts.oauth2.initTokenClient({ client_id: cid(), scope: SCOPE, prompt: interactive ? "" : "none",
        callback: r => { if (r.error) { no(Object.assign(new Error(r.error_description || r.error), { code: r.error })); return; } tok = r.access_token; tokExp = Date.now() + (+r.expires_in || 3600) * 1000; lset("on", true); ok(tok); },
        error_callback: e => no(Object.assign(new Error(e && e.message || "Sign-in window closed"), { code: e && e.type || "popup" })) });
      client.requestAccessToken({ prompt: interactive && !lget("on", false) ? "consent" : "" });
    });
  }
  async function gfetch(url, opt, retry) {
    const t = await token(false);
    const r = await fetch(url, { ...opt, headers: { ...(opt && opt.headers || {}), Authorization: "Bearer " + t } });
    if (r.status === 401 && !retry) { tok = null; return gfetch(url, opt, true); }
    if (!r.ok) { let m = r.status + ""; try { const j = await r.json(); m = (j.error && j.error.message) || m; } catch (_) {} throw Object.assign(new Error(m), { status: r.status }); }
    return r.status === 204 ? null : r.json();
  }

  /* ---------- Drive files ---------- */
  async function folder(name, parent) {
    const map = lget("folders", {}), key = (parent || "root") + "/" + name;
    if (map[key]) { try { const f = await gfetch(`${API}/files/${map[key]}?fields=id,trashed`); if (f && !f.trashed) return map[key]; } catch (_) {} }
    const q = `name='${name.replace(/'/g, "\\'")}' and mimeType='${FOLDER}' and trashed=false and '${parent || "root"}' in parents`;
    const l = await gfetch(`${API}/files?q=${encodeURIComponent(q)}&fields=files(id)&spaces=drive`);
    let id = l.files && l.files[0] && l.files[0].id;
    if (!id) id = (await gfetch(`${API}/files?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, mimeType: FOLDER, parents: parent ? [parent] : undefined }) })).id;
    map[key] = id; lset("folders", map); return id;
  }
  async function put(key, name, blob, parent, as, h) {
    const map = lget("files", {}), was = map[key];
    if (was && was.h === h) return "same";
    const meta = { name }; if (!was) { meta.parents = [parent]; if (as) meta.mimeType = as; }
    const body = new FormData();
    body.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
    body.append("file", blob);
    let r;
    try { r = was ? await gfetch(`${UP}/files/${was.id}?uploadType=multipart&fields=id`, { method: "PATCH", body }) : null; }
    catch (e) { if (e.status === 404) { delete map[key]; lset("files", map); return put(key, name, blob, parent, as, h); } throw e; }
    if (!r) r = await gfetch(`${UP}/files?uploadType=multipart&fields=id`, { method: "POST", body });
    map[key] = { id: r.id, h }; lset("files", map); return was ? "updated" : "new";
  }

  /* ---------- what to upload ---------- */
  function placeName(id) {
    try { if (typeof BIOX !== "undefined" && BIOX.byId && BIOX.byId[id]) return BIOX.byId[id].t; } catch (_) {}
    const m = /^saat-(en|ar)-([a-z]+)\|?(s\d+)?/.exec(id); if (m) return `SAAT ${({ bio: "Biology", chem: "Chemistry", phys: "Physics", math: "Math" })[m[2]] || m[2]} ${m[3] || ""} (${m[1] === "ar" ? "Arabic" : "English"})`.trim();
    return id.replace(/[|_:]+/g, " ");
  }
  function notes() {
    const pre = "notes_" + uid() + "_", out = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k || !k.startsWith(pre)) continue;
      let L = []; try { L = JSON.parse(localStorage.getItem(k) || "[]"); } catch (_) {}
      const place = k.slice(pre.length); L.forEach(n => { if (n && (n.text || (n.strokes && n.strokes.length) || n.title)) out.push({ place, n }); }); }
    return out;
  }
  function slideInk() {
    const id = (me().t ? "teacher" : uid().replace(/[^A-Za-z0-9-]/g, "")), out = [];
    let idx = {}; try { idx = JSON.parse(localStorage.getItem("saatinkidx:" + id) || "{}"); } catch (_) {}
    Object.entries(idx).forEach(([k, v]) => { const raw = localStorage.getItem(k) || (v.paper && localStorage.getItem(k + ":t") ? "[]" : ""); if (raw) out.push({ k, v, raw }); });
    return out;
  }
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  async function slidePng(x) {
    if (x.v.pad && window.SGPad) { const d = JSON.parse(x.raw || "{}"), u = SGPad.png(d.ink || "", d.h, 1200); return (await fetch(u)).blob(); }
    let img = null; if (x.v.img) img = await loadImg(x.v.img);
    const W = img ? (img.naturalWidth || 1600) : 1200, H = img ? (img.naturalHeight || 900) : 1500, c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (img) g.drawImage(img, 0, 0, W, H);
    else { g.fillStyle = "#fffef8"; g.fillRect(0, 0, W, H); g.fillStyle = "#cfe0f3"; for (let y = 18 * W / 380 + 31 * W / 380; y < H; y += 32 * W / 380) g.fillRect(0, y, W, Math.max(1, W / 380)); }
    if (window.SGInk && SGInk.render) SGInk.render(g, JSON.parse(x.raw), W, H);
    return new Promise(ok => c.toBlob(b => ok(b), "image/png"));
  }
  async function records() {
    const rows = [["Section", "Item", "Status", "Details", "Updated"]], u = me();
    let P = {}; try { if (typeof saatApi === "function" && !u.t) P = (await saatApi("prog", {})).p || {}; } catch (_) {}
    Object.entries(P).forEach(([k, v]) => rows.push(["SAAT", placeName(k), v && v.done ? "Done" : "Started", typeof v === "object" ? Object.entries(v).filter(([a]) => a !== "done").map(([a, b]) => `${a}: ${typeof b === "object" ? JSON.stringify(b) : b}`).join("; ") : String(v), ""]));
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || "";
      if (k.startsWith("prepq:" + uid() + ":")) { try { const j = JSON.parse(localStorage.getItem(k)); const s = Object.values(j.s || {}); rows.push(["Prepare for Exam", k.split(":").slice(2).join(" "), `${s.filter(x => x === "correct").length} correct of ${s.length} answered`, "", j.t ? new Date(j.t).toLocaleString("en-GB") : ""]); } catch (_) {} }
      if (k.startsWith("lx_") && k.endsWith("_" + uid())) { try { const j = JSON.parse(localStorage.getItem(k)); const q = Object.values(j.q || {}); rows.push(["Lessons", placeName(k.slice(3, -(uid().length + 1))), `${q.filter(x => x && (x.ok || x.c)).length} of ${q.length} questions right`, Object.keys(j.ch || {}).length ? `checks: ${Object.keys(j.ch).length}` : "", ""]); } catch (_) {} }
    }
    notes().forEach(({ place, n }) => rows.push(["My notes", placeName(place), safe(n.title), `${(n.text || "").length} letters · ${(n.strokes || []).length} pen strokes`, new Date(n.u || n.c || Date.now()).toLocaleString("en-GB")]));
    slideInk().forEach(x => rows.push([x.v.paper ? "Test question notes" : "Slide writing", `${x.v.e ? x.v.e + " · " : ""}${x.v.t}`, x.v.paper ? `${x.v.n}: ${x.v.q || ""}` : `slide ${x.v.n}`, x.v.pad ? ((()=>{ try { return JSON.parse(x.raw).t || ""; } catch (_) { return ""; } })()) : x.v.paper ? (localStorage.getItem(x.k + ":t") || "") : "", new Date(x.v.u || Date.now()).toLocaleString("en-GB")]));
    rows.splice(1, 0, ["Account", u.n || "", u.g || "", "Saved from Science Gate", ""]);
    return rows.map(r => r.map(c => `"${String(c == null ? "" : c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  }

  /* ---------- one sync ---------- */
  async function sync(interactive, report) {
    if (busy) return; busy = true; lastErr = ""; const say = t => { if (report) report(t); };
    let n = 0, same = 0, bad = 0;
    try {
      await token(interactive);
      const root = await folder(`Science Gate · ${safe(me().n || "My work")}`, null);
      say("Notes…");
      const N = notes();
      if (N.length) { const f = await folder("Notes", root);
        for (const { place, n: note } of N) { try { const bytes = nbPdfBytes(note, placeName(place)), r = await put("note:" + place + ":" + note.id, `${safe(placeName(place))} – ${safe(note.title)}.pdf`, new Blob([bytes], { type: "application/pdf" }), f, null, hash(JSON.stringify(note))); r === "same" ? same++ : n++; } catch (e) { bad++; console.warn("note", e); } } }
      say("Slide writing…");
      const S = slideInk();
      if (S.length) { const fs = {}, fold = async n => fs[n] || (fs[n] = await folder(n, root));
        for (const x of S) { const f = await fold(x.v.paper ? "Test question notes" : "Slide writing"); try { const h = hash(x.raw + (x.v.paper ? localStorage.getItem(x.k + ":t") || "" : "")); if ((lget("files", {})["ink:" + x.k] || {}).h === h) { same++; continue; } const b = await slidePng(x); const r = await put("ink:" + x.k, x.v.paper ? `${safe(x.v.t)} – ${safe(x.v.n)} notes.png` : `${safe((x.v.e ? x.v.e + " - " : "") + x.v.t)} – slide ${x.v.n}.png`, b, f, null, h); r === "same" ? same++ : n++; } catch (e) { bad++; console.warn("ink", e); } } }
      say("Records…");
      const csv = await records(), r = await put("records", "My records", new Blob(["\ufeff" + csv], { type: "text/csv" }), root, "application/vnd.google-apps.spreadsheet", hash(csv));
      r === "same" ? same++ : n++;
      lset("last", { t: Date.now(), n, same, bad, root });
      return { n, same, bad, root };
    } catch (e) { lastErr = e.message || String(e); throw e; }
    finally { busy = false; }
  }
  function soon() { if (!lget("auto", true) || !lget("on", false) || !tok) return; clearTimeout(timer); timer = setTimeout(() => sync(false).catch(() => {}), 25e3); }

  /* ---------- the dialog ---------- */
  function dialog() {
    const d = document.createElement("dialog"); d.className = "admdlg gddlg"; document.body.appendChild(d); d.addEventListener("close", () => d.remove());
    const draw = () => {
      const on = lget("on", false), last = lget("last", null), auto = lget("auto", true), ok = !!tok && Date.now() < tokExp;
      d.innerHTML = `<h3 style="margin:0 0 6px">☁️ My Google Drive <span class="psub">· جوجل درايف</span></h3>
        <p class="psub" style="margin:0 0 12px">Save your work in <b>your own</b> Google Drive: your notes (PDF), the slides you wrote on (pictures) and a <b>My records</b> sheet of your progress. They go into a folder called <b>Science Gate · ${E(me().n || "")}</b>. The website can only see the files it makes there. · احفظ أعمالك في حسابك على جوجل درايف.</p>
        ${!cid() ? `<p class="admlv warn" style="display:block">Google Drive is not switched on for this website yet. ${me().t ? "The admin adds the Google client ID in Admin → Settings." : "Ask your teacher."}</p>` : ""}
        ${inApp() ? `<p class="admlv warn" style="display:block">Google does not allow signing in inside the app. Open <b>sciencegate.pages.dev</b> in Safari or Chrome to connect your Drive.</p>` : ""}
        <div class="gdst">${ok ? `<span class="admlv ok">✓ Connected</span>` : on ? `<span class="admlv warn">Connected before · press Save now to sign in again</span>` : `<span class="psub">Not connected</span>`}
          ${last ? `<span class="psub">Last saved ${new Date(last.t).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · ${last.n} new or changed, ${last.same} already saved${last.bad ? `, ${last.bad} could not be saved` : ""}</span>` : ""}</div>
        <label class="xtog" style="margin:10px 0"><input type="checkbox" id="gdauto" ${auto ? "checked" : ""}> Save my work to Drive automatically while I use the website</label>
        <div class="admbtns"><button class="sbtn on" id="gdgo" ${cid() && !inApp() ? "" : "disabled"}>${on ? "☁️ Save now" : "🔗 Connect my Google Drive"}</button>
          ${last && last.root ? `<a class="sbtn" href="https://drive.google.com/drive/folders/${E(last.root)}" target="_blank" rel="noopener">Open my folder ↗</a>` : ""}
          ${on ? `<button class="sbtn" id="gdoff">Disconnect</button>` : ""}<button class="sbtn" id="gdx">Close</button></div>
        <p class="admmsg" id="gdmsg" aria-live="polite">${E(lastErr)}</p>`;
      d.querySelector("#gdx").onclick = () => d.close();
      d.querySelector("#gdauto").onchange = e => lset("auto", e.target.checked);
      const off = d.querySelector("#gdoff"); if (off) off.onclick = () => { if (tok && window.google) try { google.accounts.oauth2.revoke(tok, () => {}); } catch (_) {} tok = null; lset("on", false); lset("files", {}); lset("folders", {}); lset("last", null); draw(); toast("Google Drive disconnected. Your files stay in your Drive."); };
      d.querySelector("#gdgo").onclick = async () => { const m = d.querySelector("#gdmsg"); m.textContent = "Signing in with Google…";
        try { const r = await sync(true, t => m.textContent = "Saving " + t); draw(); d.querySelector("#gdmsg").innerHTML = `✓ Saved · ${r.n} new or changed, ${r.same} already in your Drive${r.bad ? ` · ${r.bad} could not be saved` : ""}`; }
        catch (e) { draw(); d.querySelector("#gdmsg").textContent = e.code === "popup_closed" || e.code === "popup" ? "The Google window was closed or blocked. Allow pop-ups and try again." : e.code === "access_denied" ? "You did not allow access. Nothing was saved." : "Could not save: " + e.message; } };
    };
    draw(); d.showModal();
  }

  /* menu item in the profile menu */
  new MutationObserver(() => { const m = document.getElementById("pfmenu"); if (!m || m.hidden || m.querySelector("#pfgd") || !uid()) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "pfgd"; b.innerHTML = "<span>☁️</span> My Google Drive · جوجل درايف"; b.onclick = () => { m.hidden = true; dialog(); };
    const ai = m.querySelector("#pfai"); ai ? ai.after(b) : m.insertBefore(b, m.querySelector("#pfml") || null); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  /* save automatically after notes or slide writing change (also from the SAAT frames, which share this site's storage) */
  addEventListener("storage", e => { if (e.key && (e.key.startsWith("notes_") || e.key.includes(":ink:") || e.key.startsWith("saatqn:") || e.key.startsWith("prepq:"))) soon(); });
  { const s0 = window.nbStore; if (typeof s0 === "function") window.nbStore = function () { const r = s0.apply(this, arguments); soon(); return r; }; }
  setInterval(() => soon(), 10 * 60e3);
  document.head.insertAdjacentHTML("beforeend", `<style>.gddlg{margin:auto;max-width:min(580px,94vw)}.gddlg .xtog{display:flex!important;align-items:center;gap:10px;justify-content:flex-start}
.gddlg .xtog input{width:20px!important;height:20px!important;flex:none;margin:0!important}.gddlg .gdst{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.gddlg #gdgo{background:#13294b!important;color:#fff!important;border-color:#13294b!important}.gddlg #gdgo:disabled{opacity:.5;cursor:not-allowed}</style>`);
  window.SGDrive = { open: dialog, sync, status: () => ({ on: lget("on", false), connected: !!tok, last: lget("last", null) }) };
})();
