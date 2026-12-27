// Science Gate: emails a 6-digit recovery code (and the username) to an account's email.
// Sending uses ONE of these, set as Edge Function secrets in Supabase:
//   SMTP:   SMTP_HOST, SMTP_PORT (465), SMTP_USER, SMTP_PASS, MAIL_FROM   (e.g. a school Gmail with an app password)
//   Resend: RESEND_API_KEY, MAIL_FROM                                      (needs a verified domain)
// The reply never says whether an email has an account.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const env = (k: string) => Deno.env.get(k) || "";
const EMAIL = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;

function b64(s: string) { return btoa(String.fromCharCode(...new TextEncoder().encode(s))); }
function wrap76(s: string) { return s.replace(/.{1,76}/g, "$&\r\n"); }

async function smtpSend(to: string, subject: string, text: string, html: string) {
  const host = env("SMTP_HOST"), port = Number(env("SMTP_PORT") || "465"), user = env("SMTP_USER"), pass = env("SMTP_PASS"), from = env("MAIL_FROM") || user;
  const conn = await Deno.connectTls({ hostname: host, port });
  const enc = new TextEncoder(), dec = new TextDecoder(); let buf = "";
  const read = async () => {
    const chunk = new Uint8Array(4096);
    for (;;) {
      const lines = buf.split("\r\n"); const done = lines.findIndex((l) => /^\d{3} /.test(l));
      if (done >= 0) { const res = lines.slice(0, done + 1).join("\n"); buf = lines.slice(done + 1).join("\r\n"); return res; }
      const n = await conn.read(chunk); if (n === null) throw new Error("smtp closed"); buf += dec.decode(chunk.subarray(0, n));
    }
  };
  const cmd = async (c: string, ok: string) => { await conn.write(enc.encode(c + "\r\n")); const r = await read(); if (!r.split("\n").pop()!.startsWith(ok)) throw new Error("smtp " + r.slice(0, 120)); };
  try {
    const hi = await read(); if (!hi.startsWith("220")) throw new Error("smtp hello");
    await cmd("EHLO sciencegate", "250"); await cmd("AUTH LOGIN", "334"); await cmd(b64(user), "334"); await cmd(b64(pass), "235");
    const addr = (from.match(/<([^>]+)>/) || [, from])[1];
    await cmd(`MAIL FROM:<${addr}>`, "250"); await cmd(`RCPT TO:<${to}>`, "25"); await cmd("DATA", "354");
    const bd = "sg" + crypto.randomUUID().replace(/-/g, "");
    const msg = [`From: ${from.includes("<") ? from : `Science Gate <${from}>`}`, `To: <${to}>`, `Subject: =?UTF-8?B?${b64(subject)}?=`, `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${crypto.randomUUID()}@sciencegate>`, "MIME-Version: 1.0", "Auto-Submitted: auto-generated", `Content-Type: multipart/alternative; boundary="${bd}"`, "",
      `--${bd}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap76(b64(text)),
      `--${bd}`, "Content-Type: text/html; charset=UTF-8", "Content-Transfer-Encoding: base64", "", wrap76(b64(html)), `--${bd}--`, ""].join("\r\n");
    await conn.write(enc.encode(msg.replace(/\r\n\./g, "\r\n..") + "\r\n.\r\n")); const r = await read(); if (!r.startsWith("250")) throw new Error("smtp data");
    try { await conn.write(enc.encode("QUIT\r\n")); } catch (_) { /* ignore */ }
  } finally { try { conn.close(); } catch (_) { /* ignore */ } }
}

async function resendSend(to: string, subject: string, text: string, html: string) {
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("MAIL_FROM"), to: [to], subject, text, html }) });
  if (!r.ok) throw new Error("resend " + r.status);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const smtp = !!(env("SMTP_HOST") && env("SMTP_USER") && env("SMTP_PASS")), resend = !!(env("RESEND_API_KEY") && env("MAIL_FROM"));
  if (!smtp && !resend) return json({ error: "not_configured" });
  let email = ""; try { email = String((await req.json()).email || "").trim().toLowerCase(); } catch (_) { /* empty */ }
  if (!EMAIL.test(email) || email.length > 120) return json({ error: "email" });
  const rpc = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/portal_reset_issue`, { method: "POST",
    headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${env("SUPABASE_SERVICE_ROLE_KEY")}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_email: email }) });
  const r = await rpc.json().catch(() => ({}));
  if (!rpc.ok) return json({ error: "server" }, 500);
  if (r.none) return json({ ok: true });
  if (r.error) return json({ error: r.error });
  const site = "https://sciencegate.pages.dev";
  const subject = `Science Gate code: ${r.code} · رمز الاستعادة`;
  const text = `Hello ${r.name},\n\nYour Science Gate recovery code is: ${r.code}\nIt works for 15 minutes.\nYour username: ${r.un || "-"}\n\nOpen ${site} and enter the code to choose a new password.\nIf you did not ask for this, ignore this email.\n\nمرحبًا ${r.name}، رمز استعادة حسابك في بوابة العلوم هو ${r.code} وهو صالح لمدة 15 دقيقة.\nاسم المستخدم: ${r.un || "-"}\n\nThis is an automatic email from Science Gate. هذه رسالة آلية.`;
  const esc = (s: string) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  const html = `<div style="font-family:Arial,Tahoma,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1b1f24">
<h2 style="color:#13294b;margin:0 0 12px">Science Gate · بوابة العلوم</h2><p>Hello ${esc(r.name)},</p><p>Your recovery code is:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:8px;background:#eef3f9;border-radius:12px;padding:14px;text-align:center;color:#13294b">${esc(r.code)}</p>
<p>It works for <b>15 minutes</b>. Your username: <b>${esc(r.un || "-")}</b></p><p><a href="${site}" style="color:#0b5cab">Open Science Gate</a> and enter the code to choose a new password.</p>
<p dir="rtl" style="text-align:right">مرحبًا ${esc(r.name)}، رمز الاستعادة صالح لمدة 15 دقيقة. اسم المستخدم: <b>${esc(r.un || "-")}</b></p>
<p style="color:#5b6673;font-size:12px">If you did not ask for this, ignore this email. This is an automatic email from Science Gate · هذه رسالة آلية.</p></div>`;
  try { if (smtp) await smtpSend(email, subject, text, html); else await resendSend(email, subject, text, html); }
  catch (e) { console.error("send failed", String(e).slice(0, 200)); return json({ error: "send" }, 502); }
  return json({ ok: true });
});
