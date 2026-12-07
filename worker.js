/* ==================================================================
   Dearloom server for Cloudflare Workers
   - The website files in /public are served by Cloudflare directly.
   - This Worker answers /api/* and sends scheduled letters on a timer
     (the Cron Trigger in wrangler.jsonc), even when nobody visits.
   - Data lives in Turso (over HTTPS); email goes out through Mailjet
     (or Brevo). Everything here is the same as the old server.py, so the
     website itself doesn't change.
   The free plan gives each request about 10 ms of CPU time (waiting on
   the database or email doesn't count), so this file avoids heavy work:
   big letters are stored and returned as text without being unpacked,
   and the small facts the email needs are kept separately in "meta".
   ================================================================== */

const EMAIL_SCENES = ['birthday', 'anniversary', 'justbecause', 'thankyou', 'sorry', 'missingyou', 'goodbye', 'congrats', 'candle'];
const SCENE_BY_OCCASION = {'Birthday': 'birthday', 'Anniversary': 'anniversary', 'Just because': 'justbecause', 'Thank you': 'thankyou', 'I’m sorry': 'sorry', 'Missing you': 'missingyou', 'Goodbye': 'goodbye', 'Congratulations': 'congrats'};
const PW_ITER = 40000; // well under Cloudflare's PBKDF2 cap, and fast enough for the free plan
const SCHEMA = ['CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,pw TEXT)', 'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT)', 'CREATE TABLE IF NOT EXISTS letters(id TEXT PRIMARY KEY,owner TEXT,data TEXT,recipient TEXT,due REAL,status TEXT,error TEXT,repeat_days INTEGER DEFAULT 0)', 'CREATE TABLE IF NOT EXISTS replies(id INTEGER PRIMARY KEY,letter TEXT,body TEXT)', 'CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY,letter TEXT,at REAL,label TEXT,auto INTEGER,data TEXT)', 'CREATE INDEX IF NOT EXISTS versions_letter ON versions(letter,at)'];
let READY = false;

class Fail extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const need = (ok, msg, status = 400) => { if (!ok) throw new Fail(msg, status); };
const now = () => Date.now() / 1000;
const json = (x, status = 200) => new Response(JSON.stringify(x), {status, headers: {'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'}});
const raw = (text, status = 200) => new Response(text, {status, headers: {'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'}});
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = (n = 32) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array((s.match(/../g) || []).map(h => parseInt(h, 16)));
/* The site's own address. Set PUBLIC_URL to be explicit; otherwise the address the site is visited on is remembered,
   so a missing setting can never stop letters from going out. */
let ORIGIN = '';
const pub = env => (env.PUBLIC_URL || ORIGIN || '').trim().replace(/\/+$/, '');
async function rememberOrigin(env, url) {
  if (env.PUBLIC_URL || ORIGIN === url.origin || /localhost|127\.0\.0\.1/.test(url.hostname) && ORIGIN) return;
  ORIGIN = url.origin;
  try { await ready(env); await one(env, "INSERT OR REPLACE INTO settings(k,v) VALUES ('origin',?)", [ORIGIN]); } catch (e) {}
}
async function loadOrigin(env) {
  if (env.PUBLIC_URL || ORIGIN) return;
  try { ORIGIN = (await one(env, "SELECT v FROM settings WHERE k='origin'")).rows[0]?.v || ''; } catch (e) {}
}

/* ---------- Turso over HTTPS ---------- */
function arg(v) {
  if (v === null || v === undefined) return {type: 'null'};
  if (typeof v === 'boolean') return {type: 'integer', value: String(v ? 1 : 0)};
  if (typeof v === 'number') return Number.isInteger(v) ? {type: 'integer', value: String(v)} : {type: 'float', value: v};
  return {type: 'text', value: String(v)};
}
function val(v) {
  if (v.type === 'null') return null;
  if (v.type === 'integer') return Number(v.value);
  if (v.type === 'float') return Number(v.value);
  return v.value;
}
async function sql(env, stmts) {
  const url = (env.TURSO_DATABASE_URL || '').trim().replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '');
  need(url && env.TURSO_AUTH_TOKEN, 'The database is not set up: add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.', 500);
  const body = JSON.stringify({requests: [...stmts.map(([q, p = []]) => ({type: 'execute', stmt: {sql: q, args: p.map(arg)}})), {type: 'close'}]});
  let out, last;
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url + '/v2/pipeline', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + env.TURSO_AUTH_TOKEN.trim()}, body});
      if (r.status >= 500) { last = new Fail('Database error: HTTP ' + r.status, 502); continue; }
      if (!r.ok) throw new Fail('Database error: HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200), 502);
      out = await r.json(); break;
    } catch (e) { if (e instanceof Fail && e.status !== 502) throw e; last = e; await new Promise(r => setTimeout(r, 400 * (k + 1))); }
  }
  if (!out) throw last || new Fail('Database unreachable', 502);
  return out.results.slice(0, stmts.length).map(r => {
    if (r.type !== 'ok') throw new Fail('Database error: ' + ((r.error || {}).message || 'unknown'), 500);
    const res = r.response.result, cols = res.cols.map(c => c.name);
    return {rows: res.rows.map(row => Object.fromEntries(row.map((v, i) => [cols[i], val(v)]))), changes: res.affected_row_count || 0};
  });
}
const one = async (env, q, p) => (await sql(env, [[q, p]]))[0];
async function ready(env) {
  if (READY) return;
  await sql(env, SCHEMA.map(q => [q]));
  for (const col of ['meta TEXT', 'sent_at REAL', 'opened_at REAL', 'opens INTEGER DEFAULT 0', 'mail_id TEXT']) { try { await one(env, 'ALTER TABLE letters ADD COLUMN ' + col); } catch (e) { /* already there */ } }
  await one(env, 'CREATE TABLE IF NOT EXISTS media(hash TEXT, n INTEGER, total INTEGER, owner TEXT, data TEXT, PRIMARY KEY(hash, n))');
  await one(env, 'CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)');
  await one(env, 'CREATE TABLE IF NOT EXISTS resets(hash TEXT PRIMARY KEY, email TEXT, at REAL, exp REAL, used INTEGER DEFAULT 0)');
  READY = true;
}

