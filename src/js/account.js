/* ################################################################
   letters.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 3) · Sending, tracking and loading
   1. Edit the email itself: subject, from-name, message, button text.
   2. A delivery tracker for every letter: Scheduled → Sent →
      Delivered → Opened, with clear errors and Retry.
   3. My letters, rebuilt around that tracker.
   4. Loading: a thin progress bar for anything that talks to the
      server, and a busy state on buttons.
   ================================================================== */

/* ---------- Loading ---------- */
const UI = {n: 0, t: 0};
function uiBusy(on) {
  UI.n = Math.max(0, UI.n + (on ? 1 : -1));
  let bar = document.querySelector('#dl-busy'); if (!bar) { document.body.insertAdjacentHTML('beforeend', '<div id="dl-busy" aria-hidden="true"><i></i></div>'); bar = document.querySelector('#dl-busy'); }
  clearTimeout(UI.t);
  if (UI.n) UI.t = setTimeout(() => bar.classList.add('on'), 220); else { bar.classList.remove('on'); }
}
{ const a0 = api; api = async function (path) { const quiet = path === 'save' && arguments[1]?.autosave; if (!quiet) uiBusy(true); try { return await a0.apply(this, arguments); } finally { if (!quiet) uiBusy(false); } }; }
/* Any button that starts something slow shows it's working. */
async function uiWith(btn, label, fn) { if (!btn) return fn(); const old = btn.innerHTML; btn.disabled = true; btn.classList.add('is-busy'); btn.innerHTML = `<i class="dl-spin" aria-hidden="true"></i> ${label}`; try { return await fn(); } finally { btn.disabled = false; btn.classList.remove('is-busy'); btn.innerHTML = old; } }
function uiSkeleton(n = 3) { return `<div class="dl-skel">${'<div class="dl-skel-card"><i></i><i></i><i></i></div>'.repeat(n)}</div>`; }

/* ---------- The email, editable ---------- */
function emDefaults() {
  const d = draft, n = d.scenes?.length || 0, frm = (d.from || '').trim(), to = (d.to || '').trim();
  return {subject: frm ? `${frm} sealed a letter for you ✉` : to ? `${to}, a letter is waiting for you ✉` : 'A letter is waiting for you ✉', fromName: frm ? `${frm} via Dearloom` : 'Dearloom',
    message: `${frm || 'Someone'} has sealed a little journey for you: ${n} chapter${n === 1 ? '' : 's'} of words and memories, and a final letter at the end. Find a quiet moment and break the seal.`, button: 'Break the seal'};
}
function emSet(k, v) { draft.email = {...(draft.email || {}), [k]: v}; if (!String(v).trim()) delete draft.email[k]; save(); clearTimeout(JR.mt); JR.mt = setTimeout(jrMailPreview, 400); }
function emReset() { delete draft.email; save(); delivery(); }
{
  const d0 = delivery;
  delivery = function () {
    d0.apply(this, arguments);
    const after = [...document.querySelectorAll('.seal-step')].pop(); if (!after || document.querySelector('.em-edit')) return;
    const e = draft.email || {}, D = emDefaults();
    after.insertAdjacentHTML('afterend', `<section class="seal-step em-edit"><span class="seal-n" aria-hidden="true">✉</span><div class="seal-body">
      <h2>The email they receive</h2><p class="small">Leave any box empty to use the suggestion shown in grey. The preview updates as you type.</p>
      <label for="em-subject">Subject line</label><input id="em-subject" maxlength="150" value="${esc(e.subject || '')}" placeholder="${esc(D.subject)}" oninput="emSet('subject',this.value)">
      <label for="em-from">From name</label><input id="em-from" maxlength="60" value="${esc(e.fromName || '')}" placeholder="${esc(D.fromName)}" oninput="emSet('fromName',this.value)">
      <label for="em-msg">Your message above the button</label><textarea id="em-msg" rows="4" maxlength="1200" placeholder="${esc(D.message)}" oninput="emSet('message',this.value)">${esc(e.message || '')}</textarea>
      <label for="em-btn">Button text</label><input id="em-btn" maxlength="40" value="${esc(e.button || '')}" placeholder="${esc(D.button)}" oninput="emSet('button',this.value)">
      ${draft.email ? '<button class="desk-link" onclick="emReset()">Use the suggestions again</button>' : ''}
    </div></section>`);
  };
}

