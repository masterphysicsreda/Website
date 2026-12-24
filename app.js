/* Science Gate app layer: install as an app (PWA), offline support, and native features inside the iOS/Android app. */
(function () {
  "use strict";
  var W = window, D = document, CAP = W.Capacitor, NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
  var P = NATIVE ? (CAP.getPlatform() || "") : "", PL = (CAP && CAP.Plugins) || {};
  var STANDALONE = NATIVE || (W.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  D.documentElement.classList.toggle("isapp", STANDALONE);
  if (NATIVE) D.documentElement.classList.add("native", "native-" + P);

  function toast(t, bad) { if (typeof W.lxToast === "function") W.lxToast(t, bad); }

  /* ---------- service worker: faster repeat visits and an offline page ---------- */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(function (reg) {
        reg.addEventListener("updatefound", function () {
          var n = reg.installing; if (!n) return;
          n.addEventListener("statechange", function () { if (n.state === "installed" && navigator.serviceWorker.controller) n.postMessage("skip"); });
        });
      }).catch(function () {});
    });
  }

  /* ---------- online / offline banner ---------- */
  var bar;
  function net(on) {
    if (!bar) { bar = D.createElement("div"); bar.className = "netbar"; bar.setAttribute("role", "status"); D.body.appendChild(bar); }
    bar.textContent = on ? "✓ Back online · عاد الاتصال" : "⚠ No internet · لا يوجد اتصال";
    bar.classList.toggle("on", on); bar.classList.add("show");
    clearTimeout(net._t); if (on) net._t = setTimeout(function () { bar.classList.remove("show"); }, 2500);
  }
  addEventListener("offline", function () { net(false); });
  addEventListener("online", function () { net(true); });

  /* ---------- "Install the app" (Android/desktop Chrome, Edge) and iPhone instructions ---------- */
  var deferred = null;
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; });
  addEventListener("appinstalled", function () { deferred = null; toast("✓ Science Gate is installed"); });
  var IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function canInstall() { return !STANDALONE && (!!deferred || IOS); }
  function install() {
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(function () { deferred = null; }); return; }
    var d = D.createElement("dialog"); d.className = "admdlg appdlg";
    d.innerHTML = '<h3>📲 Install Science Gate</h3><ol><li>Tap the <b>Share</b> button <span aria-hidden="true">⬆︎</span> in Safari.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol><ol dir="rtl" lang="ar"><li>اضغط زر <b>المشاركة</b> في سفاري.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b>.</li><li>اضغط <b>إضافة</b>.</li></ol><div style="text-align:end"><button class="sbtn pri" type="button">OK · حسنًا</button></div>';
    D.body.appendChild(d); d.querySelector("button").onclick = function () { d.close(); d.remove(); }; d.showModal();
  }
  /* add the menu item to the profile menu whenever it is drawn */
  new MutationObserver(function () {
    var m = D.getElementById("pfmenu"); if (!m || m.hidden || m.querySelector("#pfinst") || !canInstall()) return;
    var lo = m.querySelector("#pfml"), b = D.createElement("button"); b.type = "button"; b.id = "pfinst";
    b.innerHTML = "<span>📲</span> Install the app · تثبيت التطبيق"; b.onclick = function () { m.hidden = true; install(); };
    m.insertBefore(b, lo || null);
  }).observe(D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  W.SGAPP = { native: NATIVE, platform: P, standalone: STANDALONE, install: install, canInstall: canInstall, saveFile: saveFile };

  /* ---------- saving files: inside the app a download becomes the phone's share sheet ---------- */
  async function saveFile(name, text, mime) {
    if (NATIVE && PL.Filesystem && PL.Share) {
      var b64 = btoa(unescape(encodeURIComponent("\ufeff" + text)));
      var r = await PL.Filesystem.writeFile({ path: name, data: b64, directory: "CACHE" });
      await PL.Share.share({ title: name, url: r.uri, dialogTitle: name });
      return true;
    }
    if (navigator.canShare && IOS && STANDALONE) {
      var f = new File(["\ufeff" + text], name, { type: mime || "text/plain" });
      if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: name }); return true; }
    }
    return false;
  }

  if (!NATIVE) return;

  /* ================= inside the iOS / Android app ================= */
  var SB = PL.StatusBar, SS = PL.SplashScreen, APP = PL.App, HAP = PL.Haptics;
  function theme() {
    var dark = D.documentElement.getAttribute("data-theme") !== "light";
    try { SB && SB.setStyle({ style: dark ? "DARK" : "LIGHT" }); } catch (_) {}
    try { P === "android" && SB && SB.setBackgroundColor({ color: dark ? "#06231a" : "#f4fbf7" }); } catch (_) {}
  }
  theme(); new MutationObserver(theme).observe(D.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("load", function () { setTimeout(function () { try { SS && SS.hide({ fadeOutDuration: 250 }); } catch (_) {} }, 150); });

  /* light vibration on main buttons */
  D.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest(".sbtn.pri,.pbtn,button.opt,.opt,[data-g]"); if (!t || !HAP) return;
    try { HAP.impact({ style: "LIGHT" }); } catch (_) {}
  }, true);

  /* Android back button: close the top window, else go back to the home page, else leave the app */
  function shown(el) { if (!el) return false; var s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && el.getClientRects().length > 0; }
  function overlays() {
    var out = [], all = D.querySelectorAll("dialog[open],body > div,body > section,[role=dialog]");
    for (var i = 0; i < all.length; i++) {
      var e = all[i], s = getComputedStyle(e);
      if (e.tagName === "DIALOG" || (s.position === "fixed" && shown(e) && e.offsetWidth > innerWidth * 0.5 && e.offsetHeight > innerHeight * 0.5)) out.push(e);
    }
    return out;
  }
  function closeTop() {
    var o = overlays(); if (!o.length) return false;
    var top = o[o.length - 1];
    if (top.tagName === "DIALOG") { top.close(); return true; }
    var btn = top.querySelector('[aria-label*="lose" i],[title*="lose" i],.close,.x,#prepclose,button[id$="close"],button[id$="x"]');
    if (!btn) { var bs = top.querySelectorAll("button"); for (var j = 0; j < bs.length; j++) if (/^\s*(✕|×|✖|x\b|close|× close|✕ close)/i.test(bs[j].textContent)) { btn = bs[j]; break; } }
    if (btn) { btn.click(); return true; }
    return false;
  }
  APP && APP.addListener("backButton", function () {
    var before = overlays().length;
    D.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    setTimeout(function () {
      if (overlays().length < before) return;
      if (closeTop()) return;
      var atHome = shown(D.getElementById("home")) || shown(D.getElementById("teach")), signed = shown(D.getElementById("pfbtn"));
      if (!atHome && signed && typeof W.goHome === "function") { W.goHome(); scrollTo(0, 0); return; }
      APP.minimizeApp ? APP.minimizeApp() : APP.exitApp();
    }, 60);
  });

  /* coming back to the app after a long time: check the session again */
  var away = 0;
  APP && APP.addListener("appStateChange", function (s) {
    if (!s.isActive) { away = Date.now(); return; }
    if (away && Date.now() - away > 6 * 3600e3) location.reload();
  });
  /* links such as https://science-alanjal.pages.dev/... opened from other apps */
  APP && APP.addListener("appUrlOpen", function (e) {
    try { var u = new URL(e.url); if (u.host === location.host && (u.pathname + u.search) !== (location.pathname + location.search)) location.href = u.pathname + u.search + u.hash; } catch (_) {}
  });
})();
