/* ==================================================================
   Dearloom (v13) · Keeping your letter safe
   1. Auto-save to your account a moment after every change.
   2. Save points: automatic ones every ten minutes of writing, plus
      named ones you make yourself. Look at or restore any of them.
   3. Downloads with no account: a playable letter file (one .html that
      opens in any browser, music and all) and a PDF.
   ================================================================== */

const KP = {t: null, busy: false, again: false, retry: null, tries: 0};
/* The account copy's id travels inside the draft, so a new letter can never overwrite an old one. */
if (draft && draft._sid && !id) id = draft._sid;

function kpStatus(t, cls) { const s = document.querySelector('#st-status'); if (!s) return; s.textContent = t; s.dataset.state = cls || ''; }
stSaved = function (msg) {
  save(); kpStatus(msg || 'Saving…', 'busy'); clearTimeout(ST.saveT);
  if (!session) { try { localStorage.setItem('unfoldDirty', '1'); } catch (e) {} ST.saveT = setTimeout(() => kpStatus('Saved on this device'), 450); return; }
  kpQueue();
};
function kpQueue(delay = 1400) {
  if (!session) return;
  try { localStorage.setItem('unfoldDirty', '1'); } catch (e) {}
  clearTimeout(KP.t); KP.t = setTimeout(kpPush, delay);
}
async function kpPush() {
  if (!session) return;
  if (KP.busy) { KP.again = true; return KP.busyRun; }
  let fin; KP.busyRun = new Promise(r => { fin = r; }); try { return await kpPushOnce(); } finally { fin(); }
}
async function kpPushOnce() {
  if (!draft || draft._idb) return;
  KP.busy = true; kpStatus('Saving to your account…', 'busy');
  try {
    const r = await api('save', {id: draft._sid || null, data: draft, autosave: true});
    if (draft._sid !== r.id) { draft._sid = r.id; save(); }
    id = r.id; KP.tries = 0; KP.err = '';
    try { localStorage.removeItem('unfoldDirty'); } catch (e) {}
    kpStatus('Saved to your account', 'ok');
  } catch (e) {
    if (/Forbidden/.test(e.message) && draft._sid) { delete draft._sid; id = null; save(); KP.busy = false; return kpPush(); }
    KP.err = e.message;
    if (!session) { kpStatus('Saved on this device'); }
    else { KP.tries++; kpStatus('Saved on this device · retrying…', 'warn'); clearTimeout(KP.retry); KP.retry = setTimeout(kpPush, Math.min(60000, 5000 * KP.tries)); }
  } finally {
    KP.busy = false;
    if (KP.again) { KP.again = false; kpPush(); }
  }
}
/* Seal & send and the library keep the id in step too. */
{ const p0 = persist; persist = async function (status, extra = {}) { id = draft._sid || id; const r = await p0(status, extra); if (r?.id) { draft._sid = r.id; save(); try { localStorage.removeItem('unfoldDirty'); } catch (e) {} } return r; }; }
{ const e0 = edit; edit = function (i) { e0(i); draft._sid = rows[i].id; id = rows[i].id; save(); }; }
/* Signed in with unsynced changes from last time? Send them up. */
setTimeout(() => { try { if (session && localStorage.getItem('unfoldDirty') === '1' && !readerRoute) kpPush(); } catch (e) {} }, 800);
/* Signing in from the studio's sign-in links: keep the letter you were writing. */
{ const l0 = login; login = async function (mode) { await l0(mode); if (session && draft && (draft._sid || localStorage.getItem('unfoldDirty') === '1')) kpQueue(200); }; }
{ const r0 = askResult; askResult = function (fresh) { r0(fresh); kpQueue(300); }; }

