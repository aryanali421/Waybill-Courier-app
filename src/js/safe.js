/* ==================================================================
   Dearloom · Fail-safes
   A letter must never end on a blank screen.
   1. Requests: a timeout, friendly messages, and quiet retries for
      read-only calls while a sleeping server wakes up.
   2. Opening a link: a "Opening your letter…" screen straight away,
      retries, and the right message if it really can't be opened.
   3. Reading: if the animated reader fails or draws nothing, the same
      letter is shown as a simple, readable page instead.
   4. Letters are tidied before reading, so odd or old data can't crash it.
   ================================================================== */

const SAFE = {watch: 0, data: null, args: null, fell: false};
const SAFE_RETRY = ['open', 'emailpreview', 'list', 'versions', 'version', 'replies'];

/* ---------- 1. Requests ---------- */
api = async function (path, data = {}) {
  const tries = SAFE_RETRY.includes(path) ? 4 : 1;
  let last;
  for (let k = 0; k < tries; k++) {
    const ctl = window.AbortController ? new AbortController() : null, timer = ctl && setTimeout(() => ctl.abort(), 45000);
    try {
      const r = await fetch('/api/' + path, {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: session?.token || ''}, body: JSON.stringify(data), signal: ctl?.signal});
      let x; try { x = await r.json(); } catch (e) { x = null; }
      if (!x) { const e = Error('Dearloom is waking up. Try again in a moment.'); e.retry = r.status >= 500 || r.status === 0; throw e; }
      if (!r.ok) {
        if (r.status === 401) { session = null; try { localStorage.removeItem('unfoldSession'); } catch (e) {} try { account(); } catch (e) {} }
        const e = Error(x.error || 'Something went wrong. Please try again.'); e.retry = r.status >= 500; throw e;
      }
      return x;
    } catch (e) {
      last = e.name === 'AbortError' ? Object.assign(Error('That took too long. Check your connection and try again.'), {retry: true})
        : e instanceof TypeError ? Object.assign(Error('Couldn’t reach Dearloom. Check your connection and try again.'), {retry: true}) : e;
      if (!last.retry || k === tries - 1) throw last;
      await new Promise(r => setTimeout(r, 1200 * (k + 1)));
    } finally { if (timer) clearTimeout(timer); }
  }
  throw last;
};
/* The header may not exist (inside a downloaded letter): never let that throw. */
{ const a0 = account; account = function () { if (document.querySelector('#account')) return a0(); }; }

/* ---------- 4. Tidy a letter before reading it ---------- */
function safeTidy(d) {
  const s = v => (typeof v === 'string' ? v : v == null ? '' : String(v));
  d = d && typeof d === 'object' ? d : {};
  const out = {...d};
  ['title', 'to', 'from', 'intro', 'ending'].forEach(k => { out[k] = s(d[k]); });
  if (!out.title) out.title = 'A letter for you';
  out.scenes = (Array.isArray(d.scenes) ? d.scenes : []).filter(x => x && typeof x === 'object').map(x => ({...x, title: s(x.title), body: s(x.body), secret: s(x.secret), media: s(x.media), kind: s(x.kind), photos: Array.isArray(x.photos) ? x.photos.filter(p => typeof p === 'string') : []}));
  ['decor', 'occasion', 'tone', 'relation', 'atmos'].forEach(k => { if (d[k] != null && !Array.isArray(d[k])) out[k] = [d[k]].filter(Boolean); });
  return out;
}