/* ---------- Passwords ----------
   New: "v2$iterations$salt$hash", PBKDF2-SHA256 over an HMAC of the password with
   the server's secret PEPPER, so a leaked database alone isn't enough to guess
   passwords. Accounts made by the old Python server ("salt:hash", 300,000 rounds)
   can't be checked on Cloudflare; see login below. */
async function pwHash(pw, saltHex, iter, pepper) {
  const pk = await crypto.subtle.importKey('raw', new TextEncoder().encode(pepper || 'dearloom'), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const mixed = await crypto.subtle.sign('HMAC', pk, new TextEncoder().encode(pw));
  const key = await crypto.subtle.importKey('raw', mixed, {name: 'PBKDF2'}, false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', salt: unhex(saltHex), iterations: iter, hash: 'SHA-256'}, key, 256));
}
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

/* ---------- Letter facts the email needs (kept beside the letter, so it never has to be unpacked) ---------- */
function metaOf(d) {
  const s = v => String(v ?? '');
  const scenes = (Array.isArray(d.scenes) ? d.scenes : []).filter(x => x && typeof x === 'object');
  const words = [s(d.intro), s(d.ending), ...scenes.map(x => s(x.title) + ' ' + s(x.body))].join(' ').split(/\s+/).filter(Boolean).length;
  const occ = Array.isArray(d.occasion) ? d.occasion[0] : d.occasion;
  const e = d.email && typeof d.email === 'object' ? d.email : {};
  return {title: s(d.title).slice(0, 300), to: s(d.to).slice(0, 120), from: s(d.from).slice(0, 120), n: scenes.length, words, music: !!d.music, occasion: s(occ), emailScene: s(d.emailScene), pin: s(d.pin), expires: s(d.expires),
    eSubject: s(e.subject).trim().slice(0, 150), eMsg: s(e.message).trim().slice(0, 1200), eBtn: s(e.button).trim().slice(0, 40), eFrom: s(e.fromName).trim().slice(0, 60)};
}
function sceneOf(m) { return EMAIL_SCENES.includes(m.emailScene) ? m.emailScene : (SCENE_BY_OCCASION[m.occasion] || 'candle'); }
async function metaFor(env, row) {
  if (row.meta) { try { return JSON.parse(row.meta); } catch (e) {} }
  const m = metaOf(JSON.parse(row.data || '{}'));
  await one(env, 'UPDATE letters SET meta=? WHERE id=?', [JSON.stringify(m), row.id]);
  return m;
}

/* ---------- The email (same design as before) ---------- */
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const EMAIL_CSS = '@media (max-width:600px){.px{padding-left:22px!important;padding-right:22px!important}.hand-xl{font-size:46px!important}.stack{display:block!important;width:100%!important;text-align:center!important}.stamps{margin:16px auto 0!important;float:none!important}}a{text-decoration:none}';
function renderEmail(m, url, sender = '', art = null) {
  const clean = (v, n = 200) => String(v || '').split(/\s+/).filter(Boolean).join(' ').slice(0, n);
  const title = clean(m.title) || 'A letter for you', to = clean(m.to, 80), frm = clean(m.from, 80);
  const n = m.n || 0, ch = 'chapter' + (n !== 1 ? 's' : ''), mins = Math.max(1, Math.round((m.words || 0) / 170 + (n + 2) * .3)), sound = !!m.music;
  const date = new Date().toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'}).toUpperCase();
  const subject = clean(m.eSubject, 150) || (frm ? `${frm} sealed a letter for you ✉` : (to ? `${to}, a letter is waiting for you ✉` : 'A letter is waiting for you ✉'));
  const pre = clean(m.eMsg, 140) || `${n} ${ch} and a final letter, made just for you. Break the seal when you have a quiet moment.`;
  const fromName = clean(m.eFrom, 60) || (frm ? `${frm} via Dearloom` : 'Dearloom');
  const btn = esc(clean(m.eBtn, 40) || 'Break the seal'), note = m.eMsg ? esc(String(m.eMsg).slice(0, 1200)).replace(/\r?\n/g, '<br>') : '';
  const u = esc(url), HAND = "'Caveat','Segoe Script','Bradley Hand','Snell Roundhand',cursive", SERIF = "'Fraunces',Georgia,'Times New Roman',serif", SANS = 'Helvetica,Arial,sans-serif';
  const stripe = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;border-collapse:collapse"><tr>' + Array(8).fill(['#b8434f', '#fffaf1', '#2f4a7a', '#fffaf1']).flat().map(c => `<td style="height:7px;line-height:7px;font-size:0;background:${c}" bgcolor="${c}">&nbsp;</td>`).join('') + '</tr></table>';
  const senderLine = frm ? `<span style="font-family:${HAND};font-size:24px;letter-spacing:0;text-transform:none;color:#392e29;line-height:1.3">from ${esc(frm)}</span>` : '';
  const soundLine = sound ? ' &nbsp;·&nbsp; sound on 🎧' : '', soundAsk = sound ? ', turn your sound on,' : '';
  const forName = to ? esc(to) : 'you', who = frm ? esc(frm) + ' has' : 'Someone has', onBehalf = sender ? ' on behalf of ' + esc(sender) : '';
  const hero = art ? `<img src="${esc(art)}" width="580" alt="" style="display:block;width:100%;max-width:580px;height:auto;border:0;outline:none">` : '';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500&family=Fraunces:ital,opsz,wght@0,9..144,400;1,9..144,400&family=Literata:opsz,wght@7..72,400&display=swap" rel="stylesheet"><style>${EMAIL_CSS}</style></head>
<body style="margin:0;padding:0;background:#ece3d3;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(pre)}&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;&#8204;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ece3d3" style="background:#ece3d3"><tr><td align="center" style="padding:36px 12px 40px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
<tr><td align="center" style="padding:0 0 18px;font-family:Georgia,serif;font-style:italic;font-size:26px;letter-spacing:-1px;color:#392e29">dearloom<span style="color:#823e48;font-size:15px;font-style:normal">&nbsp;✳</span></td></tr>
<tr><td bgcolor="#fffaf1" style="background:#fffaf1;border:1px solid #e2d3bc;border-radius:8px;overflow:hidden;box-shadow:0 18px 40px rgba(60,40,30,.16)">
${stripe}${hero}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="px" style="padding:26px 34px 0">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td class="stack" valign="top" style="font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#8a7764;line-height:1.8">Special delivery<br>${senderLine}</td>
  <td class="stack" valign="top" align="right" width="190">
   <table role="presentation" class="stamps" align="right" cellpadding="0" cellspacing="0"><tr>
    <td valign="middle" style="padding-right:10px"><div style="width:76px;height:76px;border:2px solid #c3ae94;border-radius:50%;text-align:center;font-family:${SANS};font-size:7px;letter-spacing:1.2px;color:#a08b75;line-height:1.6;white-space:nowrap"><div style="padding-top:22px">DELIVERED<br><b style="font-size:9px;letter-spacing:.5px;color:#8a7764">${date}</b><br>DEARLOOM</div></div></td>
    <td valign="middle"><table role="presentation" cellpadding="4" cellspacing="0" style="border:2px dashed #cdb593;background:#fffdf8"><tr><td bgcolor="#823e48" align="center" style="background:#823e48;width:56px;height:68px;color:#fbe9d3;font-family:Georgia,serif"><div style="font-size:26px;line-height:1">✳</div><div style="font-family:${SANS};font-size:7px;letter-spacing:2px;padding-top:8px">FIRST CLASS</div></td></tr></table></td>
   </tr></table>
  </td></tr></table>
</td></tr>
<tr><td align="center" class="px" style="padding:34px 34px 0">
 <div class="hand-xl" style="font-family:${HAND};font-size:58px;line-height:1.05;color:#392e29">For ${forName}</div>
 <div style="width:200px;height:1px;line-height:1px;font-size:0;background:#dccbb3;margin:16px auto 0">&nbsp;</div>
</td></tr>
<tr><td align="center" style="padding:30px 34px 0">
 <table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" valign="middle" width="84" height="84" bgcolor="#8e2f3c" style="width:84px;height:84px;border-radius:50%;background:#8e2f3c;background-image:radial-gradient(circle at 34% 30%,#c0566a,#8c2d3e 55%,#6e1f2d);color:#f4d5bb;font-family:Georgia,serif;font-size:34px;line-height:84px;box-shadow:0 8px 16px rgba(120,30,40,.35)">✳</td></tr></table>
</td></tr>
<tr><td align="center" class="px" style="padding:28px 46px 0">
 <div style="font-family:${SERIF};font-style:italic;font-size:30px;line-height:1.2;color:#392e29">${esc(title)}</div>
 <p style="margin:16px 0 0;font-family:'Literata',Georgia,serif;font-size:17px;line-height:1.7;color:#5b4c42">${note || `${who} sealed a little journey for you: ${n} ${ch} of words and memories, and a final letter at the end. Find a quiet moment${soundAsk} and break the seal.`}</p>
</td></tr>
<tr><td align="center" style="padding:32px 34px 10px">
 <table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#823e48" style="border-radius:999px;background:#823e48"><a href="${u}" style="display:inline-block;padding:17px 36px;font-family:Georgia,serif;font-size:17px;letter-spacing:.5px;color:#fff9ef;border-radius:999px">${btn} &nbsp;&rarr;</a></td></tr></table>
</td></tr>
<tr><td align="center" style="padding:10px 34px 32px;font-family:${SANS};font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#a08b75">${n} ${ch} &nbsp;·&nbsp; about ${mins} min${soundLine}</td></tr>
</table>
${stripe}
</td></tr>
<tr><td align="center" style="padding:24px 20px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#8a7b6e">If the button doesn&rsquo;t work, paste this link into your browser:<br><a href="${u}" style="color:#823e48;word-break:break-all">${u}</a></td></tr>
<tr><td align="center" style="padding:14px 20px 0;font-family:${SANS};font-size:11px;line-height:1.6;color:#a39486">Sent with Dearloom${onBehalf}. Letters worth keeping.</td></tr>
</table></td></tr></table></body></html>`;
  return {html, subject, pre, fromName};
}

/* ---------- Sending ---------- */
function mailReady(env) {
  if (!pub(env)) return 'Set PUBLIC_URL to your site address first';
  if (env.MAILJET_API_KEY || env.MAILJET_SECRET_KEY) {
    if (!(env.MAILJET_API_KEY && env.MAILJET_SECRET_KEY)) return 'Mailjet needs both MAILJET_API_KEY and MAILJET_SECRET_KEY';
    return env.SENDER_EMAIL ? null : 'Set SENDER_EMAIL to the sender address you verified in Mailjet';
  }
  if (env.BREVO_API_KEY) return env.SENDER_EMAIL ? null : 'Set SENDER_EMAIL to the sender address you verified in Brevo';
  return 'Email is not set up: add MAILJET_API_KEY, MAILJET_SECRET_KEY and SENDER_EMAIL (or BREVO_API_KEY)';
}
async function sendMail(env, to, subject, html, text, fromName, replyTo) {
  if (env.MAILJET_API_KEY) {
    const msg = {From: {Email: env.SENDER_EMAIL.trim(), Name: fromName.slice(0, 70)}, To: [{Email: to}], Subject: subject, TextPart: text, HTMLPart: html};
    if (replyTo) msg.ReplyTo = {Email: replyTo};
    const r = await fetch(env.MAILJET_API_URL || 'https://api.mailjet.com/v3.1/send', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Basic ' + btoa(env.MAILJET_API_KEY.trim() + ':' + env.MAILJET_SECRET_KEY.trim())}, body: JSON.stringify({Messages: [msg]})});
    const t = await r.text(); let out = {}; try { out = JSON.parse(t); } catch (e) {}
    if (!r.ok) throw new Error(`Mailjet said: HTTP ${r.status} ${t.slice(0, 300)}`);
    const m = (out.Messages || [{}])[0];
    if (m.Status !== 'success') throw new Error('Mailjet said: ' + JSON.stringify(m.Errors || m).slice(0, 300));
    const mid = m.To?.[0]?.MessageID; return mid ? 'mj:' + mid : '';
  }
  const body = {sender: {name: fromName.slice(0, 70), email: env.SENDER_EMAIL.trim()}, to: [{email: to}], subject, htmlContent: html, textContent: text};
  if (replyTo) body.replyTo = {email: replyTo};
  const r = await fetch(env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email', {method: 'POST', headers: {'Content-Type': 'application/json', Accept: 'application/json', 'api-key': env.BREVO_API_KEY.trim()}, body: JSON.stringify(body)});
  if (!r.ok) throw new Error(`Brevo said: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
  try { const j = await r.json(); return j.messageId ? 'bv:' + j.messageId : ''; } catch (e) { return ''; }
}
/* Send what's due. Each letter is claimed first ("sending"), so two sweeps can never send it twice.
   A claim older than 15 minutes (a crash mid-send) is picked up again. */
async function sweep(env) {
  await ready(env); await loadOrigin(env);
  const t = now();
  const {rows} = await one(env, "SELECT id,owner,recipient,repeat_days,meta,CASE WHEN meta IS NULL THEN data END AS data FROM letters WHERE (status='scheduled' AND due<=?) OR (status='sending' AND CAST(error AS REAL)<?) ORDER BY due LIMIT 10", [t, t - 900]);
  let sent = 0;
  for (const r of rows) {
    const claim = await one(env, "UPDATE letters SET status='sending',error=? WHERE id=? AND (status='scheduled' OR (status='sending' AND CAST(error AS REAL)<?))", [String(t), r.id, t - 900]);
    if (claim.changes !== 1) continue;
    try {
      const problem = mailReady(env); if (problem) throw new Error(problem);
      const m = await metaFor(env, r), url = pub(env) + '/letter.html?letter=' + r.id;
      const {html, subject, pre, fromName} = renderEmail(m, url, r.owner, pub(env) + '/email-art/' + sceneOf(m) + '.jpg');
      const text = `${m.from || 'Someone'} sealed a letter for you: ${m.title || 'A letter for you'}\n\n${pre}\n\nOpen it here: ${url}\n`;
      const mid = await sendMail(env, r.recipient, subject, html, text, fromName, r.owner) || '';
      if (r.repeat_days) await one(env, "UPDATE letters SET status='scheduled',due=?,error='',sent_at=?,mail_id=? WHERE id=?", [now() + 86400 * r.repeat_days, now(), mid, r.id]);
      else await one(env, "UPDATE letters SET status='sent',error='',sent_at=?,mail_id=? WHERE id=?", [now(), mid, r.id]);
      sent++; console.log('Sent letter', r.id, 'to', r.recipient);
    } catch (e) {
      console.log('Could not send', r.id, e.message);
      await one(env, "UPDATE letters SET status='failed',error=? WHERE id=?", [String(e.message).slice(0, 500), r.id]);
    }
  }
  return sent;
}

/* ---------- The API ---------- */
async function handle(path, d, auth, env, ctx) {
  await ready(env);
  let owner = null;
  if (auth) { const s = await one(env, 'SELECT email FROM sessions WHERE token=?', [auth]); owner = s.rows[0]?.email || null; }

  if (path === '/api/register' || path === '/api/login') {
    const e = String(d.email || '').trim().toLowerCase(), p = String(d.password || '');
    need(e.includes('@') && p.length >= 8, 'Valid email and 8 character password required');
    const u = (await one(env, 'SELECT pw FROM users WHERE email=?', [e])).rows[0];
    const legacy = u && !String(u.pw).startsWith('v2$');
    if (path === '/api/register') {
      if (u && legacy) {
        /* An account from the old server whose password can't be checked here. It may be replaced only if it has no letters. */
        const n = (await one(env, 'SELECT COUNT(*) AS n FROM letters WHERE owner=?', [e])).rows[0].n;
        need(!n, 'This account was made before Dearloom moved servers. Ask the site owner to reset it.', 409);
      } else need(!u, 'Account already exists. Sign in instead.', 409);
      const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
      await one(env, 'INSERT OR REPLACE INTO users VALUES (?,?)', [e, `v2$${PW_ITER}$${salt}$${await pwHash(p, salt, PW_ITER, env.PEPPER)}`]);
    } else {
      need(u, 'Invalid login');
      need(!legacy, 'This account was made before Dearloom moved servers. Please create it again with the same email.');
      const [, iter, salt, h] = String(u.pw).split('$');
      need(same(h, await pwHash(p, salt, Number(iter), env.PEPPER)), 'Invalid login');
    }
    const t = token(); await one(env, 'INSERT INTO sessions VALUES (?,?)', [t, e]);
    return json({token: t, email: e});
  }
  /* Forgotten password: email a one-time link that works for 30 minutes.
     The answer is the same whether or not the email has an account, so
     nobody can use this to find out who has one. Only a hash of the link's
     code is stored, so the database alone can't be used to reset anyone. */
  if (path === '/api/forgot') {
    const e = String(d.email || '').trim().toLowerCase();
    need(e.includes('@') && e.length < 200, 'Enter the email you signed up with.');
    const done = json({ok: true});
    need(!mailReady(env), 'Email isn’t set up on this site yet, so a reset link can’t be sent.', 503);
    const u = (await one(env, 'SELECT email FROM users WHERE email=?', [e])).rows[0]; if (!u) return done;
    const recent = (await one(env, 'SELECT COUNT(*) AS n, MAX(at) AS last FROM resets WHERE email=? AND at>?', [e, now() - 3600])).rows[0];
    if (recent.n >= 3 || now() - (recent.last || 0) < 60) return done;
    const base = pub(env);
    const code = token(32), h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));
    await one(env, 'INSERT INTO resets(hash,email,at,exp) VALUES (?,?,?,?)', [h, e, now(), now() + 1800]);
    const link = `${base}/?reset=${code}`;
    const html = `<div style="background:#f6eedf;padding:32px 16px;font-family:Georgia,serif;color:#2a1d12"><div style="max-width:480px;margin:auto;background:#fffaf0;border:1px solid #e3d3b4;border-radius:4px;padding:32px">
      <p style="margin:0 0 6px;font:12px/1 'Courier New',monospace;letter-spacing:.18em;text-transform:uppercase;color:#8a6a48">Dearloom</p>
      <h1 style="margin:0 0 16px;font:400 26px Georgia,serif">Choose a new password</h1>
      <p style="font-size:16px;line-height:1.6">Someone (hopefully you) asked to reset the password for <b>${e.replace(/[<>&"]/g, '')}</b>. This link works once, for the next 30 minutes.</p>
      <p style="margin:24px 0"><a href="${link}" style="display:inline-block;background:#8e2f3c;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-size:16px">Choose a new password</a></p>
      <p style="font-size:14px;line-height:1.6;color:#6b5640">If you didn’t ask for this, you can ignore this email. Your password stays the same.</p></div></div>`;
    const text = `Choose a new password for your Dearloom account (${e}).\n\nThis link works once, for the next 30 minutes:\n${link}\n\nIf you didn't ask for this, ignore this email. Your password stays the same.`;
    ctx.waitUntil(sendMail(env, e, 'Reset your Dearloom password', html, text, 'Dearloom').catch(err => console.log('Reset mail failed', err.message)));
    return done;
  }
  if (path === '/api/reset') {
    const code = String(d.token || ''), p = String(d.password || '');
    need(p.length >= 8, 'Choose a password with at least 8 characters.');
    need(/^[\w-]{20,100}$/.test(code), 'This reset link isn’t valid. Ask for a new one.');
    const h = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));
    const r = (await one(env, 'SELECT email,exp,used FROM resets WHERE hash=?', [h])).rows[0];
    need(r && !r.used, 'This reset link has already been used or isn’t valid. Ask for a new one.');
    need(r.exp > now(), 'This reset link has expired. Ask for a new one.');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    await one(env, 'UPDATE users SET pw=? WHERE email=?', [`v2$${PW_ITER}$${salt}$${await pwHash(p, salt, PW_ITER, env.PEPPER)}`, r.email]);
    await one(env, 'UPDATE resets SET used=1 WHERE email=?', [r.email]);
    await one(env, 'DELETE FROM sessions WHERE email=?', [r.email]);
    const t = token(); await one(env, 'INSERT INTO sessions VALUES (?,?)', [t, r.email]);
    return json({token: t, email: r.email});
  }
  if (path === '/api/open' || path === '/api/reply') {
    const r = (await one(env, 'SELECT id,owner,status,due,meta,data FROM letters WHERE id=?', [String(d.id || '')])).rows[0];
    need(r && ['published', 'sent', 'scheduled', 'sending', 'failed'].includes(r.status), 'Letter unavailable');
    need(r.due <= now(), 'This letter is still sealed');
    const m = await metaFor(env, r);
    need(!m.pin || same(m.pin, String(d.pin ?? '')), 'Incorrect access code');
    need(!m.expires || !(Date.parse(m.expires) <= Date.now()), 'Letter expired');
    if (path === '/api/reply') { await one(env, 'INSERT INTO replies(letter,body) VALUES (?,?)', [r.id, String(d.body || '').slice(0, 10000)]); return json({ok: true}); }
    if (path === '/api/open' && r.owner !== owner) ctx.waitUntil(one(env, 'UPDATE letters SET opened_at=COALESCE(opened_at,?),opens=COALESCE(opens,0)+1 WHERE id=?', [now(), r.id]).catch(() => {}));
    if (!m.pin) return raw(r.data);
    const data = JSON.parse(r.data); delete data.pin; return json(data);
  }
  if (path === '/api/emailpreview') {
    need(d.data && typeof d.data === 'object', 'Invalid letter');
    const m = metaOf(d.data), {html, subject, pre, fromName} = renderEmail(m, (pub(env) || 'http://localhost:8787') + '/letter.html?preview=1', owner || 'you@example.com', '/email-art/' + sceneOf(m) + '.jpg');
    return json({html, subject, preheader: pre, from: fromName});
  }
  need(owner, 'Please sign in again.', 401);
  if (path === '/api/logout') { await one(env, 'DELETE FROM sessions WHERE token=?', [auth]); return json({ok: true}); }
  if (path === '/api/list') {
    const {rows} = await one(env, 'SELECT id,owner,data,recipient,due,status,error,repeat_days,sent_at,opened_at,opens,mail_id FROM letters WHERE owner=? ORDER BY due DESC', [owner]);
    return raw('[' + rows.map(r => JSON.stringify({...r, data: undefined}).slice(0, -1) + (Object.keys(r).length > 1 ? ',' : '') + '"data":' + JSON.stringify(r.data) + '}').join(',') + ']');
  }
  if (path === '/api/save') {
    need(d.data && typeof d.data === 'object', 'Bad letter');
    const body = JSON.stringify(d.data); need(body.length < 40e6, 'This letter is too large to save (try smaller photos).');
    const meta = JSON.stringify(metaOf(d.data)), ident = String(d.id || token(24));
    const old = (await one(env, 'SELECT owner,status FROM letters WHERE id=?', [ident])).rows[0];
    need(!old || old.owner === owner, 'Forbidden', 403);
    let status;
    if (d.autosave && old) { await one(env, 'UPDATE letters SET data=?,meta=? WHERE id=?', [body, meta, ident]); status = old.status; }
    else {
      status = d.status || 'draft'; need(['draft', 'published', 'scheduled'].includes(status), 'Bad status');
      const recipient = String(d.recipient || ''); need(status !== 'scheduled' || recipient.includes('@'), 'Recipient required');
      const due = Number.isFinite(Number(d.due)) ? Number(d.due) : now();
      await one(env, 'INSERT OR REPLACE INTO letters(id,owner,data,recipient,due,status,error,repeat_days,meta) VALUES (?,?,?,?,?,?,?,?,?)', [ident, owner, body, recipient, due, status, '', Math.max(0, parseInt(d.repeat || 0, 10) || 0), meta]);
    }
    /* An automatic save point every ten minutes of changes, keeping the newest 40. */
    const last = (await one(env, 'SELECT at, data=? AS same FROM versions WHERE letter=? ORDER BY at DESC LIMIT 1', [body, ident])).rows[0];
    if (!last || (now() - last.at > 600 && !last.same)) {
      await sql(env, [['INSERT INTO versions(letter,at,label,auto,data) VALUES (?,?,?,?,?)', [ident, now(), 'Automatic save point', 1, body]], ['DELETE FROM versions WHERE letter=? AND auto=1 AND id NOT IN (SELECT id FROM versions WHERE letter=? AND auto=1 ORDER BY at DESC LIMIT 40)', [ident, ident]]]);
    }
    if (status === 'scheduled' && !d.autosave) ctx.waitUntil(sweep(env).catch(e => console.log('Sweep error', e.message)));
    return json({id: ident, status, url: pub(env) ? pub(env) + '/letter.html?letter=' + ident : null});
  }
  if (['/api/versions', '/api/version', '/api/savepoint', '/api/deleteversion'].includes(path)) {
    const ident = String(d.id || ''), r = (await one(env, 'SELECT owner FROM letters WHERE id=?', [ident])).rows[0];
    need(r && r.owner === owner, 'Save this letter to your account first');
    if (path === '/api/versions') return json((await one(env, 'SELECT id,at,label,auto,length(data) AS size FROM versions WHERE letter=? ORDER BY at DESC', [ident])).rows);
    if (path === '/api/version') { const v = (await one(env, 'SELECT data FROM versions WHERE letter=? AND id=?', [ident, parseInt(d.version || 0, 10)])).rows[0]; need(v, 'Save point not found'); return raw(v.data); }
    if (path === '/api/deleteversion') { await one(env, 'DELETE FROM versions WHERE letter=? AND id=?', [ident, parseInt(d.version || 0, 10)]); return json({ok: true}); }
    const label = String(d.label || 'Save point').slice(0, 80);
    if (d.data && typeof d.data === 'object') await one(env, 'INSERT INTO versions(letter,at,label,auto,data) VALUES (?,?,?,?,?)', [ident, now(), label, 0, JSON.stringify(d.data)]);
    else await one(env, 'INSERT INTO versions(letter,at,label,auto,data) SELECT ?,?,?,0,data FROM letters WHERE id=?', [ident, now(), label, ident]);
    return json({ok: true});
  }
  if (path === '/api/status') {
    const r = (await one(env, 'SELECT id,status,due,recipient,error,repeat_days,sent_at,opened_at,opens,mail_id FROM letters WHERE id=? AND owner=?', [String(d.id || ''), owner])).rows[0];
    need(r, 'Letter not found', 404);
    let mail = '';
    if (r.mail_id && String(r.mail_id).startsWith('mj:') && env.MAILJET_API_KEY) {
      try {
        const q = await fetch('https://api.mailjet.com/v3/REST/message/' + String(r.mail_id).slice(3), {headers: {Authorization: 'Basic ' + btoa(env.MAILJET_API_KEY.trim() + ':' + env.MAILJET_SECRET_KEY.trim())}});
        if (q.ok) mail = String((await q.json()).Data?.[0]?.Status || '');
      } catch (e) {}
    }
    return json({...r, mail_id: undefined, mail});
  }
  if (path === '/api/delete') {
    const ident = String(d.id || ''), r = (await one(env, 'SELECT id FROM letters WHERE id=? AND owner=?', [ident, owner])).rows[0];
    need(r, 'Letter not found', 404);
    await sql(env, [['DELETE FROM versions WHERE letter=?', [ident]], ['DELETE FROM replies WHERE letter=?', [ident]], ['DELETE FROM letters WHERE id=? AND owner=?', [ident, owner]]]);
    /* Photos no other letter of yours uses are removed too. */
    ctx.waitUntil((async () => {
      const left = (await one(env, 'SELECT data FROM letters WHERE owner=?', [owner])).rows.map(x => x.data).join(' ');
      const mine = (await one(env, 'SELECT DISTINCT hash FROM media WHERE owner=?', [owner])).rows.map(x => x.hash);
      const unused = mine.filter(h => !left.includes(h));
      for (let i = 0; i < unused.length; i += 20) { const part = unused.slice(i, i + 20); await one(env, `DELETE FROM media WHERE owner=? AND hash IN (${part.map(() => '?').join(',')})`, [owner, ...part]); }
    })().catch(e => console.log('Media clean-up', e.message)));
    return json({ok: true});
  }
  if (path === '/api/duplicate') {
    const r = (await one(env, 'SELECT data,meta FROM letters WHERE id=? AND owner=?', [String(d.id || ''), owner])).rows[0];
    need(r, 'Letter not found', 404);
    const ident = token(24);
    await one(env, "INSERT INTO letters(id,owner,data,recipient,due,status,error,repeat_days,meta) VALUES (?,?,?,'',?,'draft','',0,?)", [ident, owner, r.data, now(), r.meta]);
    return json({id: ident});
  }
  if (path === '/api/delete') {
    const ident = String(d.id || '');
    need((await one(env, 'SELECT id FROM letters WHERE id=? AND owner=?', [ident, owner])).rows[0], 'Letter not found', 404);
    await sql(env, [['DELETE FROM versions WHERE letter=?', [ident]], ['DELETE FROM replies WHERE letter=?', [ident]], ['DELETE FROM letters WHERE id=? AND owner=?', [ident, owner]]]);
    return json({ok: true});
  }
  if (path === '/api/delete') {
    const ident = String(d.id || '');
    need((await one(env, 'SELECT id FROM letters WHERE id=? AND owner=?', [ident, owner])).rows[0], 'Letter not found', 404);
    await sql(env, [['DELETE FROM versions WHERE letter=?', [ident]], ['DELETE FROM replies WHERE letter=?', [ident]], ['DELETE FROM letters WHERE id=? AND owner=?', [ident, owner]]]);
    return json({ok: true});
  }
  if (['/api/cancel', '/api/retry', '/api/replies'].includes(path)) {
    const ident = String(d.id || '');
    need((await one(env, 'SELECT id FROM letters WHERE id=? AND owner=?', [ident, owner])).rows[0], 'Forbidden', 403);
    if (path === '/api/replies') return json((await one(env, 'SELECT body FROM replies WHERE letter=?', [ident])).rows);
    await one(env, 'UPDATE letters SET status=?,error=? WHERE id=?', [path === '/api/cancel' ? 'draft' : 'scheduled', '', ident]);
    if (path === '/api/retry') ctx.waitUntil(sweep(env).catch(e => console.log('Sweep error', e.message)));
    return json({ok: true});
  }
  if (path === '/api/ai') return ai(d, env);
  throw new Fail('Unknown endpoint', 404);
}

