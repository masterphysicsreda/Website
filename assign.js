/* Science Gate · Admin → Assign classes: one grid of classes × courses with the teachers of each, the teachers' load,
   checks for gaps, and moving students between classes. Students' courses follow their class (SITE.scrs). */
(function () {
  "use strict";
  var A = { assign: null, on: null, dirty: false, from: "", sel: {} };
  var short = function (n) { n = String(n || "").replace(/^(Mr|Mrs|Ms|Dr|Miss)\.?\s+/i, ""); var p = n.split(/\s+/); return p.length > 1 ? p[0] + " " + p[p.length - 1][0] + "." : n; };
  function cols() { return admCourseKeys().filter(function (k) { return COURSES[k] && !COURSES[k].parent; }); }
  function staff() { return (ADM.users || []).filter(function (u) { return u.role !== "student"; }).sort(function (a, b) { return a.n.localeCompare(b.n); }); }
  function studs(g) { return (ADM.users || []).filter(function (u) { return u.role === "student" && u.g === g; }); }
  function cname(k) { return (COURSES[k] && COURSES[k].t) || k; }

  /* first time: build the grid from what each teacher already has */
  function seed(saved) {
    var G = admGrades(), C = cols(), m = SITE.scrs || {}, a = {}, on = {};
    G.forEach(function (g) {
      a[g] = {}; on[g] = (Array.isArray(m[g]) ? m[g] : admStuCrsDef(g)).filter(function (k) { return C.indexOf(k) >= 0; });
      if (saved && saved[g]) { C.forEach(function (k) { var l = saved[g][k]; if (Array.isArray(l) && l.length) a[g][k] = l.slice(); }); return; }
      staff().forEach(function (u) {
        if (u.role !== "teacher" || (u.cls || []).indexOf(g) < 0) return;
        (u.crs || []).forEach(function (k) { if (C.indexOf(k) >= 0) (a[g][k] = a[g][k] || []).push(u.id); });
      });
    });
    A.assign = a; A.on = on; A.dirty = false;
  }

  function problems() {
    var out = [], G = admGrades(), C = cols();
    G.forEach(function (g) { C.forEach(function (k) { if (A.on[g].indexOf(k) >= 0 && !(A.assign[g][k] || []).length) out.push("⚠ <b>" + esc(g) + "</b> · " + esc(cname(k)) + " has no teacher"); }); });
    var none = (ADM.users || []).filter(function (u) { return u.role === "student" && (!u.g || G.indexOf(u.g) < 0); }).length;
    if (none) out.push("⚠ " + none + " student" + (none === 1 ? " has" : "s have") + " no class from the list");
    staff().filter(function (u) { return u.role === "teacher"; }).forEach(function (u) {
      var any = G.some(function (g) { return C.some(function (k) { return (A.assign[g][k] || []).indexOf(u.id) >= 0; }); });
      if (!any) out.push("ℹ " + esc(u.n) + " is not assigned to any class yet");
    });
    return out;
  }

  function load() {
    var L = {}, G = admGrades(), C = cols();
    G.forEach(function (g) { C.forEach(function (k) { (A.assign[g][k] || []).forEach(function (id) { ((L[id] = L[id] || {})[k] = L[id][k] || []).push(g); }); }); });
    return L;
  }

  function render() {
    var B = $("admbody"), G = admGrades(), C = cols(), S = staff(), byId = {}, L = load(), P = problems();
    S.forEach(function (u) { byId[u.id] = u; });
    if (!G.length) { B.innerHTML = '<div class="panel"><h3>Assign classes</h3><p class="psub">Add your classes first in the <b>🎓 Grades</b> tab (for example Grade 10A, Grade 11B).</p></div>'; return; }
    var nst = (ADM.users || []).filter(function (u) { return u.role === "student"; }).length;
    B.innerHTML =
      '<div class="panel asgp"><h3>Assign teachers to classes <span class="ar">تعيين المعلمين للشعب</span></h3>' +
      '<p class="psub">Each row is a class. Tick the courses the class studies (students of that class see them in My Courses), then choose the teacher or teachers of each course. Teachers then see these classes and can edit these courses.</p>' +
      '<div class="asgsum"><span><b>' + G.length + '</b> classes</span><span><b>' + S.filter(function (u) { return u.role === "teacher"; }).length + '</b> teachers</span><span><b>' + nst + '</b> students</span></div>' +
      '<div class="lxtblwrap asgwrap"><table class="lxtbl admtbl asgtbl"><thead><tr><th>Class <small class="ar">الشعبة</small></th>' +
      C.map(function (k) { return '<th>' + esc(cname(k)) + '</th>'; }).join("") + '</tr></thead><tbody>' +
      G.map(function (g, gi) {
        return '<tr><th scope="row"><b dir="auto">' + esc(g) + '</b><small>' + studs(g).length + ' students</small></th>' + C.map(function (k) {
          var on = A.on[g].indexOf(k) >= 0, t = (A.assign[g][k] || []).filter(function (id) { return byId[id]; });
          return '<td class="asgc' + (on ? " on" : "") + (on && !t.length ? " gap" : "") + '"><label class="asgck"><input type="checkbox" data-on="' + gi + '|' + esc(k) + '"' + (on ? " checked" : "") + ' aria-label="' + esc(g) + ' studies ' + esc(cname(k)) + '"></label>' +
            '<button type="button" class="asgt" data-t="' + gi + '|' + esc(k) + '"' + (on ? "" : " disabled") + '>' + (t.length ? t.map(function (id) { return '<span>' + esc(short(byId[id].n)) + '</span>'; }).join("") : (on ? '＋ teacher' : '–')) + '</button></td>';
        }).join("") + '</tr>';
      }).join("") + '</tbody></table></div>' +
      '<div class="asgbar"><button class="sbtn on" id="asgsave"' + (A.dirty ? "" : " disabled") + '>💾 Save assignments</button><button class="sbtn" id="asgundo"' + (A.dirty ? "" : " disabled") + '>Undo changes</button><span class="admmsg" id="asgmsg">' + (A.dirty ? "Unsaved changes" : "") + '</span></div></div>' +
      '<div class="asgcols"><div class="panel"><h3>Checks <span class="ar">ملاحظات</span></h3>' + (P.length ? '<ul class="asgp2">' + P.map(function (p) { return '<li>' + p + '</li>'; }).join("") + '</ul>' : '<p class="psub">✓ Every course a class studies has a teacher.</p>') + '</div>' +
      '<div class="panel"><h3>Teachers\' classes <span class="ar">أنصبة المعلمين</span></h3><ul class="asgload">' + S.map(function (u) {
        var l = L[u.id]; return '<li><b>' + esc(u.n) + '</b>' + (u.role === "admin" ? ' <small class="psub">admin</small>' : "") + '<div>' + (l ? Object.keys(l).map(function (k) { return '<span class="asgk">' + esc(cname(k)) + ': ' + l[k].map(esc).join(", ") + '</span>'; }).join("") : '<span class="psub">No classes</span>') + '</div></li>';
      }).join("") + '</ul></div></div>' +
      moveHtml(G);
    wire(G, C, S);
  }

  function moveHtml(G) {
    var from = A.from && G.indexOf(A.from) >= 0 || A.from === "_none" ? A.from : G[0], list = from === "_none" ? (ADM.users || []).filter(function (u) { return u.role === "student" && (!u.g || G.indexOf(u.g) < 0); }) : studs(from);
    A.from = from;
    return '<div class="panel" id="asgmove"><h3>Move students <span class="ar">نقل الطلاب بين الشعب</span></h3><p class="psub">Their courses change to the new class\'s courses. Their work, marks and notes stay saved.</p>' +
      '<div class="asgmv"><label>From<select id="asgfrom">' + G.map(function (g) { return '<option' + (g === from ? " selected" : "") + '>' + esc(g) + '</option>'; }).join("") + '<option value="_none"' + (from === "_none" ? " selected" : "") + '>— Students with no class —</option></select></label>' +
      '<label>To<select id="asgto">' + G.filter(function (g) { return g !== from; }).map(function (g) { return '<option>' + esc(g) + '</option>'; }).join("") + '</select></label>' +
      '<button class="sbtn on" id="asggo">Move selected</button><span class="admmsg" id="asgmvm"></span></div>' +
      (list.length ? '<label class="asgall"><input type="checkbox" id="asgall"> Select all (' + list.length + ')</label><div class="asgst">' + list.map(function (u) { return '<label><input type="checkbox" data-st="' + esc(u.id) + '"' + (A.sel[u.id] ? " checked" : "") + '> <span dir="auto">' + esc(u.n) + '</span></label>'; }).join("") + '</div>' : '<p class="psub">No students in this class.</p>') + '</div>';
  }

  function mark() { A.dirty = true; render(); }

  function wire(G, C, S) {
    var B = $("admbody");
    B.querySelectorAll("[data-on]").forEach(function (x) {
      x.onchange = function () { var p = x.dataset.on.split("|"), g = G[+p[0]], k = p[1], l = A.on[g], i = l.indexOf(k); if (x.checked && i < 0) l.push(k); if (!x.checked && i >= 0) l.splice(i, 1); mark(); };
    });
    B.querySelectorAll("[data-t]").forEach(function (b) {
      b.onclick = function () {
        var p = b.dataset.t.split("|"), g = G[+p[0]], k = p[1], cur = A.assign[g][k] || [];
        var d = admDlg('<h3>' + esc(cname(k)) + ' · ' + esc(g) + '</h3><p class="psub">Choose the teacher or teachers. · اختر المعلم</p><div class="asgpick">' +
          S.map(function (u) { return '<label><input type="checkbox" value="' + esc(u.id) + '"' + (cur.indexOf(u.id) >= 0 ? " checked" : "") + '> <span>' + esc(u.n) + '</span>' + (u.role === "admin" ? ' <small class="psub">admin</small>' : "") + '</label>'; }).join("") +
          '</div><label class="asgsame"><input type="checkbox" id="asgsame"> Use the same teacher(s) for <b>' + esc(cname(k)) + '</b> in all classes that study it</label><div class="admbtns"><button class="sbtn on" id="asgok">Done</button></div>');
        $("asgok").onclick = function () {
          var ids = Array.prototype.map.call(d.querySelectorAll(".asgpick input:checked"), function (x) { return x.value; });
          var all = $("asgsame").checked ? G.filter(function (x) { return A.on[x].indexOf(k) >= 0; }) : [g];
          all.forEach(function (x) { A.assign[x][k] = ids.slice(); });
          d.close(); mark();
        };
      };
    });
    $("asgundo").onclick = function () { A.assign = null; show(); };
    $("asgsave").onclick = async function () {
      var m = $("asgmsg"); m.textContent = "Saving…"; this.disabled = true;
      var scrs = {}, asg = {};
      G.forEach(function (g) { scrs[g] = A.on[g].slice(); asg[g] = {}; C.forEach(function (k) { if (A.on[g].indexOf(k) >= 0 && (A.assign[g][k] || []).length) asg[g][k] = A.assign[g][k]; }); });
      try {
        var r = await admApi("admin_assign", { p_assign: asg, p_scrs: scrs, p_rows: G, p_cols: C });
        if (r && r.error) throw new Error(r.error);
        if (r && r.site) { SITE = Object.assign({}, SITE, { scrs: r.site.scrs }); if (CAL.user) CAL.user.site = SITE; }
        ADM.users = null; A.assign = null; lxToast("✓ Assignments saved" + (r && r.changed ? " · " + r.changed + " teacher accounts updated" : ""));
        show();
      } catch (e) { m.textContent = "Could not save: " + e.message; this.disabled = false; }
    };
    var f = $("asgfrom"); if (f) f.onchange = function () { A.from = f.value; A.sel = {}; render(); };
    var all = $("asgall"); if (all) all.onchange = function () { B.querySelectorAll("[data-st]").forEach(function (x) { x.checked = all.checked; A.sel[x.dataset.st] = all.checked; }); };
    B.querySelectorAll("[data-st]").forEach(function (x) { x.onchange = function () { A.sel[x.dataset.st] = x.checked; }; });
    $("asggo").onclick = async function () {
      var ids = Object.keys(A.sel).filter(function (k) { return A.sel[k]; }), to = $("asgto").value, m = $("asgmvm");
      if (!ids.length) { m.textContent = "Tick the students to move first."; return; }
      if (!to) { m.textContent = "Choose the class to move them to."; return; }
      if (!confirm("Move " + ids.length + " student" + (ids.length === 1 ? "" : "s") + " to " + to + "?")) return;
      m.textContent = "Moving…";
      try {
        var r = await admApi("admin_move", { p_ids: ids, p_grade: to });
        if (r && r.error) throw new Error(r.error === "not_allowed" ? "You can only move students between classes you teach." : r.error);
        lxToast("✓ " + (r.moved || 0) + " moved to " + to); A.sel = {}; ADM.users = null; if (typeof admRefreshRoster === "function") admRefreshRoster(); show();
      } catch (e) { m.textContent = "Could not move: " + e.message; }
    };
  }

  async function show() {
    var B = $("admbody");
    if (!ADM.users || !A.assign) {
      B.innerHTML = '<p class="psub">Loading…</p>';
      try {
        var r = await Promise.all([ADM.users ? Promise.resolve(ADM.users) : admApi("admin_users"), admApi("admin_assign_get")]);
        ADM.users = r[0]; seed(r[1] && Object.keys(r[1]).length ? r[1] : null);
      } catch (e) { B.innerHTML = '<p class="psub">Could not load: ' + esc(e.message) + '</p>'; return; }
    }
    render();
  }
  window.admAssignTab = show;
  window.admAssignReset = function () { A.assign = null; };
})();
