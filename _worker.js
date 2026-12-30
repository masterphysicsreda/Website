// Mawhiba Courses server: pages + accounts + answers. Needs one D1 binding named DB.
const SETUP_HASH = '6bcf41c9d8ec8f0c4c6b3a356ad08f17147e253f7df53e510af35821e0536a87'; // one-time code for creating the teacher account
const DAY = 864e5, ENC = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', ENC.encode(s)));
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pw(p, salt) {
  const k = await crypto.subtle.importKey('raw', ENC.encode(p), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: ENC.encode(salt), iterations: 50000 }, k, 256));
}
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
class Bad extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
const str = (v, max, min = 0) => { if (typeof v !== 'string') throw new Bad('bad_input'); v = v.trim(); if (v.length < min || v.length > max) throw new Bad('bad_input'); return v; };
const key = v => { if (typeof v !== 'string' || !/^[a-z0-9:_-]{1,80}$/i.test(v)) throw new Bad('bad_input'); return v; };
const cid = v => { if (typeof v !== 'string' || !/^[a-z0-9]{2,20}$/.test(v)) throw new Bad('bad_input'); return v; }; // course or grade id
const newCode = () => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; return [...crypto.getRandomValues(new Uint8Array(7))].map(n => a[n % a.length]).join(''); };
const out = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const cookie = (t, age) => `mc=${t}; Path=/mawhiba; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
let ready;
const schema = db => ready ??= db.batch([
  `CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,role TEXT NOT NULL,username TEXT NOT NULL UNIQUE,name TEXT NOT NULL,section TEXT NOT NULL DEFAULT '',grp TEXT NOT NULL DEFAULT '',salt TEXT NOT NULL,hash TEXT NOT NULL,created INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS u_section ON users(section)`,
  `CREATE TABLE IF NOT EXISTS sections(id TEXT PRIMARY KEY,name TEXT NOT NULL,cid TEXT NOT NULL,code TEXT NOT NULL UNIQUE,pin INTEGER NOT NULL DEFAULT 1,created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS groups(id TEXT PRIMARY KEY,section TEXT NOT NULL,name TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS answers(user_id TEXT NOT NULL,k TEXT NOT NULL,v TEXT NOT NULL,at INTEGER NOT NULL,mark TEXT NOT NULL DEFAULT '',note TEXT NOT NULL DEFAULT '',PRIMARY KEY(user_id,k))`,
  `CREATE TABLE IF NOT EXISTS done(user_id TEXT NOT NULL,k TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(user_id,k))`,
  `CREATE TABLE IF NOT EXISTS content(id INTEGER PRIMARY KEY,rev INTEGER NOT NULL,json TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY,n INTEGER NOT NULL,until INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS wall(id TEXT PRIMARY KEY,section TEXT NOT NULL,parent TEXT NOT NULL,user_id TEXT NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL,body TEXT NOT NULL,color TEXT NOT NULL,at INTEGER NOT NULL,fb TEXT NOT NULL DEFAULT '',fbat INTEGER NOT NULL DEFAULT 0,likes TEXT NOT NULL DEFAULT '[]')`,
  `CREATE INDEX IF NOT EXISTS w_section ON wall(section,at)`,
  `CREATE TABLE IF NOT EXISTS scope(k TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL,by_name TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS sfile(id TEXT PRIMARY KEY,k TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL,parts INTEGER NOT NULL,kind TEXT NOT NULL DEFAULT 'map',at INTEGER NOT NULL,by_name TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS schunk(id TEXT NOT NULL,n INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(id,n))`
].map(q => db.prepare(q))).catch(e => { ready = null; throw e; });
// Count attempts per key inside a time window
async function limit(db, k, max, ms) {
  const now = Date.now(), r = await db.prepare(`INSERT INTO tries VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END,until=CASE WHEN until<?3 THEN ?2 ELSE until END RETURNING n`).bind(k, now + ms, now).first();
  if (r.n > max) throw new Bad('too_many', 429);
}
async function session(db, uid) {
  const t = rnd(32), now = Date.now();
  await db.batch([db.prepare('DELETE FROM sessions WHERE expires<?').bind(now), db.prepare('INSERT INTO sessions VALUES(?,?,?)').bind(await sha(t), uid, now + 30 * DAY)]);
  return cookie(t, 30 * 86400);
}
async function who(db, req) {
  const t = /(?:^|;\s*)mc=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1];
  return t ? db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?`).bind(await sha(t), Date.now()).first() : null;
}
const pub = u => ({ id: u.id, role: u.role, name: u.name, section: u.section, group: u.grp, pin: !!u.hash });
const uname = v => { v = str(v, 30, 3).toLowerCase(); if (!/^[a-z0-9._-]+$/.test(v)) throw new Bad('bad_username'); return v; };
async function addTeacher(db, b) {
  const username = uname(b.username), p = b.password;
  if (typeof p !== 'string' || p.length < 10 || p.length > 100) throw new Bad('weak_password');
  const salt = rnd(16), id = rnd(12);
  try { await db.prepare(`INSERT INTO users VALUES(?,'teacher',?,?,'','',?,?,?)`).bind(id, username, str(b.name, 60, 2), salt, await pw(p, salt), Date.now()).run(); }
  catch (e) { if (/UNIQUE/i.test(e.message)) throw new Bad('username_taken', 409); throw e; }
  return id;
}
async function state(db, u) {
  const c = await db.prepare('SELECT rev,json FROM content WHERE id=1').first(), content = c ? { ...JSON.parse(c.json), rev: c.rev } : null;
  if (!u) return { user: null, content: content && { ...content, news: [] }, setup: !(await db.prepare(`SELECT 1 x FROM users WHERE role='teacher'`).first()) };
  const [a, d] = await db.batch([db.prepare('SELECT k,v,at,mark,note FROM answers WHERE user_id=?').bind(u.id), db.prepare('SELECT k FROM done WHERE user_id=?').bind(u.id)]);
  const sec = u.section ? await db.prepare('SELECT s.name,s.cid,g.name gname FROM sections s LEFT JOIN groups g ON g.id=? WHERE s.id=?').bind(u.grp, u.section).first() : null;
  return { user: { ...pub(u), cid: sec?.cid || '', sname: sec?.name || '', gname: sec?.gname || '' }, content, answers: a.results, done: d.results.map(x => x.k) };
}
async function api(req, env, path) {
  const db = env.DB; if (!db) throw new Bad('no_database', 503);
  await schema(db);
  const u = await who(db, req);
  if (req.method === 'GET') {
    if (path === 'me') return out(await state(db, u));
    if (path === 'wall') {
      if (!u) throw new Bad('signed_out', 401);
      const r = (u.role === 'teacher' ? await db.prepare('SELECT * FROM wall ORDER BY at DESC LIMIT 1500').all() : await db.prepare(`SELECT * FROM wall WHERE section IN (?,'') ORDER BY at DESC LIMIT 500`).bind(u.section).all()).results;
      return out({ posts: r.map(p => { const L = JSON.parse(p.likes || '[]'); return { id: p.id, section: p.section, parent: p.parent, name: p.name, role: p.role, body: p.body, color: p.color, at: p.at, fb: p.fb, fbat: p.fbat, likes: L.length, liked: L.includes(u.id), mine: p.user_id === u.id }; }) });
    }
    if (path === 't/all') {
      if (u?.role !== 'teacher') throw new Bad('not_allowed', 403);
      const [s, a, d, se, g] = await db.batch([db.prepare(`SELECT * FROM users WHERE role='student' ORDER BY created,name`), db.prepare('SELECT user_id u,k,v,at,mark,note FROM answers'), db.prepare('SELECT user_id u,k FROM done'), db.prepare('SELECT * FROM sections ORDER BY created,name'), db.prepare('SELECT * FROM groups ORDER BY name')]);
      return out({ students: s.results.map(pub), answers: a.results, done: d.results, sections: se.results, groups: g.results });
    }
    throw new Bad('not_found', 404);
  }
  if (req.method !== 'POST') throw new Bad('not_found', 404);
  const origin = req.headers.get('origin');
  if (!(req.headers.get('content-type') || '').startsWith('application/json') || (origin && origin !== new URL(req.url).origin)) throw new Bad('not_allowed', 403);
  const raw = await req.text(); if (raw.length > (path === 't/ai' ? 14000000 : 600000)) throw new Bad('too_large', 413);
  let b; try { b = JSON.parse(raw); } catch { throw new Bad('bad_input'); } if (!b || typeof b !== 'object') throw new Bad('bad_input');
  const ip = req.headers.get('cf-connecting-ip') || 'local', now = Date.now();

  if (path === 'login') {
    const n = uname(b.username); await limit(db, 'l:' + n, 10, 15 * 60e3); await limit(db, 'lip:' + ip, 300, 15 * 60e3);
    const x = await db.prepare(`SELECT * FROM users WHERE username=? AND role='teacher'`).bind(n).first(), h = await pw(String(b.password || '').slice(0, 100), x?.salt || 'none');
    if (!x || !same(h, x.hash)) throw new Bad('wrong_login', 401);
    await db.prepare('DELETE FROM tries WHERE k=?').bind('l:' + n).run();
    return out(await state(db, x), 200, { 'set-cookie': await session(db, x.id) });
  }
  // Students: class code -> choose name -> PIN
  // Students: list of classes to choose from (no codes are sent)
  if (path === 'classes') {
    const r = (await db.prepare('SELECT id,name,cid FROM sections ORDER BY cid,name').all()).results;
    return out({ classes: r });
  }
  if (path === 'section' || path === 'enter') {
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), sid = typeof b.sid === 'string' && /^[0-9a-f]{8,40}$/.test(b.sid) ? b.sid : '';
    const sec = sid ? await db.prepare('SELECT * FROM sections WHERE id=?').bind(sid).first() : await db.prepare('SELECT * FROM sections WHERE code=?').bind(code).first();
    if (!sec) { await limit(db, 'c:' + ip, 60, 15 * 60e3); throw new Bad('wrong_class', 404); }
    if (path === 'section') {
      const r = (await db.prepare(`SELECT id,name,hash FROM users WHERE section=? AND role='student' ORDER BY name`).bind(sec.id).all()).results;
      return out({ name: sec.name, pin: !!sec.pin, students: r.map(x => ({ id: x.id, name: x.name, pin: !!x.hash })) });
    }
    const x = await db.prepare(`SELECT * FROM users WHERE id=? AND section=? AND role='student'`).bind(str(b.id, 40, 1), sec.id).first(); if (!x) throw new Bad('wrong_class', 404);
    if (sec.pin) {
      await limit(db, 'p:' + x.id, 10, 15 * 60e3);
      if (!/^[0-9]{4}$/.test(b.pin || '')) throw new Bad('bad_pin');
      if (!x.hash) { const salt = rnd(16), r = await db.prepare(`UPDATE users SET salt=?,hash=? WHERE id=? AND hash=''`).bind(salt, await pw(b.pin, salt), x.id).run(); if (!r.meta.changes) throw new Bad('wrong_pin', 401); }
      else if (!same(await pw(b.pin, x.salt), x.hash)) throw new Bad('wrong_pin', 401);
      await db.prepare('DELETE FROM tries WHERE k=?').bind('p:' + x.id).run();
    }
    return out(await state(db, x), 200, { 'set-cookie': await session(db, x.id) });
  }
  // Science Gate teachers: sign in with their Science Gate session (no second password)
  // School timetable: every Science Gate user reads it, the admin edits it
  if (path === 'tt') {
    await limit(db, 'tt:' + ip, 900, 15 * 60e3);
    const t = String(b.token || ''); if (!/^[0-9a-f-]{36}$/i.test(t)) throw new Bad('signed_out', 401);
    const ck = 'sgr:' + t; let c = await db.prepare('SELECT n,until FROM tries WHERE k=?').bind(ck).first();
    if (!c || c.until < now) {
      const r = await fetch('https://piziqkrlaopypolsmine.supabase.co/rest/v1/rpc/portal_me', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'sb_publishable_DJU5fmWheTX_xts6tn3c9g_uAXDljEs' }, body: JSON.stringify({ p_token: t }) });
      const j = r.ok ? await r.json() : null; if (!j?.id) throw new Bad('signed_out', 401);
      const n = j.user?.role === 'admin' ? 2 : j.user?.t ? 1 : 0;
      await db.prepare('INSERT OR REPLACE INTO tries(k,n,until) VALUES(?,?,?)').bind(ck, n, now + 10 * 60e3).run(); c = { n };
    }
    const row = await db.prepare("SELECT data,at,by_name FROM scope WHERE k='tt:school'").first();
    if (b.op === 'ver') return out({ at: row?.at || 0 });
    if (b.op === 'get') return out({ data: row ? JSON.parse(row.data) : null, at: row?.at || 0, by: row?.by_name || '', role: c.n });
    if (b.op === 'save') {
      if (c.n !== 2) throw new Bad('not_allowed', 403);
      if ((row?.at || 0) !== (+b.at || 0)) return out({ conflict: true, data: row ? JSON.parse(row.data) : null, at: row?.at || 0, by: row?.by_name || '' }, 409);
      const d = JSON.stringify(b.data ?? null); if (d.length > 590000) throw new Bad('too_large', 413);
      await db.prepare("INSERT INTO scope(k,data,at,by_name) VALUES('tt:school',?,?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data,at=excluded.at,by_name=excluded.by_name").bind(d, now, str(String(b.by || 'Admin'), 60, 1)).run();
      return out({ ok: true, at: now });
    }
    throw new Bad('bad_input');
  }
  // SAAT materials for any signed-in Science Gate user (students read, teachers upload through t/scope)
  if (path === 'sgfile') {
    await limit(db, 'sf:' + ip, 600, 15 * 60e3);
    const t = String(b.token || ''); if (!/^[0-9a-f-]{36}$/i.test(t)) throw new Bad('signed_out', 401);
    const ck = 'sgok:' + t; let ok = await db.prepare('SELECT until FROM tries WHERE k=?').bind(ck).first();
    if (!ok || ok.until < now) {
      const r = await fetch('https://piziqkrlaopypolsmine.supabase.co/rest/v1/rpc/portal_me', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'sb_publishable_DJU5fmWheTX_xts6tn3c9g_uAXDljEs' }, body: JSON.stringify({ p_token: t }) });
      const j = r.ok ? await r.json() : null; if (!j?.id) throw new Bad('signed_out', 401);
      await db.prepare('INSERT OR REPLACE INTO tries(k,n,until) VALUES(?,0,?)').bind(ck, now + 30 * 60e3).run();
    }
    const SK = () => { const k = str(b.k, 60, 4); if (!/^saat-[a-z-]+$/.test(k)) throw new Bad('bad_input'); return k; };
    if (b.op === 'list') { const k = SK();
      const F = (await db.prepare("SELECT id,k,name,mime,size,parts,at FROM sfile WHERE kind='saat' AND (k=? OR k LIKE ?) ORDER BY at").bind(k, k + '|%').all()).results;
      const L = await db.prepare('SELECT data FROM scope WHERE k=?').bind('saatv:' + k).first();
      const SS = await db.prepare('SELECT data FROM scope WHERE k=?').bind('saatsec:' + k.replace(/^saat-(en|ar)-/, '')).first();
      return out({ files: F.map(f => { const p = f.k.split('|'); return { ...f, sec: p[1] || 'other', part: p[2] || '' }; }), links: L ? JSON.parse(L.data) : {}, secs: SS ? JSON.parse(SS.data) : null }); }
    if (b.op === 'preplist' || b.op === 'prepget') { const k = str(b.k, 40, 2); if (!/^[a-z0-9-]+$/.test(k)) throw new Bad('bad_input');
      if (b.op === 'preplist') { const r = await db.prepare('SELECT data FROM scope WHERE k=?').bind('prep:' + k).first(); const L = r ? JSON.parse(r.data) : []; return out({ list: Array.isArray(L) ? L.filter(x => x && !x.hide) : [] }); }
      const id = str(b.id, 24, 4); if (!/^[a-z0-9]+$/.test(id)) throw new Bad('bad_input');
      const r = await db.prepare('SELECT data FROM scope WHERE k=?').bind('prepd:' + k + ':' + id).first(); return out({ data: r ? JSON.parse(r.data) : null }); }
    if (b.op === 'ai') { const r = await fetch('https://piziqkrlaopypolsmine.supabase.co/rest/v1/rpc/portal_me', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'sb_publishable_DJU5fmWheTX_xts6tn3c9g_uAXDljEs' }, body: JSON.stringify({ p_token: t }) });
      const j = r.ok ? await r.json() : null; if (!j?.id) throw new Bad('signed_out', 401);
      await limit(db, 'aist:' + String(j.id).slice(0, 60), 40, 24 * 3600e3);
      const sys = str(b.system || '', 4000, 0), p = str(b.prompt, 20000, 1);
      return out(await claude(env, (sys ? sys + '\n\n' : '') + p, [], b.json, Math.min(2500, +b.max || 1500), 2500)); }
    if (b.op === 'lres') { const k = str(b.k, 120, 6); if (!/^lres:[A-Za-z0-9:|_.\-]{1,114}$/.test(k)) throw new Bad('bad_input');
      const r = await db.prepare('SELECT data FROM scope WHERE k=?').bind(k).first(); return out({ data: r ? JSON.parse(r.data) : null }); }
    if (b.op === 'vis') { const R = (await db.prepare("SELECT k,data FROM scope WHERE k LIKE 'vis:%' LIMIT 200").all()).results, V = {};
      for (const r of R) { try { const a = JSON.parse(r.data); if (Array.isArray(a)) V[r.k.slice(4)] = a.slice(0, 2000).map(x => String(x).slice(0, 120)); } catch (_) {} }
      return out({ vis: V }); }
    if (b.op === 'prog' || b.op === 'progset') {
      const r = await fetch('https://piziqkrlaopypolsmine.supabase.co/rest/v1/rpc/portal_me', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'sb_publishable_DJU5fmWheTX_xts6tn3c9g_uAXDljEs' }, body: JSON.stringify({ p_token: t }) });
      const j = r.ok ? await r.json() : null; if (!j?.id) throw new Bad('signed_out', 401);
      const pk = 'saatp:' + String(j.id).replace(/[^A-Za-z0-9-]/g, '').slice(0, 60);
      const row = await db.prepare('SELECT data FROM scope WHERE k=?').bind(pk).first(); const P = row ? JSON.parse(row.data) : { n: '', g: '', p: {} };
      if (b.op === 'prog') return out({ p: P.p || {} });
      const k = SK(), sid = str(b.sid, 8, 1); if (!/^s\d{1,2}$/.test(sid)) throw new Bad('bad_input');
      const v = b.data || {}, c = {}; if (v.ppt) c.ppt = 1; if (Array.isArray(v.vid)) c.vid = v.vid.map(x => str(String(x), 16, 1)).slice(0, 40);
      if (v.score != null && v.max != null) { const sc = +v.score, mx = +v.max; if (mx > 0 && mx <= 500 && sc >= 0 && sc <= mx) { c.score = sc; c.max = mx; } }
      if (v.qb) c.qb = 1; if (v.exam) c.exam = 1; if (v.done) c.done = 1;
      if (v.rmax != null) { const rd = +v.read | 0, rm = +v.rmax | 0; if (rm > 0 && rm <= 50 && rd >= 0 && rd <= rm) { c.read = rd; c.rmax = rm; } }
      if (v.unit != null && +v.unit >= 0 && +v.unit <= 100) c.unit = Math.round(+v.unit);
      const PK = o => o && typeof o === 'object' ? Object.keys(o).filter(k => /^p\d{1,2}$/.test(k)).slice(0, 30) : [];
      if (v.parts) { c.parts = {}; for (const k of PK(v.parts)) { const a = v.parts[k]; if (Array.isArray(a) && a.length === 3) c.parts[k] = a.map(n => Math.max(0, Math.min(500, +n | 0))); } }
      if (Array.isArray(v.wrong)) c.wrong = v.wrong.map(n => +n | 0).filter(n => n >= 0 && n < 1000).slice(0, 100);
      if (v.conf) { c.conf = {}; for (const k of PK(v.conf)) { const n = +v.conf[k] | 0; if (n >= 1 && n <= 3) c.conf[k] = n; } }
      if (v.qc) { c.qc = {}; for (const k of PK(v.qc)) { const n = +v.qc[k]; if (n >= 0 && n <= 100) c.qc[k] = Math.round(n); } }
      if (v.mast != null && +v.mast >= 0 && +v.mast <= 100) c.mast = Math.round(+v.mast);
      P.p = P.p || {}; P.p[k] = P.p[k] || {}; P.p[k][sid] = { ...(P.p[k][sid] || {}), ...c, at: now };
      P.n = String(j.user?.n || P.n || '').slice(0, 60); P.g = String(j.user?.g || P.g || '').slice(0, 30);
      const d = JSON.stringify(P); if (d.length > 200000) throw new Bad('too_large', 413);
      await db.prepare('INSERT INTO scope(k,data,at,by_name) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data,at=excluded.at,by_name=excluded.by_name').bind(pk, d, now, P.n).run();
      return out({ ok: true, p: P.p }); }
    if (b.op === 'get') { const F = await db.prepare("SELECT * FROM sfile WHERE id=? AND kind='saat'").bind(str(b.id, 40, 1)).first(); if (!F) throw new Bad('not_found', 404);
      const c = await db.prepare('SELECT data FROM schunk WHERE id=? AND n=?').bind(F.id, +b.n | 0).first(); if (!c) throw new Bad('not_found', 404);
      return out({ data: c.data, parts: F.parts, name: F.name, mime: F.mime }); }
    throw new Bad('bad_input');
  }
  if (path === 'sg') {
    await limit(db, 'sg:' + ip, 60, 15 * 60e3);
    const t = String(b.token || ''); if (!/^[0-9a-f-]{36}$/i.test(t)) throw new Bad('bad_input');
    const r = await fetch('https://piziqkrlaopypolsmine.supabase.co/rest/v1/rpc/portal_me', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'sb_publishable_DJU5fmWheTX_xts6tn3c9g_uAXDljEs' }, body: JSON.stringify({ p_token: t }) });
    const j = r.ok ? await r.json() : null, p = j?.user;
    if (!j?.id || !p || !(p.t || p.role === 'admin' || p.role === 'teacher')) throw new Bad('not_allowed', 403);
    const un = ('sg' + String(j.id).toLowerCase().replace(/[^a-z0-9]/g, '')).slice(0, 30);
    let x = await db.prepare(`SELECT * FROM users WHERE username=? AND role='teacher'`).bind(un).first();
    if (!x) { const id = rnd(12); await db.prepare(`INSERT INTO users VALUES(?,'teacher',?,?,'','','','',?)`).bind(id, un, String(p.n || 'Teacher').slice(0, 60), Date.now()).run(); x = await db.prepare('SELECT * FROM users WHERE id=?').bind(id).first(); }
    return out(await state(db, x), 200, { 'set-cookie': await session(db, x.id) });
  }
  if (path === 'setup') {
    await limit(db, 's:' + ip, 10, 3600e3);
    if (await db.prepare(`SELECT 1 x FROM users WHERE role='teacher'`).first()) throw new Bad('not_allowed', 403);
    if (!same(await sha(String(b.code || '').trim().toUpperCase()), SETUP_HASH)) throw new Bad('wrong_code', 403);
    const id = await addTeacher(db, b), x = await db.prepare('SELECT * FROM users WHERE id=?').bind(id).first();
    return out(await state(db, x), 200, { 'set-cookie': await session(db, id) });
  }
  if (!u) throw new Bad('signed_out', 401);
  if (path === 'logout') { const t = /mc=([0-9a-f]{64})/.exec(req.headers.get('cookie'))[1]; await db.prepare('DELETE FROM sessions WHERE token=?').bind(await sha(t)).run(); return out({ ok: true }, 200, { 'set-cookie': cookie('', 0) }); }
  if (path.startsWith('wall/')) {
    await limit(db, 'wl:' + u.id, 60, 60e3);
    const T = u.role === 'teacher', P = id => db.prepare('SELECT * FROM wall WHERE id=?').bind(str(id, 40, 1)).first();
    const seen = p => p && (T || p.section === '' || p.section === u.section);
    if (path === 'wall/add') {
      const body = str(b.body, 2000, 1), color = /^#[0-9a-f]{6}$/i.test(b.color || '') ? b.color : '#fde68a';
      let parent = '', section = T ? (b.section ? (await db.prepare('SELECT id FROM sections WHERE id=?').bind(str(b.section, 40, 1)).first())?.id ?? '' : '') : u.section;
      if (b.parent) { const p = await P(b.parent); if (!seen(p) || p.parent) throw new Bad('not_found', 404); parent = p.id; section = p.section === '' && !T ? u.section : p.section; }
      if (!T && (await db.prepare('SELECT count(*) n FROM wall WHERE user_id=?').bind(u.id).first()).n > 400) throw new Bad('too_many', 429);
      const id = rnd(10); await db.prepare(`INSERT INTO wall(id,section,parent,user_id,name,role,body,color,at) VALUES(?,?,?,?,?,?,?,?,?)`).bind(id, section, parent, u.id, u.name, u.role, body, color, now).run();
      return out({ ok: true, id });
    }
    const p = await P(b.id); if (!seen(p)) throw new Bad('not_found', 404);
    if (path === 'wall/del') { if (!T && p.user_id !== u.id) throw new Bad('not_allowed', 403); await db.prepare('DELETE FROM wall WHERE id=? OR parent=?').bind(p.id, p.id).run(); return out({ ok: true }); }
    if (path === 'wall/like') { const L = new Set(JSON.parse(p.likes || '[]')); L.has(u.id) ? L.delete(u.id) : L.add(u.id); await db.prepare('UPDATE wall SET likes=? WHERE id=?').bind(JSON.stringify([...L]), p.id).run(); return out({ ok: true }); }
    if (path === 'wall/fb' && T) { await db.prepare('UPDATE wall SET fb=?,fbat=? WHERE id=?').bind(str(b.fb || '', 1000), now, p.id).run(); return out({ ok: true }); }
    throw new Bad('not_allowed', 403);
  }
  if (path === 'password' && u.role === 'teacher') {
    if (!same(await pw(String(b.old || '').slice(0, 100), u.salt), u.hash)) throw new Bad('wrong_login', 401);
    if (typeof b.password !== 'string' || b.password.length < 10 || b.password.length > 100) throw new Bad('weak_password');
    const salt = rnd(16); await db.batch([db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').bind(salt, await pw(b.password, salt), u.id), db.prepare('DELETE FROM sessions WHERE user_id=?').bind(u.id)]);
    return out({ ok: true }, 200, { 'set-cookie': await session(db, u.id) });
  }
  if (u.role === 'student') {
    await limit(db, 'w:' + u.id, 240, 60e3);
    if (path === 'done') { const k = key(b.k); await (b.on ? db.prepare('INSERT OR IGNORE INTO done VALUES(?,?,?)').bind(u.id, k, now) : db.prepare('DELETE FROM done WHERE user_id=? AND k=?').bind(u.id, k)).run(); return out({ ok: true }); }
    if (path === 'answer') {
      const k = key(b.k), v = str(b.v, 20000, 1);
      if ((await db.prepare('SELECT count(*) n FROM answers WHERE user_id=?').bind(u.id).first()).n > 3000) throw new Bad('too_many', 429);
      // the first quiz choice counts; a written answer can be improved, which clears the old review
      await db.prepare(k.startsWith('q:') ? 'INSERT OR IGNORE INTO answers(user_id,k,v,at) VALUES(?,?,?,?)' : `INSERT INTO answers(user_id,k,v,at) VALUES(?,?,?,?) ON CONFLICT(user_id,k) DO UPDATE SET mark=CASE WHEN v=excluded.v THEN mark ELSE '' END,v=excluded.v,at=excluded.at`).bind(u.id, k, v, now).run();
      return out({ ok: true, at: now });
    }
  }
  if (u.role === 'teacher' && path === 't/ai') {
    // Claude for teachers' tools. Keys stay on the server: Pages secrets ANTHROPIC_API_KEY (+ spare ANTHROPIC_API_KEY_2 … _5).
    await limit(db, 'ai:' + u.id, 300, 24 * 3600e3);
    const prompt = str(b.prompt, 400000, 1), imgs = Array.isArray(b.images) ? b.images.slice(0, 20) : [];
    return out(await claude(env, prompt, imgs, b.json, b.max));
  }
  if (u.role === 'teacher' && path.startsWith('t/scope')) {
    // Scope and sequence plans and uploaded curriculum maps / exams, shared by all teachers
    const K = v => { v = str(v, 120, 1); if (!/^[A-Za-z0-9 :|_.\-]+$/.test(v)) throw new Bad('bad_input'); return v; };
    if (path === 't/scope/saatprog') { const R = (await db.prepare("SELECT k,data FROM scope WHERE k LIKE 'saatp:%'").all()).results;
      return out({ rows: R.map(r => { const d = JSON.parse(r.data); return { id: r.k.slice(6), n: d.n, g: d.g, p: d.p || {} }; }) }); }
    if (path === 't/scope/list') {
      const P = (await db.prepare('SELECT k,at,by_name,length(data) n FROM scope ORDER BY k').all()).results;
      const F = (await db.prepare('SELECT id,k,name,mime,size,parts,kind,at,by_name FROM sfile ORDER BY at DESC LIMIT 500').all()).results;
      return out({ plans: P, files: F });
    }
    if (path === 't/scope/get') { const k = K(b.k); const r = await db.prepare('SELECT data,at,by_name FROM scope WHERE k=?').bind(k).first(); return out({ data: r ? JSON.parse(r.data) : null, at: r?.at || 0, by: r?.by_name || '' }); }
    if (path === 't/scope/save') { const k = K(b.k), d = JSON.stringify(b.data ?? null); if (d.length > 500000) throw new Bad('too_large', 413); await db.prepare('INSERT INTO scope(k,data,at,by_name) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET data=excluded.data,at=excluded.at,by_name=excluded.by_name').bind(k, d, now, u.name).run(); return out({ ok: true, at: now }); }
    if (path === 't/scope/fbegin') {
      const parts = +b.parts | 0; if (parts < 1 || parts > 80) throw new Bad('too_large', 413);
      if ((await db.prepare('SELECT count(*) n FROM sfile').first()).n > 3000) throw new Bad('too_many', 429);
      const id = rnd(12); await db.prepare('INSERT INTO sfile(id,k,name,mime,size,parts,kind,at,by_name) VALUES(?,?,?,?,?,?,?,?,?)').bind(id, K(b.k), str(b.name, 200, 1), str(b.mime || 'application/octet-stream', 120, 1), +b.size | 0, parts, ['map', 'exam', 'saat'].includes(b.kind) ? b.kind : 'map', now, u.name).run();
      return out({ ok: true, id });
    }
    const F = await db.prepare('SELECT * FROM sfile WHERE id=?').bind(str(b.id, 40, 1)).first(); if (!F) throw new Bad('not_found', 404);
    if (path === 't/scope/fpart') { const n = +b.n | 0; if (n < 0 || n >= F.parts) throw new Bad('bad_input'); await db.prepare('INSERT OR REPLACE INTO schunk(id,n,data) VALUES(?,?,?)').bind(F.id, n, str(b.data, 560000, 1)).run(); return out({ ok: true }); }
    if (path === 't/scope/fget') { const n = +b.n | 0; const c = await db.prepare('SELECT data FROM schunk WHERE id=? AND n=?').bind(F.id, n).first(); if (!c) throw new Bad('not_found', 404); return out({ data: c.data, parts: F.parts, name: F.name, mime: F.mime }); }
    if (path === 't/scope/fdel') { await db.batch([db.prepare('DELETE FROM schunk WHERE id=?').bind(F.id), db.prepare('DELETE FROM sfile WHERE id=?').bind(F.id)]); return out({ ok: true }); }
    throw new Bad('not_found', 404);
  }
  if (u.role === 'teacher') {
    if (path === 't/review') {
      if (!['', 'a', 'b', 'c'].includes(b.mark)) throw new Bad('bad_input');
      const r = await db.prepare('UPDATE answers SET mark=?,note=? WHERE user_id=? AND k=? AND at=?').bind(b.mark, str(b.note || '', 1000), str(b.u, 40, 1), key(b.k), +b.at || 0).run();
      if (!r.meta.changes) throw new Bad('changed', 409); return out({ ok: true });
    }
    const one = async (t, id) => { const x = await db.prepare(`SELECT * FROM ${t} WHERE id=?`).bind(str(id, 40, 1)).first(); if (!x || (t === 'users' && x.role !== 'student')) throw new Bad('not_found', 404); return x; };
    const wipe = w => ['answers', 'done', 'sessions'].map(t => `DELETE FROM ${t} WHERE user_id IN (SELECT id FROM users WHERE role='student' AND ${w})`).concat(`DELETE FROM users WHERE role='student' AND ${w}`);
    if (path === 't/section') {
      if (b.act === 'add') { const id = rnd(8); await db.prepare('INSERT INTO sections VALUES(?,?,?,?,1,?)').bind(id, str(b.name, 40, 1), cid(b.cid), newCode(), now).run(); return out({ ok: true, id }); }
      const x = await one('sections', b.id);
      if (b.act === 'edit') await db.prepare('UPDATE sections SET name=?,cid=? WHERE id=?').bind(str(b.name, 40, 1), cid(b.cid), x.id).run();
      else if (b.act === 'pin') await db.prepare('UPDATE sections SET pin=? WHERE id=?').bind(b.on ? 1 : 0, x.id).run();
      else if (b.act === 'code') await db.prepare('UPDATE sections SET code=? WHERE id=?').bind(newCode(), x.id).run();
      else if (b.act === 'remove') await db.batch([...wipe('section=?').map(q => db.prepare(q).bind(x.id)), db.prepare('DELETE FROM groups WHERE section=?').bind(x.id), db.prepare('DELETE FROM sections WHERE id=?').bind(x.id)]);
      else throw new Bad('bad_input'); return out({ ok: true });
    }
    if (path === 't/group') {
      if (b.act === 'add') { const x = await one('sections', b.section); await db.prepare('INSERT INTO groups VALUES(?,?,?)').bind(rnd(8), x.id, str(b.name, 40, 1)).run(); return out({ ok: true }); }
      const g = await one('groups', b.id);
      if (b.act === 'edit') await db.prepare('UPDATE groups SET name=? WHERE id=?').bind(str(b.name, 40, 1), g.id).run();
      else if (b.act === 'remove') await db.batch([db.prepare(`UPDATE users SET grp='' WHERE grp=?`).bind(g.id), db.prepare('DELETE FROM groups WHERE id=?').bind(g.id)]);
      else throw new Bad('bad_input'); return out({ ok: true });
    }
    if (path === 't/student') {
      if (b.act === 'add') {
        const x = await one('sections', b.section); if (!Array.isArray(b.names) || b.names.length > 80) throw new Bad('bad_input');
        const has = new Set((await db.prepare('SELECT name FROM users WHERE section=?').bind(x.id).all()).results.map(r => r.name)), N = [...new Set(b.names.map(n => str(n, 80, 2).replace(/\s+/g, ' ')))].filter(n => !has.has(n));
        if (has.size + N.length > 200) throw new Bad('bad_input');
        if (N.length) await db.batch(N.map(n => { const id = rnd(12); return db.prepare(`INSERT INTO users VALUES(?,'student',?,?,?,'','','',?)`).bind(id, 's:' + id, n, x.id, now); }));
        return out({ ok: true, added: N.length });
      }
      const s = await one('users', b.id);
      if (b.act === 'edit') await db.prepare('UPDATE users SET name=? WHERE id=?').bind(str(b.name, 80, 2), s.id).run();
      else if (b.act === 'group') { if (b.group && (await one('groups', b.group)).section !== s.section) throw new Bad('bad_input'); await db.prepare('UPDATE users SET grp=? WHERE id=?').bind(b.group || '', s.id).run(); }
      else if (b.act === 'move') await db.prepare(`UPDATE users SET section=?,grp='' WHERE id=?`).bind((await one('sections', b.section)).id, s.id).run();
      else if (b.act === 'reset') await db.batch([db.prepare(`UPDATE users SET salt='',hash='' WHERE id=?`).bind(s.id), db.prepare('DELETE FROM sessions WHERE user_id=?').bind(s.id), db.prepare('DELETE FROM tries WHERE k=?').bind('p:' + s.id)]);
      else if (b.act === 'remove') await db.batch(wipe('id=?').map(q => db.prepare(q).bind(s.id)));
      else throw new Bad('bad_input'); return out({ ok: true });
    }
    if (path === 't/content') {
      const j = b.content; if (!j || !Array.isArray(j.hide) || !Array.isArray(j.news) || typeof j.lessons !== 'object' || typeof j.units !== 'object' || (j.courses && !Array.isArray(j.courses))) throw new Bad('bad_input');
      const json = JSON.stringify({ hide: j.hide, news: j.news, lessons: j.lessons, units: j.units, courses: j.courses || [] });
      const r = await db.prepare(`INSERT INTO content VALUES(1,?1,?2) ON CONFLICT(id) DO UPDATE SET rev=?1,json=?2 WHERE rev=?3`).bind(now, json, +b.base || 0).run();
      if (!r.meta.changes) throw new Bad('changed', 409); return out({ ok: true, rev: now });
    }
  }
  throw new Bad('not_allowed', 403);
}

async function claude(env, prompt, imgs, json, max, cap) {
  const keys = [env.ANTHROPIC_API_KEY, env.ANTHROPIC_API_KEY_2, env.ANTHROPIC_API_KEY_3, env.ANTHROPIC_API_KEY_4, env.ANTHROPIC_API_KEY_5].filter(Boolean);
  if (!keys.length) throw new Bad('no_key', 503);
  const content = [...(imgs || []).filter(i => /^image\/(jpeg|png|gif|webp)$/.test(i?.type) && typeof i.data === 'string').map(i => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })), { type: 'text', text: prompt }];
  let last = 'upstream';
  for (const k of keys) {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': k, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: Math.min(cap || 32000, Math.max(200, +max || 16000)), system: json ? 'Reply with only the JSON requested, no other text.' : undefined, messages: [{ role: 'user', content }] }) });
    if (r.ok) { const d = await r.json(); return { text: (d.content || []).filter(c => c.type === 'text').map(c => c.text).join(''), stop: d.stop_reason }; }
    const t = await r.text();
    if (/prompt is too long|too many tokens/i.test(t)) throw new Bad('prompt_too_large', 502);
    if (/image/i.test(t) && r.status === 400) throw new Bad('image_rejected', 502);
    last = r.status === 429 ? 'rate_limited' : 'upstream';
  }
  throw new Bad(last, last === 'rate_limited' ? 429 : 502);
}