async function ai(d, env) {
  need(d.consent === true, 'Consent required');
  const key = (env.GROQ_API_KEY || '').trim();
  if (!key || key === 'your_key_here') return json({error: 'Add GROQ_API_KEY in your Cloudflare settings to use AI writing help'}, 503);
  const journey = d.mode === 'journey';
  let system = 'You are a thoughtful personal letter assistant. Preserve the writer’s voice. Never invent specific shared memories; use editable placeholders for missing details.';
  if (d.mode === 'chat') system += ' Act as a conversational creative partner inside a scrapbook editor. Ask one specific question at a time, respond to the writer’s answers, and suggest concrete scene ideas. Keep replies short. Do not claim to edit the canvas. When asked for text, provide a ready-to-use draft.';
  /* v18 · The quiet helper. It never writes the letter; it nudges and polishes. */
  const lang = ' Always reply in the same language and script the writer uses: English, Urdu (Nastaliq/Arabic script) or Roman Urdu (Urdu written in English letters). Never translate.';
  if (d.mode === 'ideas') system += ' Give 5 short, specific, gentle questions or prompts (max 14 words each) that would help the writer find what to say on this page of their letter. Draw on the context given. Do not write the letter. Return only JSON: {"ideas":["...", "..."]}.' + lang;
  if (d.mode === 'polish') {
    const how = {fix: 'Fix spelling, grammar and punctuation only. Change nothing else.', warmer: 'Make it a little warmer and more tender, keeping every fact and the writer\'s own phrasing where possible.', shorter: 'Make it shorter and clearer, keeping the meaning and the writer\'s voice.', poetic: 'Make it gently more poetic and vivid, without adding any new facts, names or memories.'}[d.style] || 'Fix spelling and grammar only.';
    system += ' You polish the writer\'s own words. ' + how + ' Keep paragraph breaks. Never add new memories, names, places or claims. Return only the revised text, with no preface or quotes.' + lang;
  }
  if (d.mode === 'recommend') system += ' Suggest 4 chapter questions for this letter (each max 12 words, warm and specific to the occasion, tone and relationship), each with a one-line reason (max 14 words). Return only JSON: {"questions":[{"q":"...","why":"..."}]}.' + lang;
  const wantsJson = ['ideas', 'recommend'].includes(d.mode);
  if (journey) system += ' Return only a JSON object with title, intro, ending, and scenes (3 to 8 objects, each with title, body, secret strings). Follow the requested number of scenes. Build a coherent emotional arc, distinct chapters, short vivid prose, and a meaningful final letter. Use bracketed placeholders for missing facts and photo suggestions. Avoid generic filler and fabricated events.';
  const payload = {model: env.GROQ_MODEL || 'openai/gpt-oss-20b', messages: [{role: 'system', content: system}, {role: 'user', content: String(d.prompt || '').slice(0, 12000)}], max_completion_tokens: 8192};
  if (payload.model.includes('gpt-oss')) payload.reasoning_effort = 'low';
  if (journey || wantsJson) payload.response_format = {type: 'json_object'};
  if (['ideas', 'polish', 'recommend'].includes(d.mode)) payload.max_completion_tokens = 2048;
  let result;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + key, 'User-Agent': 'Dearloom/1.0 (Workers)'}, body: JSON.stringify(payload)});
    const t = await r.text();
    if (!r.ok) return json({error: `Groq HTTP ${r.status} | model=${payload.model} | response: ${t.replaceAll(key, '[REDACTED]').slice(0, 4000)}`}, r.status === 429 ? 429 : 502);
    result = JSON.parse(t).choices[0].message.content;
  } catch (e) { return json({error: 'Groq ' + String(e.message).replaceAll(key, '[REDACTED]')}, 502); }
  if (wantsJson) { try { const j = JSON.parse(result), s = v => String(v ?? '').slice(0, 300);
    if (d.mode === 'ideas') return json({ideas: (j.ideas || []).slice(0, 6).map(s)});
    return json({questions: (j.questions || []).slice(0, 5).map(x => ({q: s(x.q), why: s(x.why)}))}); } catch (e) { return json({error: 'The helper sent something unexpected. Try again.'}, 502); } }
  if (!journey) return json({text: result});
  try {
    const j = JSON.parse(result); need(j && Array.isArray(j.scenes) && j.scenes.length >= 1 && j.scenes.length <= 8, 'bad shape');
    const s = v => String(v ?? '').slice(0, 10000);
    return json({journey: {title: s(j.title), intro: s(j.intro), ending: s(j.ending), scenes: j.scenes.map(x => ({title: s(x.title), body: s(x.body), secret: s(x.secret)}))}});
  } catch (e) { return json({error: 'Journey parsing failed: ' + e.message}, 502); }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    if (path.startsWith('/api/') && !env.PUBLIC_URL && !ORIGIN) ctx.waitUntil(rememberOrigin(env, url));
    try {
      if (request.method === 'GET' && (path === '/api/health' || path === '/api/tick')) {
        if (path === '/api/tick' && env.TICK_KEY && !same(url.searchParams.get('key') || '', env.TICK_KEY)) return json({error: 'Forbidden'}, 403);
        let database = 'turso', sent = 0;
        try { await ready(env); await rememberOrigin(env, url); await loadOrigin(env); if (path === '/api/tick') sent = await sweep(env); } catch (e) { database = 'not connected: ' + e.message; }
        return json({ok: true, sent, database, email: mailReady(env) || 'ready', host: 'cloudflare'});
      }
      const mm = path.match(/^\/api\/m\/([a-f0-9]{64})\/(\d{1,3})$/);
      if (mm && request.method === 'GET') {
        await ready(env);
        const r = (await one(env, 'SELECT data FROM media WHERE hash=? AND n=?', [mm[1], +mm[2]])).rows[0];
        if (!r) return json({error: 'Not found'}, 404);
        return new Response(r.data, {headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff'}});
      }
      const mu = path.match(/^\/api\/media\/([a-f0-9]{64})\/(\d{1,3})\/(\d{1,3})$/);
      if (mu && request.method === 'POST') {
        await ready(env);
        const auth = request.headers.get('Authorization') || '', s = auth && (await one(env, 'SELECT email FROM sessions WHERE token=?', [auth])).rows[0];
        need(s, 'Please sign in again.', 401);
        const n = +mu[2], total = +mu[3]; need(total >= 1 && total <= 200 && n < total, 'Bad piece');
        const body = await request.text(); need(body.length <= 600000, 'Piece too large', 413);
        need(n > 0 || /^data:(image|audio|video)\/[\w.+-]+;base64,/.test(body), 'Only photos, audio and video');
        await one(env, 'INSERT OR IGNORE INTO media(hash,n,total,owner,data) VALUES (?,?,?,?,?)', [mu[1], n, total, s.email, body]);
        return json({ok: true});
      }
      const mh = path.match(/^\/api\/media\/([a-f0-9]{64})$/);
      if (mh && request.method === 'GET') { await ready(env); const r = (await one(env, 'SELECT COUNT(*) AS c, MAX(total) AS t FROM media WHERE hash=?', [mh[1]])).rows[0]; return json({have: r.c, total: r.t || 0}); }
      if (path.startsWith('/api/')) {
        need(request.method === 'POST', 'Use POST', 405);
        const len = Number(request.headers.get('Content-Length') || 0); need(len <= 25e6, 'Request too large', 413);
        let d; try { d = await request.json(); } catch (e) { throw new Fail('Invalid request'); }
        need(d && typeof d === 'object', 'Invalid request');
        return await handle(path, d, request.headers.get('Authorization') || '', env, ctx);
      }
      /* Anything else is a website file; Cloudflare serves those before this Worker runs. */
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return json({error: 'Not found'}, 404);
    } catch (e) {
      if (e instanceof Fail) return json({error: e.message}, e.status);
      console.log('Server error', e && e.stack || e);
      return json({error: 'Server error. Please try again.'}, 500);
    }
  },
  /* The Cron Trigger: runs every few minutes, whether or not anyone is on the site. */
  async scheduled(event, env, ctx) { ctx.waitUntil(sweep(env).catch(e => console.log('Sweep error', e.message))); }
};