/* ---------- Delivery tracker ---------- */
const TR_STEPS = [['scheduled', 'Scheduled'], ['sent', 'Sent'], ['delivered', 'Delivered'], ['opened', 'Opened']];
const TR_BAD = {bounce: 'The address bounced. Check it’s spelled right.', hardbounced: 'The address doesn’t exist. Check it’s spelled right.', softbounced: 'Their inbox refused it for now (full or busy). Try again later.', blocked: 'Their email provider blocked it. Try another address.', spam: 'It was marked as spam.', unsub: 'They’ve unsubscribed from Dearloom emails.'};
function trState(r) {
  const when = t => t ? new Date(t * 1000).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'}) : '';
  const mail = String(r.mail || '').toLowerCase(), failed = r.status === 'failed', bad = TR_BAD[mail];
  const link = r.status === 'published' && !r.recipient;
  const sent = !!r.sent_at || r.status === 'sent', delivered = sent && ['sent', 'opened', 'clicked'].includes(mail), opened = !!r.opened_at || ['opened', 'clicked'].includes(mail);
  const steps = TR_STEPS.map(([k, n]) => {
    const done = k === 'scheduled' ? true : k === 'sent' ? sent : k === 'delivered' ? delivered || opened : opened;
    const t = k === 'scheduled' ? (r.status === 'scheduled' && !sent ? 'for ' + when(r.due) : when(r.due)) : k === 'sent' ? when(r.sent_at) : k === 'opened' ? (r.opened_at ? when(r.opened_at) + (r.opens > 1 ? ` · ${r.opens} times` : '') : '') : '';
    return {k, n, done, t};
  });
  return {steps, failed, bad, link, error: failed ? (r.error || 'It couldn’t be sent.') : bad || '', waiting: r.status === 'scheduled' && !sent, sending: r.status === 'sending'};
}
function trHTML(r) {
  const s = trState(r);
  if (s.link) return `<div class="tr tr-link"><span>⚭ Shared as a link</span>${r.opened_at ? `<b>Opened ${new Date(r.opened_at * 1000).toLocaleDateString()}</b>` : '<b>Not opened yet</b>'}</div>`;
  return `<ol class="tr ${s.failed || s.bad ? 'bad' : ''}">${s.steps.map(x => `<li class="${x.done ? 'done' : ''}"><i aria-hidden="true">${x.done ? '✓' : ''}</i><b>${x.n}</b><small>${esc(x.t)}</small></li>`).join('')}</ol>
    ${s.error ? `<p class="tr-err">⚠ ${esc(s.error)} <button class="desk-link" onclick="trRetry('${esc(r.id)}',this)">Try again</button></p>` : s.sending ? '<p class="tr-note">Sending now…</p>' : s.waiting ? `<p class="tr-note">Waiting for its date. <button class="desk-link" onclick="trCancel('${esc(r.id)}',this)">Cancel delivery</button></p>` : ''}`;
}
async function trRefresh(lid, box) {
  try { const r = await api('status', {id: lid}); if (box?.isConnected) box.innerHTML = trHTML(r); return r; } catch (e) { if (/Unknown endpoint/i.test(e.message)) return; if (box?.isConnected && !box.querySelector('.tr-err.chk')) box.insertAdjacentHTML('beforeend', `<p class="tr-err chk">Couldn’t check right now: ${esc(e.message)}</p>`); }
}
async function trRetry(lid, btn) { await uiWith(btn, 'Retrying…', async () => { try { await api('retry', {id: lid}); await new Promise(r => setTimeout(r, 2500)); await trRefresh(lid, btn.closest('.tr-box')); } catch (e) { notice(e.message); } }); }
async function trCancel(lid, btn) { if (!confirm('Cancel this delivery? The letter stays in My letters as a draft.')) return; await uiWith(btn, 'Cancelling…', async () => { try { await api('cancel', {id: lid}); library(); } catch (e) { notice(e.message); } }); }
/* Right after sending: watch it go. */
{
  const s0 = sealDone;
  sealDone = function (r, email, due) {
    s0.apply(this, arguments);
    if (SEAL.when === 'link') return;
    document.querySelector('.seal-link')?.insertAdjacentHTML('afterend', `<div class="tr-box tr-live" data-id="${esc(r.id)}">${trHTML({id: r.id, status: 'scheduled', due, recipient: email})}</div><button class="desk-link" onclick="trRefresh('${esc(r.id)}',document.querySelector('.tr-live'))">↻ Check again</button>`);
    let k = 0; const tick = async () => { const box = document.querySelector('.tr-live'); if (!box) return; const st = await trRefresh(r.id, box); k++; if (st && (st.status === 'failed' || (st.sent_at && (st.mail || k > 6)))) return; if (k < 30) setTimeout(tick, k < 6 ? 4000 : 10000); };
    setTimeout(tick, SEAL.when === 'now' ? 2500 : 1500);
  };
}