// The site moved from science-alanjal.pages.dev to sciencegate.pages.dev. Pages opened on the old address
// carry the visitor's saved notes, progress and sign-in (localStorage/sessionStorage) to the new address in the
// URL fragment, which never reaches any server, and the new site stores them and removes the fragment.
const OLD_HOST = 'science-alanjal.pages.dev', NEW_ORIGIN = 'https://sciencegate.pages.dev';
const MOVE_PAGE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Science Gate has moved</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font:16px system-ui,sans-serif;background:#06231a;color:#eafff4;text-align:center;padding:20px}a{color:#8fe3b8}</style></head>
<body><div><p>Science Gate has moved to <b>sciencegate.pages.dev</b> · انتقل الموقع إلى عنوان جديد</p><p><a id="go" href="${NEW_ORIGIN}/">Open Science Gate</a></p></div>
<script>(function(){var T="${NEW_ORIGIN}"+location.pathname+location.search,d={l:{},s:{}},n=0,MAX=1400000;
function grab(st,o){try{var a=[];for(var i=0;i<st.length;i++){var k=st.key(i);a.push([k,st.getItem(k)])}a.sort(function(x,y){return x[1].length-y[1].length});a.forEach(function(e){var z=e[0].length+e[1].length;if(n+z<MAX){o[e[0]]=e[1];n+=z}})}catch(_){}}
grab(sessionStorage,d.s);grab(localStorage,d.l);
try{navigator.serviceWorker&&navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister()})})}catch(_){}
var h="";try{if(n&&localStorage.getItem("sg_moved")!=="1"){h="#sgmove="+btoa(unescape(encodeURIComponent(JSON.stringify(d))));localStorage.setItem("sg_moved","1")}}catch(_){h=""}
document.getElementById("go").href=T;location.replace(T+h)})()</script></body></html>`;

export default {
  async fetch(req, env) {
    const { pathname, hostname } = new URL(req.url);
    if (hostname === OLD_HOST && req.method === 'GET' && (req.headers.get('sec-fetch-mode') === 'navigate' || (req.headers.get('accept') || '').includes('text/html')))
      return new Response(MOVE_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
    // Science Gate pages are served untouched; only /mawhiba/ is the Mawhiba Courses app.
    if (/^\/(mobile|\.github)(\/|$)/.test(pathname)) return new Response('Not found', { status: 404 });
    if (/^\/(experimental-physics|xphys)\/?$/i.test(pathname)) return Response.redirect(new URL('/courses/experimental-physics/', req.url).toString(), 301);
    if (pathname === '/sw.js') { const a = await env.ASSETS.fetch(req), r = new Response(a.body, a); r.headers.set('Cache-Control', 'no-cache'); r.headers.set('Service-Worker-Allowed', '/'); return r; }
    if (!pathname.startsWith('/mawhiba')) return env.ASSETS.fetch(req);
    if (pathname.startsWith('/mawhiba/api/')) {
      if (!env.DB) return out({ error: 'server' }, 503);
      try { return await api(req, env, pathname.slice(13)); }
      catch (e) { if (e instanceof Bad) return out({ error: e.message }, e.status); console.error(e); return out({ error: 'server' }, 500); }
    }
    const a = await env.ASSETS.fetch(req), r = new Response(a.body, a);
    r.headers.set('x-frame-options', 'SAMEORIGIN'); r.headers.set('x-content-type-options', 'nosniff'); r.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    r.headers.set('content-security-policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://commons.wikimedia.org https://upload.wikimedia.org; connect-src 'self'; frame-src 'self' https://phet.colorado.edu; frame-ancestors 'self'; base-uri 'none'; form-action 'self'");
    return r;
  }
};
