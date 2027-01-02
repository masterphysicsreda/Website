/* Science Gate answer pad: answer open and essay questions by typing or by hand (stylus, finger or mouse),
   on a ruled page like a notes app. Same way of answering as the Experimental Physics course.
   SGPad.create(host, {value, onChange, readOnly, ar}) → {get(), set(v), destroy()}
   value = {t: "typed text", ink: "encoded strokes", h: page height, m: "text"|"pen"}
   SGPad.png(ink, h, width) → data URL of the handwriting (for teachers and reviews)
   SGPad.enhance(textarea, storageKey) → adds the pen to any answer box and keeps the handwriting on this device */
(function () {
  "use strict";
  const W = 1000, H0 = 620, LINE = 40;
  const COLORS = [["#1f2a44", "Black"], ["#1b4fc4", "Blue"], ["#d32f2f", "Red"], ["#15803d", "Green"]];
  const SIZES = [[2, "Thin"], [3.5, "Medium"], [6, "Thick"]];
  const I = {
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1.5-5L16 4.5a2.1 2.1 0 0 1 3 3L8.5 18 4 20z"/><path d="M14.5 6l3 3"/></svg>',
    hl: '<svg viewBox="0 0 24 24"><path d="M9 15l-3 3h6l1-1"/><path d="M9 15l7.5-9.5a2 2 0 0 1 3 2.6L12 15.5z"/><path d="M4 21h16" stroke-width="3" opacity=".45"/></svg>',
    er: '<svg viewBox="0 0 24 24"><path d="M8 20h12"/><path d="M5.5 15.5l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8.6z"/><path d="M10 11l5 5"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
    clr: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    hand: '<svg viewBox="0 0 24 24"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7S5 17 4 14.5L3 12a1.4 1.4 0 0 1 2.4-1.4L8 13"/></svg>'
  };
  const CSS = `
.sgp{border:1.5px solid #e6dcb5;border-radius:14px;background:#fffdf5;overflow:hidden;margin:6px 0;font:14px system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#13294b}
.sgp-tabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid #eee3bf;background:#fff8dc;flex-wrap:wrap;align-items:center}
.sgp-tabs>button{all:unset;cursor:pointer;padding:7px 14px;border-radius:999px;font-weight:700;font-size:14px;color:#5f5a4d}
.sgp-tabs>button[aria-pressed=true]{background:#13294b;color:#fff}.sgp-tabs>button:focus-visible{outline:3px solid #2f9e6a}
.sgp-tabs .sgp-st{margin-inline-start:auto;font-size:12px;color:#7a6c3f}
.sgp-text textarea{display:block;width:100%;box-sizing:border-box;border:0;background:#fffef8 repeating-linear-gradient(180deg,transparent 0 31px,#d8e5f3 31px 32px);background-attachment:local;line-height:32px;padding:2px 14px 8px 46px;font:17px/32px system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;color:#13294b;min-height:170px;resize:vertical}
.sgp-text textarea:focus-visible{outline:3px solid #2f9e6a;outline-offset:-3px}
.sgp-tools{display:flex;flex-wrap:wrap;gap:3px;padding:5px 6px;border-bottom:1px solid #eee3bf;background:#fff;align-items:center}
.sgp-tools button{all:unset;box-sizing:border-box;min-width:38px;height:38px;border-radius:10px;display:inline-grid;place-items:center;cursor:pointer;color:#13294b;padding:0 6px;font-size:13px;font-weight:700}
.sgp-tools button:hover{background:#eef3f9}.sgp-tools button[aria-pressed=true]{background:#13294b;color:#fff}.sgp-tools button:focus-visible{outline:3px solid #2f9e6a}
.sgp-tools svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sgp-tools .sw{width:22px;height:22px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.sgp-tools button[aria-pressed=true] .sw{box-shadow:0 0 0 3px #2f9e6a}.sgp-tools .dot{background:currentColor;border-radius:50%}
.sgp-tools i{width:1px;height:24px;background:#e6dcb5;margin:0 2px}
.sgp-page{position:relative;background:#fffef8;overscroll-behavior:contain}
.sgp-page canvas{display:block;width:100%;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.sgp.scroll .sgp-page canvas{touch-action:pan-y}
.sgp-hint{position:absolute;left:52px;top:8px;color:#a39a7c;pointer-events:none;font-size:15px}
.sgp-foot{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:6px 8px;border-top:1px solid #eee3bf;background:#fff8dc}
.sgp-foot button{all:unset;cursor:pointer;font-weight:700;font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid #e6dcb5;background:#fff;color:#13294b}
.sgp-foot button:focus-visible{outline:3px solid #2f9e6a}.sgp-foot small{color:#7a6c3f}
.sgp.full{position:fixed;inset:0;z-index:2147483000;border-radius:0;margin:0;display:flex;flex-direction:column;border:0}
.sgp.full .sgp-pen{flex:1;display:flex;flex-direction:column;min-height:0}.sgp.full .sgp-page{flex:1;overflow:auto}
.sgp[data-ro] .sgp-tools,.sgp[data-ro] .sgp-foot button{display:none}
@media (max-width:560px){.sgp-tools .sz{display:none}.sgp-tools button{min-width:34px;height:34px}}`;
  let styled = false;
  const style = () => { if (styled) return; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); styled = true; };

  /* compact text form of the strokes: one line per stroke "colour|width|tool|x,y,p x,y,p …" */
  function enc(S) { return S.map(s => `${s.c}|${s.w}|${s.t}|${s.p.map(a => `${Math.round(a[0])},${Math.round(a[1])},${Math.round((a[2] ?? .5) * 9)}`).join(" ")}`).join("\n"); }
  function dec(t) { if (!t) return []; return String(t).split("\n").map(l => { const [c, w, tt, p] = l.split("|"); return { c, w: +w || 3, t: tt || "pen", p: (p || "").split(" ").filter(Boolean).map(x => { const [a, b, q] = x.split(",").map(Number); return [a, b, (q ?? 4.5) / 9]; }) }; }).filter(s => s.p.length); }
  function stroke(g, s, k) {
    const p = s.p; if (!p.length) return; g.save(); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = g.fillStyle = s.c;
    if (s.t === "hl") { g.globalAlpha = .33; g.globalCompositeOperation = "multiply"; g.lineWidth = s.w * 4.5 * k; g.beginPath(); g.moveTo(p[0][0] * k, p[0][1] * k);
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; g.quadraticCurveTo(a[0] * k, a[1] * k, (a[0] + b[0]) / 2 * k, (a[1] + b[1]) / 2 * k); } g.stroke(); g.restore(); return; }
    if (p.length === 1) { g.beginPath(); g.arc(p[0][0] * k, p[0][1] * k, Math.max(1, s.w * k * .7), 0, 7); g.fill(); g.restore(); return; }
    for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], m0 = i > 1 ? [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      g.lineWidth = Math.max(.7, s.w * k * (.5 + ((a[2] ?? .5) + (b[2] ?? .5)) / 2 * 1.1)); g.beginPath(); g.moveTo(m0[0] * k, m0[1] * k); g.quadraticCurveTo(a[0] * k, a[1] * k, m1[0] * k, m1[1] * k); if (i === p.length - 1) g.lineTo(b[0] * k, b[1] * k); g.stroke(); }
    g.restore();
  }
  function paper(g, w, h, k) { g.fillStyle = "#fffef8"; g.fillRect(0, 0, w, h); g.fillStyle = "#d8e5f3"; for (let y = LINE * k; y < h; y += LINE * k) g.fillRect(0, Math.round(y), w, Math.max(1, k)); g.fillStyle = "#f2c2c2"; g.fillRect(Math.round(44 * k), 0, Math.max(1, 1.5 * k), h); }
  function png(ink, h, width) {
    const S = dec(ink); if (!S.length) return ""; const hh = Math.max(h || 0, ...S.flatMap(s => s.p.map(a => a[1] + 30)), 200), wd = width || 900, k = wd / W;
    const c = document.createElement("canvas"); c.width = wd; c.height = Math.ceil(hh * k); const g = c.getContext("2d"); paper(g, c.width, c.height, k); S.forEach(s => stroke(g, s, k)); return c.toDataURL("image/png");
  }
  const pref = (() => { try { return JSON.parse(localStorage.getItem("sgpad") || "{}"); } catch (_) { return {}; } })();
  const savePref = () => { try { localStorage.setItem("sgpad", JSON.stringify(pref)); } catch (_) {} };

  function create(host, o) {
    style(); o = o || {}; const ar = !!o.ar, T = (e, a) => ar ? a : e;
    let v = Object.assign({ t: "", ink: "", h: H0, m: "" }, o.value || {}); let S = dec(v.ink), undo = [], redo = [], tool = pref.tool || "pen", color = pref.color || COLORS[1][0], size = pref.size || 3.5;
    if (!v.m) v.m = S.length && !v.t ? "pen" : (pref.mode || "text");
    v.h = Math.max(v.h || H0, H0, ...S.flatMap(s => s.p.map(a => a[1] + 120)));
    const root = document.createElement("div"); root.className = "sgp"; if (o.readOnly) root.dataset.ro = "1"; host.appendChild(root);
    const fire = () => { v.ink = enc(S); o.onChange && o.onChange(get()); };
    function get() { return { t: v.t, ink: enc(S), h: Math.round(v.h), m: v.m }; }
    root.innerHTML = `<div class="sgp-tabs" role="group" aria-label="${T("How to answer", "طريقة الإجابة")}"><button type="button" data-m="text">⌨️ ${T("Type", "كتابة")}</button><button type="button" data-m="pen">✏️ ${T("Pen", "قلم")}</button><span class="sgp-st" aria-live="polite"></span></div>
      <div class="sgp-text"><textarea dir="auto" aria-label="${T("Your answer", "إجابتك")}" placeholder="${T("Write your answer…", "اكتب إجابتك…")}" ${o.readOnly ? "readonly" : ""}></textarea></div>
      <div class="sgp-pen"><div class="sgp-tools" role="toolbar" aria-label="${T("Pen tools", "أدوات القلم")}"></div><div class="sgp-page"><canvas aria-label="${T("Handwritten answer", "إجابة بخط اليد")}"></canvas><p class="sgp-hint">${T("Write here with your pen or finger", "اكتب هنا بالقلم أو بإصبعك")}</p></div>
      <div class="sgp-foot"><button type="button" data-f="more">＋ ${T("More space", "مساحة أكبر")}</button><button type="button" data-f="full">⛶ ${T("Full screen", "ملء الشاشة")}</button><small>${T("Both typed and handwritten parts are kept.", "تُحفظ الكتابة والخط اليدوي معًا.")}</small></div></div>`;
    const ta = root.querySelector("textarea"), tools = root.querySelector(".sgp-tools"), page = root.querySelector(".sgp-page"), cv = page.querySelector("canvas"), g = cv.getContext("2d"), hint = page.querySelector(".sgp-hint"), st = root.querySelector(".sgp-st");
    ta.value = v.t || "";
    ta.addEventListener("input", () => { v.t = ta.value; fire(); });
    const mode = m => { v.m = m; pref.mode = m; savePref(); root.querySelectorAll("[data-m]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === m))); root.querySelector(".sgp-text").hidden = m !== "text"; root.querySelector(".sgp-pen").hidden = m !== "pen"; if (m === "pen") size_(); st.textContent = m === "text" && S.length ? T("✏️ Handwriting kept in Pen", "✏️ الخط اليدوي محفوظ في القلم") : m === "pen" && v.t ? T("⌨️ Typed text kept in Type", "⌨️ النص محفوظ في الكتابة") : ""; };
    root.querySelectorAll("[data-m]").forEach(b => b.onclick = () => mode(b.dataset.m));
    let k = 1;
    function size_() { const cw = page.clientWidth || host.clientWidth || 600; k = cw / W; const dpr = Math.min(3, window.devicePixelRatio || 1); cv.style.height = (v.h * k) + "px"; cv.width = Math.round(cw * dpr); cv.height = Math.round(v.h * k * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
    function draw() { paper(g, cv.width, cv.height, k); S.forEach(s => stroke(g, s, k)); if (cur) stroke(g, cur, k); hint.hidden = !!(S.length || cur); }
    function toolsUI() {
      tools.innerHTML = [["pen", I.pen, T("Pen", "قلم")], ["hl", I.hl, T("Highlighter", "تظليل")], ["er", I.er, T("Eraser", "ممحاة")]].map(([t, ic, n]) => `<button type="button" data-t="${t}" aria-pressed="${tool === t}" title="${n}" aria-label="${n}">${ic}</button>`).join("") + "<i></i>" +
        COLORS.map(([c, n]) => `<button type="button" data-c="${c}" aria-pressed="${color === c}" title="${n}" aria-label="${n}"><span class="sw" style="background:${c}"></span></button>`).join("") + '<i class="sz"></i>' +
        SIZES.map(([w, n]) => `<button type="button" class="sz" data-s="${w}" aria-pressed="${size === w}" title="${n}" aria-label="${n}"><span class="dot" style="width:${w * 2 + 3}px;height:${w * 2 + 3}px"></span></button>`).join("") + "<i></i>" +
        `<button type="button" data-a="undo" title="${T("Undo", "تراجع")}" aria-label="${T("Undo", "تراجع")}">${I.undo}</button><button type="button" data-a="redo" title="${T("Redo", "إعادة")}" aria-label="${T("Redo", "إعادة")}">${I.redo}</button><button type="button" data-a="clear" title="${T("Clear the page", "مسح الصفحة")}" aria-label="${T("Clear the page", "مسح الصفحة")}">${I.clr}</button>` +
        `<button type="button" data-a="finger" aria-pressed="${pref.finger !== false}" title="${T("Draw with finger", "الرسم بالإصبع")}" aria-label="${T("Draw with finger (off: finger scrolls)", "الرسم بالإصبع")}">${I.hand}</button>`;
      tools.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tool = pref.tool = b.dataset.t; savePref(); toolsUI(); });
      tools.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { color = pref.color = b.dataset.c; if (tool === "er") tool = "pen"; savePref(); toolsUI(); });
      tools.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { size = pref.size = +b.dataset.s; savePref(); toolsUI(); });
      tools.querySelector('[data-a="undo"]').onclick = () => { const u = undo.pop(); if (!u) return; redo.push(S); S = u; draw(); fire(); };
      tools.querySelector('[data-a="redo"]').onclick = () => { const r = redo.pop(); if (!r) return; undo.push(S); S = r; draw(); fire(); };
      tools.querySelector('[data-a="clear"]').onclick = () => { if (!S.length || !confirm(T("Clear the handwriting on this page?", "مسح الخط اليدوي في هذه الصفحة؟"))) return; undo.push(S); S = []; redo = []; draw(); fire(); };
      tools.querySelector('[data-a="finger"]').onclick = () => { pref.finger = pref.finger === false; savePref(); toolsUI(); };
      root.classList.toggle("scroll", pref.finger === false);
    }
    const pt = e => { const r = cv.getBoundingClientRect(), z = r.width ? r.width / W : k; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z, e.pointerType === "pen" ? (e.pressure || .5) : .5]; };
    let cur = null, pid = null, erasing = false, raf = 0;
    const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
    function eraseAt(q) { const n = S.length; S = S.filter(s => !s.p.some(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < 16 + s.w * (s.t === "hl" ? 3 : 1))); if (S.length !== n) sched(); }
    cv.addEventListener("pointerdown", e => {
      if (o.readOnly || pid !== null) return;
      if (e.pointerType === "pen" && !pref.seen) { pref.seen = true; pref.finger = false; savePref(); toolsUI(); }     /* first stylus touch: from now on the finger scrolls and the palm is ignored */
      if (e.pointerType === "touch" && pref.finger === false) return;
      if (e.pointerType === "mouse" && e.button > 0) return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId); pid = e.pointerId; undo.push(S.slice()); redo = []; if (undo.length > 60) undo.shift();
      if (tool === "er" || (e.buttons & 32)) { erasing = true; eraseAt(pt(e)); return; }
      cur = { t: tool, c: color, w: size, p: [pt(e)] }; sched();
    });
    cv.addEventListener("pointermove", e => { if (e.pointerId !== pid) return; e.preventDefault(); const L = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (erasing) { L.forEach(x => eraseAt(pt(x))); return; } if (!cur) return;
      L.forEach(x => { const q = pt(x), l = cur.p[cur.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.2) cur.p.push(q); });
      const y = cur.p[cur.p.length - 1][1]; if (y > v.h - 60) { v.h += 240; size_(); } else sched(); });
    const end = e => { if (e.pointerId !== pid) return; pid = null; if (erasing) { erasing = false; fire(); return; } if (cur) { S.push(cur); cur = null; draw(); fire(); } };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    root.querySelector('[data-f="more"]').onclick = () => { v.h += 400; size_(); fire(); };
    root.querySelector('[data-f="full"]').onclick = e => { const on = !root.classList.contains("full"); root.classList.toggle("full", on); e.currentTarget.textContent = on ? T("✓ Done", "✓ تم") : "⛶ " + T("Full screen", "ملء الشاشة"); document.documentElement.style.overflow = on ? "hidden" : ""; setTimeout(size_, 30); };
    const ro = new ResizeObserver(() => { if (v.m === "pen") size_(); }); ro.observe(page);
    toolsUI(); mode(o.readOnly ? (S.length ? "pen" : "text") : v.m);
    return { get, set(nv) { v = Object.assign(v, nv || {}); S = dec(v.ink); ta.value = v.t || ""; size_(); }, el: root, destroy() { ro.disconnect(); root.remove(); document.documentElement.style.overflow = ""; } };
  }

  /* add the pen to an existing answer box; the handwriting stays on this device under key */
  function enhance(ta, key, o) {
    if (!ta || ta._sgp) return ta && ta._sgp; o = o || {}; let saved = {}; try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (_) {}
    const box = document.createElement("div"); ta.after(box); ta.hidden = true;
    if (!ta.value && saved.t && o.keepText) ta.value = saved.t;
    const p = create(box, { ar: o.ar, readOnly: ta.readOnly || ta.disabled, value: { t: ta.value, ink: saved.ink || "", h: saved.h, m: saved.m },
      onChange: v => { if (ta.value !== v.t) { ta.value = v.t; ta.dispatchEvent(new Event("input", { bubbles: true })); } try { (v.ink || (o.keepText && v.t)) ? localStorage.setItem(key, JSON.stringify({ ink: v.ink, h: v.h, m: v.m, t: o.keepText ? v.t : undefined, u: Date.now() })) : localStorage.removeItem(key); } catch (_) {} o.onChange && o.onChange(v); } });
    ta._sgp = p; return p;
  }
  /* the handwriting kept by enhance() under a key */
  function stored(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (_) { return null; } }
  window.SGPad = { create, enhance, png, enc, dec, stored };
})();
