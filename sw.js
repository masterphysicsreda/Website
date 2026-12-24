/* Science Gate service worker: fast repeat visits and an offline page. Never caches API or login traffic. */
const V = 'sg-v1', CORE = 'sg-core-' + V, RUN = 'sg-run-' + V, MAX = 500;
const PRE = ['/offline.html', '/manifest.webmanifest', '/img/app/icon-192.png', '/img/app/icon-512.png', '/img/sg-logo-sm.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CORE).then(c => c.addAll(PRE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('sg-') && !n.endsWith(V)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
const CDN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)\//;
async function trim() { const c = await caches.open(RUN), k = await c.keys(); for (let i = 0; i < k.length - MAX; i++) await c.delete(k[i]); }
async function swr(req) {
  const c = await caches.open(RUN), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && r.ok && (r.type === 'basic' || r.type === 'cors')) { c.put(req, r.clone()); trim(); } return r; }).catch(() => hit);
  return hit || net;
}
async function page(req) {
  const c = await caches.open(CORE);
  try {
    const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 8000))]);
    if (r.ok && new URL(req.url).pathname === '/') c.put('/', r.clone());
    return r;
  } catch (_) {
    return (await caches.match(req, { ignoreSearch: true })) || (new URL(req.url).pathname === '/' && await c.match('/')) || c.match('/offline.html');
  }
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (/^\/(mawhiba\/api|rest|auth|functions)\//.test(u.pathname) || u.pathname === '/sw.js') return;
    if (req.mode === 'navigate') { e.respondWith(page(req)); return; }
    if (/\.(js|css|png|jpe?g|webp|gif|svg|woff2?|json|webmanifest|mp3|ico)$/i.test(u.pathname)) e.respondWith(swr(req));
    return;
  }
  if (CDN.test(req.url)) e.respondWith(swr(req));
});