/* ---------- Modal shell ---------- */
function kpModal(title, kicker, body) {
  kpClose();
  document.body.insertAdjacentHTML('beforeend', `<div class="sp-modal kp-modal" onclick="if(event.target===this)kpClose()"><div class="sp-box kp-box" role="dialog" aria-modal="true" aria-labelledby="kp-title"><div class="sp-head"><div><div class="eyebrow">${kicker}</div><h3 id="kp-title">${title}</h3></div><button class="sp-x" onclick="kpClose()" aria-label="Close">✕</button></div><div class="kp-body">${body}</div></div></div>`);
  document.querySelector('.kp-box button, .kp-box input')?.focus();
}
function kpClose() { document.querySelector('.kp-modal')?.remove(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.kp-modal')) kpClose(); });

/* ---------- Save points ---------- */
function kpAgo(t) {
  const s = Date.now() / 1000 - t;
  if (s < 60) return 'just now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; if (s < 86400) return Math.round(s / 3600) + ' h ago';
  return new Date(t * 1000).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
}
async function kpVersions() {
  if (!session) return kpModal('Save points', 'Your letter’s history', `<p class="kp-lead">Sign in and Dearloom keeps your letter in your account as you write, with save points you can go back to any time.</p><p class="kp-lead small">Right now it’s saved on this device only.</p><div class="kp-actions"><button class="primary" onclick="kpClose();auth()">Sign in or create an account</button></div>`);
  kpModal('Save points', 'Your letter’s history', `<p class="kp-lead">Loading…</p>`);
  try {
    clearTimeout(KP.t); await kpPush();
    if (!draft._sid) throw Error('Could not reach your account just now. Try again in a moment.');
    const list = await api('versions', {id: draft._sid});
    KP.list = list;
    const body = `<div class="kp-make"><input id="kp-label" maxlength="80" placeholder="Name this moment, e.g. Before I changed the ending" onkeydown="if(event.key==='Enter')kpMake()"><button class="primary" onclick="kpMake()">Make a save point</button></div>
      <p class="kp-lead small">Dearloom also keeps an automatic save point every ten minutes or so while you write.</p>
      <ol class="kp-list">${list.map((v, i) => `<li class="${v.auto ? 'auto' : 'own'}"><div><b>${esc(v.label)}</b><small>${esc(kpAgo(v.at))} · ${Math.max(1, Math.round(v.size / 1024))} KB</small></div><div class="kp-row"><button onclick="kpLook(${i})">Look</button><button onclick="kpRestore(${i})">Restore</button>${v.auto ? '' : `<button class="kp-del" onclick="kpDelete(${i})" aria-label="Delete save point ${esc(v.label)}">✕</button>`}</div></li>`).join('') || '<li class="empty">No save points yet. Make the first one above.</li>'}</ol>`;
    const kb = document.querySelector('.kp-body'); if (kb) kb.innerHTML = body;
  } catch (e) { const kb = document.querySelector('.kp-body'); if (kb) kb.innerHTML = `<p class="kp-lead">${esc(e.message)}</p>`; }
}
async function kpMake() {
  const label = document.querySelector('#kp-label')?.value.trim() || 'Save point';
  try { await kpPush(); await api('savepoint', {id: draft._sid, label, data: draft}); notice('Save point made.'); kpVersions(); } catch (e) { notice(e.message); }
}
async function kpLook(i) {
  const v = KP.list[i]; try { const d = await api('version', {id: draft._sid, version: v.id}); kpClose(); jrPreviewFrom(d, () => { studio(); kpVersions(); }); } catch (e) { notice(e.message); }
}
async function kpRestore(i) {
  const v = KP.list[i];
  if (!confirm(`Go back to “${v.label}” (${kpAgo(v.at)})?\n\nYour letter as it is now is kept as a save point first, so nothing is lost.`)) return;
  try {
    await api('savepoint', {id: draft._sid, label: 'Before restoring ' + kpAgo(v.at), data: draft});
    const d = await api('version', {id: draft._sid, version: v.id}), sid = draft._sid;
    checkpoint(); draft = {...d, _sid: sid}; idx = 0; studioTab = 'opening'; save(); kpClose(); studio(); stSaved(); notice('Restored. Press Undo if you change your mind.');
  } catch (e) { notice(e.message); }
}
async function kpDelete(i) { const v = KP.list[i]; if (!confirm(`Delete the save point “${v.label}”? This can’t be undone.`)) return; try { await api('deleteversion', {id: draft._sid, version: v.id}); kpVersions(); } catch (e) { notice(e.message); } }

/* ---------- Keep a copy (no account needed) ---------- */
const kpSrc = () => KP.src || draft;
const kpSlug = () => (kpSrc().title || 'letter').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'letter';
function kpDownloads(d) {
  KP.src = d || draft;
  kpModal('Keep a copy', 'No account needed', `<div class="kp-choices">
    <button class="kp-choice" onclick="kpPlayable()"><span class="kp-ic" aria-hidden="true">✉</span><b>Playable letter</b><small>One file that opens in any web browser, exactly like the real thing: the openings, effects, music and every page. Send it, put it on a USB stick, keep it forever.</small><i>Download .html</i></button>
    <button class="kp-choice" onclick="kpClose();kpPDF()"><span class="kp-ic" aria-hidden="true">▤</span><b>PDF to print</b><small>Every page laid out on paper, with photos, your signature and hidden notes. In the print window, choose “Save as PDF”.</small><i>Make the PDF</i></button>
  </div><p class="kp-lead small" id="kp-msg" role="status"></p>`);
}
function kpOffer(sel) {
  const host = document.querySelector(sel); if (!host || host.querySelector('.kp-offer')) return;
  host.insertAdjacentHTML('beforeend', `<button class="big kp-offer" onclick="kpDownloads()">⤓ Keep a copy</button>`);
}
async function kpPlayable() {
  const msg = document.querySelector('#kp-msg'); if (msg) msg.textContent = 'Binding your letter into one file…';
  try {
    const get = async u => { let last; for (let k = 0; k < 4; k++) { try { const r = await fetch(u, {cache: k ? 'reload' : 'no-cache'}); if (r.ok) return r.text(); last = Error('Could not read ' + u + ' (' + r.status + ')'); } catch (e) { last = Error('Could not reach ' + u + '. Check your connection and try again.'); } await new Promise(r => setTimeout(r, 600 * (k + 1))); } throw last; };
    const getAll = async list => { const out = []; for (let i = 0; i < list.length; i += 6) { out.push(...await Promise.all(list.slice(i, i + 6).map(get))); if (msg) msg.textContent = `Binding your letter into one file… ${Math.min(100, Math.round((i + 6) / list.length * 100))}%`; } return out; };
    let html = await get('/letter.html');
    const css = [...html.matchAll(/<link rel="stylesheet" href="(\/css\/[\w.-]+\.css(?:\?v=\w+)?)">/g)].map(m => m[1]);
    const js = [...html.matchAll(/<script src="(\/js\/[\w.-]+\.js(?:\?v=\w+)?)"><\/script>/g)].map(m => m[1]);
    const cssText = await getAll(css), jsText = await getAll(js);
    css.forEach((f, i) => { html = html.replace(`<link rel="stylesheet" href="${f}">`, () => `<style>/* ${f} */\n${cssText[i]}</style>`); });
    const data = {...kpSrc()}; delete data._sid; delete data.pin;
    const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
    const boot = `<script>window.UNFOLD_EMBED=${JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};<\/script>`;
    html = html.replace(/<script src="\/js\/[\w.-]+\.js(?:\?v=\w+)?"><\/script>/g, '').replace('</body>', () => `${boot}${js.map((f, i) => `<script>/* ${f} */\n${safe(jsText[i])}\n<\/script>`).join('')}</body>`);
    html = html.replace('<nav aria-label="Main">', '<nav aria-label="Main" hidden style="display:none">').replace(/<a class="brand" href="\/"/, '<a class="brand"').replace(/<title>[^<]*<\/title>/, `<title>${esc(kpSrc().title || 'A letter')} · Dearloom</title>`);
    kpSave(new Blob([html], {type: 'text/html'}), kpSlug() + '.html');
    if (msg) msg.textContent = `Downloaded ${kpSlug()}.html (${(html.length / 1048576).toFixed(1)} MB). Double-click it to open.`;
  } catch (e) { if (msg) msg.textContent = 'Sorry, that didn’t work: ' + e.message; }
}
function kpSave(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

/* PDF: a print-ready edition of the letter, then the browser's own Save as PDF. */
function kpPrintMarkup(d) {
  const c = {i: 1}, font = fonts.includes(d.font) ? d.font : 'Georgia', ink = safeColor(d.ink || '#2e231b');
  const canvas = p => { const h = n0(p.height, 125); return `<div class="kp-canvas" style="width:min(100%,${(228 * 100 / h).toFixed(1)}mm)">${jrCanvas(p, c)}</div>`; };
  const media = s => {
    if (s.layout === 'collage' && s.photos?.length) return `<div class="kp-collage n${s.photos.length}">${s.photos.map(p => `<img src="${esc(p)}" alt="">`).join('')}</div>`;
    if (s.media && s.kind === 'image' && /^data:image\//.test(s.media)) return `<img class="kp-photo" src="${esc(s.media)}" alt="">`;
    return '';
  };
  const sig = typeof sigSVG === 'function' && d.signature ? `<div class="kp-sig">${sigSVG(d.signature, ink)}</div>` : '';
  let h = `<section class="kp-page kp-cover"><p class="kp-kicker">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h1>${esc(d.title)}</h1><div class="kp-orn">✳</div>${d.openingCanvas ? canvas(d.openingCanvas) : `<div class="kp-text">${rtOr(d.introHtml, d.intro, c)}</div>`}</section>`;
  d.scenes.forEach((s, i) => {
    h += `<section class="kp-page"><p class="kp-kicker">Chapter ${typeof ROMAN !== 'undefined' ? ROMAN[i] : i + 1}</p>${s.canvas ? canvas(s.canvas) : `<h2>${esc(s.title)}</h2>${media(s)}<div class="kp-text">${rtOr(s.bodyHtml, s.body, c)}</div>`}${s.secret ? `<aside class="kp-secret"><b>A hidden note</b>${esc(s.secret)}</aside>` : ''}</section>`;
  });
  h += `<section class="kp-page kp-end"><p class="kp-kicker">The final letter</p>${d.endingCanvas ? canvas(d.endingCanvas) : `<div class="kp-text">${rtOr(d.endingHtml, d.ending, c)}</div>`}${sig}${d.from ? `<p class="kp-from">${esc(d.from)}</p>` : ''}</section>`;
  return `<div id="kp-print" style="--kp-font:${font};--kp-ink:${ink}">${h}</div>`;
}
function kpPDF(d) {
  d = d || kpSrc();
  document.querySelector('#kp-print')?.remove();
  document.body.insertAdjacentHTML('beforeend', kpPrintMarkup(d));
  const root = document.documentElement, theme = root.dataset.theme; root.classList.add('kp-printing'); root.dataset.theme = 'light';
  const done = () => { root.classList.remove('kp-printing'); root.dataset.theme = theme; document.querySelector('#kp-print')?.remove(); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  const imgs = [...document.querySelectorAll('#kp-print img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }));
  Promise.all(imgs).then(() => setTimeout(() => { if (!KP.noPrint) window.print(); }, 200));
}

/* ---------- Buttons in the studio and on the Seal & send page ---------- */
{ const s0 = studio; studio = function () { s0.apply(this, arguments); const bar = document.querySelector('.st-actions'); if (bar && !bar.querySelector('.kp-btns')) { bar.querySelector('.st-hide-sm')?.remove(); bar.querySelector('.primary')?.insertAdjacentHTML('beforebegin', `<span class="kp-btns"><button class="st-hide-sm" onclick="kpVersions()" title="Save points">◷<span>Save points</span></button><button onclick="kpDownloads()" title="Download a copy">⤓<span>Keep a copy</span></button></span>`); } if (session) kpStatus(localStorage.getItem('unfoldDirty') === '1' ? 'Not yet saved to your account' : 'Saved to your account', localStorage.getItem('unfoldDirty') === '1' ? 'warn' : 'ok'); }; }
{ const d0 = delivery; delivery = function () { d0.apply(this, arguments); const f = document.querySelector('.seal-form'); if (f && !f.querySelector('.kp-seal')) f.insertAdjacentHTML('beforeend', `<section class="seal-step kp-seal"><span class="seal-n" aria-hidden="true">✳</span><div class="seal-body"><h2>Or keep a copy yourself</h2><p class="small">No account needed. Download a file that plays the whole letter, or a PDF to print.</p><div class="kp-actions left"><button onclick="kpPlayableDirect()">✉ Playable letter (.html)</button><button onclick="KP.src=draft;kpPDF()">▤ PDF to print</button></div><p class="small" id="kp-msg" role="status"></p></div></section>`); }; }
function kpPlayableDirect() { KP.src = draft; kpPlayable(); }

/* ---------- A Save button on every screen ---------- */
function kpSaveLabel(el, t, state) { if (!el) return; el.textContent = t; el.dataset.state = state || ''; }
/* The questions: answers are kept on this device; signed in, they are also saved to the account as a draft letter. */
/* One save at a time: a second press waits for the first, so a new letter is never created twice. */
async function askSaveNow(silent) {
  const prev = KP.askRun; let done; KP.askRun = new Promise(r => { done = r; });
  try { await prev; await askSaveOnce(silent); } finally { done(); }
}
async function askSaveOnce(silent) {
  askCollect(); askSave();
  const st = document.querySelector('#desk-save-st');
  if (!session) { if (!silent) { kpSaveLabel(st, 'Saved on this device', 'ok'); notice('Saved on this device. Sign in to keep it in your account too.'); } return; }
  kpSaveLabel(st, 'Saving…', 'busy');
  try {
    const d = askCompose(); d._ask = true;
    const r = await api('save', {id: AS.sid || null, data: d, autosave: true});
    AS.sid = r.id; askSave(); kpSaveLabel(st, 'Saved to your account', 'ok');
  } catch (e) {
    if (/Forbidden/.test(e.message)) { delete AS.sid; askSave(); }
    kpSaveLabel(st, 'Saved on this device', 'warn'); if (!silent) notice('Couldn’t reach your account just now. Your answers are safe on this device.');
  }
}
{ const s0 = askShow; askShow = function (v, dir) { s0(v, dir); if (session && v !== 'intro') { clearTimeout(KP.askT); KP.askT = setTimeout(() => askSaveNow(true), 600); } }; }
/* Studio, Seal & send, and the finished-letter screen. */
async function kpSaveNow(btn) {
  save();
  if (!session) { notice('Saved on this device. Sign in to keep it in your account too.'); kpStatus('Saved on this device', 'ok'); if (btn) { btn.textContent = 'Saved ✓'; setTimeout(() => btn.textContent = 'Save', 1600); } return; }
  clearTimeout(KP.t); if (btn) btn.textContent = 'Saving…';
  try { localStorage.setItem('unfoldDirty', '1'); } catch (e) {}
  await kpPush();
  const ok = !localStorage.getItem('unfoldDirty');
  if (btn) { btn.textContent = ok ? 'Saved ✓' : 'Save'; setTimeout(() => btn.textContent = 'Save', 1600); }
  notice(ok ? 'Saved to your account.' : 'Saved on this device. Your account couldn’t be reached; it will retry.');
}
{ const s1 = studio; studio = function () { s1.apply(this, arguments); const k = document.querySelector('.kp-btns'); if (k && !k.querySelector('.kp-save')) k.insertAdjacentHTML('afterbegin', `<button class="kp-save" onclick="kpSaveNow(this)" title="Save now">Save</button>`); }; }
{ const d1 = delivery; delivery = function () { d1.apply(this, arguments); const h = document.querySelector('.seal-head'); if (h && !h.querySelector('.kp-save')) h.insertAdjacentHTML('beforeend', `<div class="seal-savebar"><button class="kp-save" onclick="kpSaveNow(this)">Save</button><span class="small">${session ? 'Saved to your account as you go.' : 'Saved on this device. Sign in below to keep it in your account.'}</span></div>`); }; }
