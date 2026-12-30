/* Science Gate ink: write on presentation slides with a stylus, finger or mouse.
   - Apple Pencil / Surface / Samsung pen: pressure-sensitive; the palm is ignored once a pen is used.
   - Ink is kept per slide on this device and drawn in slide coordinates, so it stays in place at any size or in full screen. */
(function () {
  "use strict";
  const COLORS = [["#1f2a44", "Black"], ["#1b4fc4", "Blue"], ["#d32f2f", "Red"], ["#15803d", "Green"], ["#f59e0b", "Orange"]];
  const SIZES = [[2, "Thin"], [4, "Medium"], [8, "Thick"]];
  const IC = {
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1.5-5L16 4.5a2.1 2.1 0 0 1 3 3L8.5 18 4 20z"/><path d="M14.5 6l3 3"/></svg>',
    hl: '<svg viewBox="0 0 24 24"><path d="M9 15l-3 3h6l1-1"/><path d="M9 15l7.5-9.5a2 2 0 0 1 3 2.6L12 15.5z"/><path d="M4 21h16" stroke-width="3" opacity=".45"/></svg>',
    er: '<svg viewBox="0 0 24 24"><path d="M8 20h12"/><path d="M5.5 15.5l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 19H8.6z"/><path d="M10 11l5 5"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/></svg>',
    clr: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  const css = `
.inkc{position:absolute;z-index:3;touch-action:auto;pointer-events:none}
.inkon .inkc{pointer-events:auto;touch-action:none;cursor:crosshair}
.inkon .inkc.er{cursor:cell}
.inkbar{position:absolute;z-index:6;top:8px;left:50%;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:4px;align-items:center;max-width:calc(100% - 16px);
  background:rgba(255,255,255,.96);border:1px solid rgba(15,29,51,.15);border-radius:16px;padding:5px 6px;box-shadow:0 8px 24px -10px rgba(0,0,0,.45);font:600 13px system-ui,sans-serif;color:#13294b}
.inkbar button{all:unset;box-sizing:border-box;min-width:40px;height:40px;border-radius:11px;display:inline-grid;place-items:center;cursor:pointer;padding:0 6px;color:#13294b}
.inkbar button:hover{background:#eef3f9}.inkbar button[aria-pressed=true]{background:#13294b;color:#fff}
.inkbar button:focus-visible{outline:3px solid #2f9e6a;outline-offset:1px}
.inkbar svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.inkbar .sw{width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.inkbar button[aria-pressed=true] .sw{box-shadow:0 0 0 3px #2f9e6a}
.inkbar .dot{background:currentColor;border-radius:50%}
.inkbar i{width:1px;height:26px;background:rgba(15,29,51,.15);margin:0 2px}
.inkbar[hidden]{display:none}
.inkpen{all:unset;box-sizing:border-box;position:absolute;z-index:6;right:12px;bottom:12px;display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 16px;border-radius:999px;background:#13294b;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 20px -8px rgba(0,0,0,.6)}
.inkpen svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.inkpen:focus-visible{outline:3px solid #8fe3b8;outline-offset:2px}
.inkon .inkpen{background:#2f9e6a}
.inkhint{position:absolute;z-index:6;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(19,41,75,.92);color:#fff;font:600 13px system-ui,sans-serif;padding:6px 12px;border-radius:999px;pointer-events:none;opacity:0;transition:opacity .3s}
.inkhint.show{opacity:1}
.inksm .inkbar{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;top:4px;left:4px;right:4px;transform:none;max-width:none;border-radius:12px;padding:3px;gap:2px;scrollbar-width:none}
.inksm .inkbar::-webkit-scrollbar{display:none}.inksm .inkbar button{min-width:34px;height:34px;flex:none}.inksm .inkbar svg{width:19px;height:19px}.inksm .inkbar .sw{width:20px;height:20px}
.inksm .inkbar .sz{display:none}.inksm .inkpen{height:38px;padding:0 12px;font-size:13px;right:6px;bottom:6px}.inksm.inkon .inkpen .lbl{display:none}
@media (prefers-reduced-motion:reduce){.inkhint{transition:none}}`;
  let styled = false;
  function drawStroke(c, s, W, H) {
      const p = s.p; if (!p.length) return;
      const k = W / 1000;
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      if (s.t === "hl") { c.globalAlpha = .35; c.globalCompositeOperation = "multiply"; }
      c.strokeStyle = s.c; c.fillStyle = s.c;
      if (p.length === 1) { c.beginPath(); c.arc(p[0][0] * W, p[0][1] * H, Math.max(1, s.w * k * (s.t === "hl" ? 3 : 1) * (p[0][2] || .5) * 1.1), 0, 7); c.fill(); c.restore(); return; }
      if (s.t === "hl") {                                     /* one path, one colour: no dots where segments overlap */
        c.lineWidth = Math.max(2, s.w * k * 3.2); c.beginPath(); c.moveTo(p[0][0] * W, p[0][1] * H);
        for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; c.quadraticCurveTo(a[0] * W, a[1] * H, (a[0] + b[0]) / 2 * W, (a[1] + b[1]) / 2 * H); }
        const z = p[p.length - 1]; c.lineTo(z[0] * W, z[1] * H); c.stroke(); c.restore(); return;
      }
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], m0 = i > 1 ? [(p[i - 2][0] + a[0]) / 2, (p[i - 2][1] + a[1]) / 2] : a, m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const pr = s.t === "hl" ? 1 : .45 + ((a[2] ?? .5) + (b[2] ?? .5)) / 2 * 1.1;
        c.lineWidth = Math.max(.8, s.w * k * pr * (s.t === "hl" ? 3.2 : 1));
        c.beginPath(); c.moveTo(m0[0] * W, m0[1] * H); c.quadraticCurveTo(a[0] * W, a[1] * H, m1[0] * W, m1[1] * H);
        if (i === p.length - 1) c.lineTo(b[0] * W, b[1] * H);
        c.stroke();
      }
      c.restore();
    }

  function attach(stage, img, key, opts) {
    opts = opts || {};
    if (!styled) { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); styled = true; }
    const ar = !!opts.ar, T = (en, a) => ar ? a : en;
    const store = { get() { try { return JSON.parse(localStorage.getItem(key) || "[]") } catch (_) { return [] } },
      set(v) { try { v.length ? localStorage.setItem(key, JSON.stringify(v)) : localStorage.removeItem(key) } catch (_) { hint(T("This device has no space to keep more ink", "لا توجد مساحة لحفظ الكتابة")) } } };
    let strokes = store.get(), redo = [], tool = opts.tool || "pen", color = opts.color || COLORS[2][0], size = opts.size || 4, on = !!opts.on, hidden = false, penSeen = false;
    const cv = document.createElement("canvas"); cv.className = "inkc"; cv.setAttribute("aria-label", T("Writing layer on the slide", "طبقة الكتابة على الشريحة"));
    const ctx = cv.getContext("2d");
    const bar = document.createElement("div"); bar.className = "inkbar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", T("Pen tools", "أدوات القلم"));
    const pen = document.createElement("button"); pen.type = "button"; pen.className = "inkpen";
    const hn = document.createElement("div"); hn.className = "inkhint"; hn.setAttribute("aria-live", "polite");
    stage.append(cv, bar, pen, hn);
    let box = { x: 0, y: 0, w: 1, h: 1 };
    function hint(t) { hn.textContent = t; hn.classList.add("show"); clearTimeout(hint.t); hint.t = setTimeout(() => hn.classList.remove("show"), 1800); }
    function layout() {
      const sr = stage.getBoundingClientRect(), ir = img.getBoundingClientRect();
      let w = ir.width, h = ir.height, x = ir.left - sr.left, y = ir.top - sr.top;
      const nw = img.naturalWidth, nh = img.naturalHeight;
      if (nw && nh && w && h) { const s = Math.min(w / nw, h / nh), cw = nw * s, ch = nh * s; x += (w - cw) / 2; y += (h - ch) / 2; w = cw; h = ch; }
      box = { x, y, w: Math.max(1, w), h: Math.max(1, h) }; stage.classList.toggle("inksm", sr.width < 640);
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      Object.assign(cv.style, { left: x + "px", top: y + "px", width: box.w + "px", height: box.h + "px" });
      cv.width = Math.round(box.w * dpr); cv.height = Math.round(box.h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); paint();
    }
    function paint() { ctx.clearRect(0, 0, box.w, box.h); if (hidden) return; for (const s of strokes) drawStroke(ctx, s, box.w, box.h); if (cur) drawStroke(ctx, cur, box.w, box.h); }
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1e4) / 1e4, Math.round((e.clientY - r.top) / r.height * 1e4) / 1e4, e.pointerType === "pen" ? Math.round((e.pressure || .5) * 100) / 100 : .5]; };
    let cur = null, pid = null, erasing = false;
    function eraseAt(q) {
      const tol = 14 / box.w; let hit = false;
      strokes = strokes.filter(s => { const keep = !s.p.some(a => Math.hypot(a[0] - q[0], (a[1] - q[1]) * box.h / box.w) < tol + (s.w / 1000) * (s.t === "hl" ? 3 : 1)); if (!keep) { redo.push({ del: s }); hit = true } return keep; });
      if (hit) paint();
    }
    cv.addEventListener("pointerdown", e => {
      if (!on || hidden) return;
      if (e.pointerType === "pen") penSeen = true;
      if (penSeen && e.pointerType === "touch") return;                /* palm rejection once a pen is in use */
      if (e.button > 0 && e.pointerType === "mouse") return;
      e.preventDefault(); cv.setPointerCapture(e.pointerId); pid = e.pointerId;
      const eraser = tool === "er" || e.button === 5 || (e.buttons & 32);   /* the pen's eraser end */
      if (eraser) { erasing = true; redo = []; eraseAt(pt(e)); return; }
      cur = { t: tool, c: color, w: size, p: [pt(e)] }; redo = []; paint();
    });
    cv.addEventListener("pointermove", e => {
      if (e.pointerId !== pid) return; e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (erasing) { evs.forEach(x => eraseAt(pt(x))); return; }
      if (!cur) return; for (const x of evs) { const q = pt(x), l = cur.p[cur.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > .0012) cur.p.push(q); } paint();
    });
    const end = e => { if (e.pointerId !== pid) return; pid = null;
      if (erasing) { erasing = false; store.set(strokes); redo = redo.filter(r => r.del); return; }
      if (cur) { strokes.push(cur); cur = null; store.set(strokes); paint(); } };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    cv.addEventListener("contextmenu", e => { if (on) e.preventDefault(); });

    function undo() { if (!strokes.length) { hint(T("Nothing to undo", "لا يوجد ما يُتراجع عنه")); return; } redo.push({ add: strokes.pop() }); store.set(strokes); paint(); }
    function redoIt() { const r = redo.pop(); if (!r) return; if (r.add) strokes.push(r.add); else if (r.del) strokes.push(r.del); store.set(strokes); paint(); }
    function clear() { if (!strokes.length) return; if (!confirm(T("Clear all writing on this slide?", "مسح كل الكتابة على هذه الشريحة؟"))) return; strokes = []; redo = []; store.set(strokes); paint(); }
    function exportPng() {
      const W = img.naturalWidth || 1600, H = img.naturalHeight || 900, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
      try { x.drawImage(img, 0, 0, W, H); } catch (_) {}
      strokes.forEach(s => drawStroke(x, s, W, H));
      c.toBlob(b => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = (opts.name || "slide") + ".png"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); }, "image/png");
    }
    function drawBar() {
      bar.hidden = !on;
      pen.innerHTML = on ? IC.x + `<span class="lbl">${T("Done writing", "إنهاء الكتابة")}</span>` : IC.pen + `<span class="lbl">${T("Write", "اكتب")}</span>`; pen.setAttribute("aria-label", on ? T("Done writing", "إنهاء الكتابة") : T("Write on the slide", "اكتب على الشريحة"));
      pen.setAttribute("aria-pressed", String(on));
      stage.classList.toggle("inkon", on); cv.classList.toggle("er", tool === "er");
      if (!on) { bar.innerHTML = ""; return; }
      bar.innerHTML =
        `<button type="button" data-t="pen" aria-pressed="${tool === "pen"}" title="${T("Pen", "قلم")}" aria-label="${T("Pen", "قلم")}">${IC.pen}</button>` +
        `<button type="button" data-t="hl" aria-pressed="${tool === "hl"}" title="${T("Highlighter", "قلم تظليل")}" aria-label="${T("Highlighter", "قلم تظليل")}">${IC.hl}</button>` +
        `<button type="button" data-t="er" aria-pressed="${tool === "er"}" title="${T("Eraser", "ممحاة")}" aria-label="${T("Eraser", "ممحاة")}">${IC.er}</button><i></i>` +
        COLORS.map(([c, n]) => `<button type="button" data-c="${c}" aria-pressed="${color === c}" title="${n}" aria-label="${n}"><span class="sw" style="background:${c}"></span></button>`).join("") + `<i></i>` +
        SIZES.map(([w, n]) => `<button type="button" class="sz" data-s="${w}" aria-pressed="${size === w}" title="${n}" aria-label="${n}"><span class="dot" style="width:${w + 4}px;height:${w + 4}px"></span></button>`).join("") + `<i class="sz"></i>` +
        `<button type="button" data-a="undo" title="${T("Undo", "تراجع")}" aria-label="${T("Undo", "تراجع")}">${IC.undo}</button>` +
        `<button type="button" data-a="redo" title="${T("Redo", "إعادة")}" aria-label="${T("Redo", "إعادة")}">${IC.redo}</button>` +
        `<button type="button" data-a="hide" aria-pressed="${hidden}" title="${T("Hide my writing", "إخفاء الكتابة")}" aria-label="${T("Hide my writing", "إخفاء الكتابة")}">${IC.eye}</button>` +
        `<button type="button" data-a="clear" title="${T("Clear this slide", "مسح الشريحة")}" aria-label="${T("Clear this slide", "مسح الشريحة")}">${IC.clr}</button>` +
        `<button type="button" data-a="save" title="${T("Save slide with my writing", "حفظ الشريحة مع الكتابة")}" aria-label="${T("Save slide with my writing (picture)", "حفظ الشريحة مع الكتابة")}">${IC.save}</button>`;
      bar.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tool = b.dataset.t; if (tool !== "er" && hidden) hidden = false; drawBar(); paint(); });
      bar.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { color = b.dataset.c; if (tool === "er") tool = "pen"; drawBar(); });
      bar.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { size = +b.dataset.s; drawBar(); });
      bar.querySelector('[data-a="undo"]').onclick = undo; bar.querySelector('[data-a="redo"]').onclick = redoIt;
      bar.querySelector('[data-a="clear"]').onclick = clear; bar.querySelector('[data-a="save"]').onclick = exportPng;
      bar.querySelector('[data-a="hide"]').onclick = () => { hidden = !hidden; drawBar(); paint(); };
      opts.onChange && opts.onChange({ on, tool, color, size });
    }
    pen.onclick = () => { on = !on; drawBar(); if (on) hint(stage.classList.contains("inksm") && !document.fullscreenElement ? T("Tip: Full screen gives you a bigger page to write on", "نصيحة: ملء الشاشة يعطيك مساحة أكبر للكتابة") : T("Write with your pen or finger. The arrows still change slides.", "اكتب بالقلم أو بإصبعك، والأسهم تنقل بين الشرائح")); };
    const onKey = e => { if (!on) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redoIt() : undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redoIt(); } else if (e.key === "Escape" && !document.fullscreenElement) { on = false; drawBar(); } };
    document.addEventListener("keydown", onKey);
    const ro = new ResizeObserver(layout); ro.observe(stage); ro.observe(img);
    if (img.complete) layout(); else img.addEventListener("load", layout, { once: true });
    document.addEventListener("fullscreenchange", () => setTimeout(layout, 60));
    drawBar();
    return { destroy() { ro.disconnect(); document.removeEventListener("keydown", onKey); cv.remove(); bar.remove(); pen.remove(); hn.remove(); stage.classList.remove("inkon"); }, state: () => ({ on, tool, color, size }), count: () => strokes.length };
  }
  /* draw saved strokes onto any canvas (used to save slides with writing to Google Drive) */
  function render(c, strokes, W, H) { (strokes || []).forEach(st => drawStroke(c, st, W, H)); }
  window.SGInk = { attach, render };
})();