/* ---------- 3. The simple letter ---------- */
function safePage(fn) { try { return fn(); } catch (e) { console.warn('Dearloom: skipped part of a page', e); return ''; } }
function safeLetterHTML(d) {
  const c = {i: 0}, txt = (h, t) => safePage(() => rtOr(h, t, c)) || `<p>${esc(t || '')}</p>`;
  const canvas = p => p && Array.isArray(p.items) ? safePage(() => `<div class="safe-canvas">${jrCanvas(p, c)}</div>`) : '';
  const photo = s => {
    if (s.layout === 'collage' && s.photos?.length) return `<div class="safe-photos">${s.photos.filter(p => /^data:image\//.test(p)).map(p => `<img src="${esc(p)}" alt="">`).join('')}</div>`;
    return /^data:image\//.test(s.media || '') ? `<img class="safe-photo" src="${esc(s.media)}" alt="">` : '';
  };
  const sig = safePage(() => (typeof sigOk === 'function' && sigOk(d.signature)) ? `<div class="safe-sig">${sigSVG(d.signature, d.ink || '#2e231b')}</div>` : '');
  let h = `<header class="safe-head"><p class="safe-k">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h1>${esc(d.title)}</h1></header>`;
  h += `<section class="safe-page">${d.openingCanvas ? canvas(d.openingCanvas) : txt(d.introHtml, d.intro)}</section>`;
  d.scenes.forEach((s, i) => {
    h += `<section class="safe-page"><p class="safe-k">Chapter ${i + 1}</p>${s.canvas ? canvas(s.canvas) : `<h2>${esc(s.title)}</h2>${photo(s)}${txt(s.bodyHtml, s.body)}`}${s.secret ? `<details class="safe-secret"><summary>A hidden note · tap to open</summary><p>${esc(s.secret)}</p></details>` : ''}</section>`;
  });
  h += `<section class="safe-page safe-end"><p class="safe-k">The final letter</p>${d.endingCanvas ? canvas(d.endingCanvas) : txt(d.endingHtml, d.ending)}${sig}${d.from ? `<p class="safe-from">${esc(d.from)}</p>` : ''}</section>`;
  return h;
}
function safeShow(d, why) {
  clearTimeout(SAFE.watch);
  console.warn('Dearloom: showing the simple version of the letter.', why);
  try { bkClear?.(); } catch (e) {} try { jrClear?.(); } catch (e) {} try { stopMusic(); } catch (e) {}
  d = safeTidy(d || SAFE.data || draft); SAFE.fell = true; SAFE.data = d;
  document.body.classList.add('reader-mode'); document.body.classList.remove('journey-mode');
  const font = (typeof fonts !== 'undefined' && fonts.includes(d.font)) ? d.font : 'Georgia';
  let body = ''; try { body = safeLetterHTML(d); } catch (e) { body = `<h1>${esc(d.title)}</h1><p>${esc(d.intro)}</p>` + d.scenes.map(s => `<h2>${esc(s.title)}</h2><p>${esc(s.body)}</p>`).join('') + `<p>${esc(d.ending)}</p><p>${esc(d.from)}</p>`; }
  app.innerHTML = `<div class="safe-wrap"><div class="safe-bar">${!readerRoute ? '<button class="safe-btn" onclick="safeExit()">← Back</button>' : '<span class="safe-brand">Dearloom</span>'}<span>Simple view</span></div>
    <article class="safe-letter" style="--ink:${safeColor(d.ink || '#2e231b')};font-family:${font},Georgia,serif">${body}</article>
    <div class="safe-actions"><button class="safe-btn" onclick="safeRetry()">↻ Try the animated version again</button><button class="safe-btn" onclick="safeKeep()">⤓ Keep this letter</button></div></div>`;
  scrollTo(0, 0);
}
function safeRetry() { SAFE.fell = false; const a = SAFE.args || [SAFE.data]; preview(...a); }
function safeExit() { document.body.classList.remove('reader-mode', 'journey-mode'); try { studio(); } catch (e) { home(); } }
function safeKeep() {
  const d = (typeof viewData !== 'undefined' && viewData && (document.querySelector('#bk,#jr') || !SAFE.fell)) ? viewData : SAFE.data || draft;
  if (window.UNFOLD_EMBED) { KP.src = d; return kpPDF(d); }
  kpDownloads(d);
}
/* Is the reader showing anything at all? */
function safeEmpty() {
  const st = document.querySelector('#bk-stage, #jr-stage');
  if (!st) return !document.querySelector('#bk, #jr, .safe-wrap, .safe-loading') && document.body.classList.contains('reader-mode');
  const r = st.getBoundingClientRect();
  return r.height < 40 || (!st.innerText.trim() && !st.querySelector('svg, img, canvas, button'));
}
function safeWatch(ms = 2600) {
  clearTimeout(SAFE.watch);
  SAFE.watch = setTimeout(() => { if (document.body.classList.contains('reader-mode') && safeEmpty()) safeShow(SAFE.data, 'the reader drew nothing'); }, ms);
}
{ const p0 = preview; preview = function (d, ...rest) {
  d = safeTidy(d); SAFE.data = d; SAFE.args = [d, ...rest]; SAFE.fell = false;
  try { p0.call(this, d, ...rest); } catch (e) { return safeShow(d, e); }
  safeWatch();
}; }
/* Any error while reading: if the page has gone blank, show the simple letter. */
addEventListener('error', () => { if (document.body.classList.contains('reader-mode')) safeWatch(400); });
addEventListener('unhandledrejection', () => { if (document.body.classList.contains('reader-mode')) safeWatch(400); });

/* ---------- 2. Opening a link ---------- */
function safeLoading(waking) {
  document.body.classList.add('reader-mode');
  app.innerHTML = `<div class="safe-loading" role="status" aria-live="polite"><div class="safe-seal" aria-hidden="true">✳</div><p>Opening your letter…</p><small>${waking ? 'Waking the post office. This can take up to a minute the first time.' : ''}</small></div>`;
}
{ const o0 = openLink; openLink = async function (ident, pin = '') {
  /* The link in an email preview: show your own draft. */
  if (ident === 'preview') { let d = null; try { d = JSON.parse(localStorage.getItem('unfoldDraft') || 'null'); } catch (e) {} return d ? preview(d) : home(); }
  safeLoading(false);
  const slow = setTimeout(() => { if (document.querySelector('.safe-loading')) safeLoading(true); }, 3500);
  let data = null, err = null;
  try { data = await api('open', {id: ident, pin}); } catch (e) { err = e; }
  clearTimeout(slow);
  if (data) { document.body.classList.add('reader-mode', 'journey-mode'); return preview(data, ident, pin); }
  /* Sealed with a code, not found, or not delivered yet: the reader's own message. */
  try { await o0(ident, pin); }
  catch (e) { app.innerHTML = `<div class="safe-loading"><div class="safe-seal" aria-hidden="true">✳</div><p>${esc((err || e).message)}</p><button class="safe-btn" onclick="location.reload()">Try again</button></div>`; }
}; }