/* ---------- My letters ---------- */
library = async function () {
  if (!session) { auth(); return notice('Sign in to see your letters.'); }
  stopMusic(); jrExit(); MK.active = false; document.body.classList.remove('mk-mode');
  app.innerHTML = `<section class="lt"><div class="lt-head"><div><p class="lib-kicker">My letters</p><h1 class="lib-h2">Everything you’ve <em>sealed and sent</em></h1></div><button class="primary" onclick="askStart()">＋ New letter</button></div><div id="lt-list">${uiSkeleton(3)}</div><p id="notice" class="notice" role="status"></p></section>`;
  scrollTo(0, 0);
  try { rows = await api('list'); } catch (e) { const L = document.querySelector('#lt-list'); if (L) L.innerHTML = `<p class="tr-err">Couldn’t load your letters: ${esc(e.message)} <button class="desk-link" onclick="library()">Try again</button></p>`; return; }
  const list = document.querySelector('#lt-list'); if (!list) return;
  if (!rows.length) { list.innerHTML = '<div class="lt-empty"><p>No letters yet.</p><button class="primary" onclick="askStart()">Write your first letter</button></div>'; return; }
  const label = {draft: 'Draft', published: 'Shared as a link', scheduled: 'Scheduled', sending: 'Sending', sent: 'Sent', failed: 'Not sent'};
  list.innerHTML = rows.map((r, i) => {
    let d = {}; try { d = JSON.parse(r.data); } catch (e) {}
    const isDraft = r.status === 'draft';
    return `<article class="lt-card st-${esc(r.status)}"><div class="lt-top"><div><h3>${esc(d.title || 'Untitled letter')}</h3><p class="small">${d.to ? 'For ' + esc(d.to) : ''}${r.recipient ? ' · ' + esc(r.recipient) : ''}${r.repeat_days ? ' · repeats every ' + ({365: 'year', 30: 'month', 7: 'week'}[r.repeat_days] || r.repeat_days + ' days') : ''}</p></div><span class="lt-pill">${label[r.status] || esc(r.status)}</span></div>
      ${isDraft ? '<p class="tr-note">Not sent yet.</p>' : `<div class="tr-box" data-id="${esc(r.id)}">${trHTML(r)}</div>`}
      <div class="lt-actions"><button onclick="edit(${i})">✎ Open &amp; edit</button>${isDraft ? '' : `<button onclick="ltCopy('${esc(r.id)}',this)">⧉ Copy link</button><button onclick="trRefresh('${esc(r.id)}',this.closest('.lt-card').querySelector('.tr-box'))">↻ Check delivery</button>`}<button class="lt-del" onclick="ltDelete(${i},this)">🗑 Delete</button></div></article>`;
  }).join('');
  /* Fresh delivery details for letters that have gone out. */
  rows.filter(r => r.sent_at && r.mail_id && !r.opened_at).slice(0, 8).forEach(r => trRefresh(r.id, document.querySelector(`.tr-box[data-id="${CSS.escape(r.id)}"]`)));
};
async function ltCopy(lid, btn) { const u = location.origin + '/letter.html?letter=' + lid; try { await navigator.clipboard.writeText(u); } catch (e) { prompt('Copy this link:', u); } const t = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(() => { btn.textContent = t; }, 1600); }
/* My letters opens a letter with its pictures. */
{ const e0 = edit; edit = async function (i) { uiBusy(true); try { return await e0.apply(this, arguments); } finally { uiBusy(false); } }; }
/* The first screen fades away once everything is ready. */
addEventListener('load', () => setTimeout(() => { const s = document.querySelector('#dl-splash'); if (s) { s.classList.add('gone'); setTimeout(() => s.remove(), 700); } }, 150));

/* Delete a letter for good: the letter, its save points and replies. */
async function ltDelete(i, btn) {
  const r = rows[i]; if (!r) return; let t = 'this letter'; try { t = '“' + (JSON.parse(r.data).title || 'Untitled letter') + '”'; } catch (e) {}
  const warn = ['scheduled', 'sending'].includes(r.status) ? ' It is still waiting to be sent, so it will not be sent.' : r.status === 'sent' || r.status === 'published' ? ' Its link will stop working for anyone you sent it to.' : '';
  if (!confirm(`Delete ${t} permanently?${warn}\n\nThis can’t be undone. Download a copy first (Open & edit → Keep a copy) if you want to keep it.`)) return;
  await uiWith(btn, 'Deleting…', async () => {
    try {
      await api('delete', {id: r.id});
      if (draft?._sid === r.id) { delete draft._sid; id = null; save(); }
      const card = btn.closest('.lt-card'); card.classList.add('gone'); setTimeout(() => library(), 350);
    } catch (e) { notice(/Unknown endpoint/i.test(e.message) ? 'Deleting needs the latest server file (worker.js). Upload it to GitHub and try again.' : e.message); }
  });
}
;
/* ################################################################
   v18.1 · Forgot password
   "Forgot password?" sends a one-time link by email. The link opens
   Dearloom at /?reset=…, where you choose a new password and are signed
   in. The code is removed from the address bar straight away.
   ################################################################ */
function pwForgotHTML(email) {
  return `<div class="panel pw-panel"><h2>Forgot your password?</h2><p class="pw-lead">Enter the email you signed up with. If it has an account, we’ll send a link to choose a new password. It works for 30 minutes.</p>
    <label for="fp-email">Email</label><input id="fp-email" type="email" inputmode="email" autocomplete="email" value="${esc(email || '')}">
    <div class="actions"><button class="primary" id="fp-send" onclick="pwForgotSend(this)">Send reset link</button><button onclick="auth()">Back to sign in</button></div><p id="notice" class="notice" aria-live="polite"></p></div>`;
}
function pwForgot(email) { if (typeof DK !== 'undefined') DK.active = false; app.innerHTML = pwForgotHTML(email ?? document.querySelector('#email,#dk-email')?.value); document.body.classList.remove('dk-on'); scrollTo(0, 0); setTimeout(() => document.querySelector('#fp-email')?.focus(), 50); }
async function pwForgotSend(btn) {
  const email = document.querySelector('#fp-email').value.trim();
  if (!email.includes('@')) return notice('Enter the email you signed up with.');
  btn.disabled = true; btn.textContent = 'Sending…';
  try {
    await api('forgot', {email});
    app.innerHTML = `<div class="panel pw-panel"><h2>Check your email</h2><p class="pw-lead">If <b>${esc(email)}</b> has a Dearloom account, a reset link is on its way. It can take a minute; check spam or promotions too.</p><div class="actions"><button onclick="auth()">Back to sign in</button><button onclick="pwForgot(${esc(JSON.stringify(email))})">Send again</button></div></div>`;
  } catch (e) { btn.disabled = false; btn.textContent = 'Send reset link'; notice(e.message); }
}
function pwResetScreen(code) {
  app.innerHTML = `<div class="panel pw-panel"><h2>Choose a new password</h2><p class="pw-lead">At least 8 characters. You’ll be signed out everywhere else.</p>
    <label for="rp-1">New password</label><input id="rp-1" type="password" autocomplete="new-password" minlength="8">
    <label for="rp-2">Type it again</label><input id="rp-2" type="password" autocomplete="new-password" minlength="8">
    <div class="actions"><button class="primary" id="rp-go">Save new password</button><button onclick="pwForgot('')">Send a new link</button></div><p id="notice" class="notice" aria-live="polite"></p></div>`;
  const go = document.querySelector('#rp-go');
  const run = async () => {
    const a = document.querySelector('#rp-1').value, b = document.querySelector('#rp-2').value;
    if (a.length < 8) return notice('Use at least 8 characters.');
    if (a !== b) return notice('The two passwords don’t match.');
    go.disabled = true; go.textContent = 'Saving…';
    try {
      session = await api('reset', {token: code, password: a}); localStorage.setItem('unfoldSession', JSON.stringify(session)); account();
      app.innerHTML = `<div class="panel pw-panel"><h2>Password changed</h2><p class="pw-lead">You’re signed in as <b>${esc(session.email)}</b>.</p><div class="actions"><button class="primary" onclick="typeof dkBegin==='function'?dkBegin():studio()">Open my writing desk</button><button onclick="home()">Home</button></div></div>`;
    } catch (e) { go.disabled = false; go.textContent = 'Save new password'; notice(e.message); }
  };
  go.onclick = run; document.querySelector('#rp-2').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  setTimeout(() => document.querySelector('#rp-1')?.focus(), 50);
}
/* Add the link to both sign-in forms. */
{ const a0 = auth; auth = function () { const r = a0.apply(this, arguments); const acts = app.querySelector('.panel .actions'); if (!session && acts && !app.querySelector('.pw-forgot')) acts.insertAdjacentHTML('afterend', `<button type="button" class="pw-forgot" onclick="pwForgot()">Forgot password?</button>`); return r; }; }
new MutationObserver(() => { const s = document.querySelector('.dk-signin .dk-row'); if (s && !s.querySelector('.pw-forgot')) s.insertAdjacentHTML('beforeend', `<button type="button" class="dk-link pw-forgot" onclick="pwForgot()">Forgot password?</button>`); }).observe(document.documentElement, {childList: true, subtree: true});
/* Arriving from the email link. */
{ const code = new URLSearchParams(location.search).get('reset');
  if (code && /^[\w-]{20,100}$/.test(code)) { history.replaceState(null, '', location.pathname); const h0 = home; let once = true; home = function () { if (once) { once = false; return pwResetScreen(code); } return h0.apply(this, arguments); }; } }
