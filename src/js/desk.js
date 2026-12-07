/* ################################################################
   desk.js
   ################################################################ */
/* ==================================================================
   Dearloom (v16) · The writing desk
   The letter maker, rebuilt around one idea: one calm question at a
   time. Five tabs (Who · Write · Look · Feel · Send) shown as wax seals,
   three good choices picked for you on every screen, and everything
   else folded under "More options". A light desk to write at; the
   candlelit dark is kept for reading.
   The small things matter too: the phone's back button steps back,
   the right keyboard opens for each field, Ctrl/Cmd+S saves, light
   taps on Android, the tab title names who you're writing to, and
   nothing makes the phone zoom in.
   ================================================================== */

/* ---------- Example letters (also shown on the home page) ---------- */
const DK_EXAMPLES = [
  {k: 'stars', reader: 'Ava', name: 'Birthday under the stars', blurb: 'A constellation for every year of friendship', d: {look: 'atlas', world: 'stars', occasion: ['Birthday'], tone: ['Heartfelt'], effect: 'sparkles', moment: 'candles', music: 'Moonlight', title: 'Happy birthday, under every star', intro: 'I asked the sky to help me write this. It lent me a few stars, one for every chapter of us.',
    scenes: [['The night we met', 'You laughed at something I said that wasn’t even funny, and I decided right there that I liked you.'], ['Everything since', 'Every late phone call, every bad film, every “are you awake?”. I keep all of it.'], ['This year', 'I hope this year is soft with you. I hope it gives back everything you give everyone else.']],
    ending: 'Happy birthday. Look up tonight: one of those stars is me, waving.'}},
  {k: 'anniv', reader: 'Noor', name: 'Our first year', blurb: 'A cosy window, soft rain, little lanterns', d: {look: 'love', world: 'lofi', occasion: ['Anniversary'], tone: ['Romantic'], effect: 'petals', moment: 'ribbon', music: 'Warm memories', title: 'One year of us', intro: 'Pour a cup of something warm. I want to walk you back through our first year.',
    scenes: [['The first hello', 'I still remember what you were wearing. I pretended I didn’t notice. I noticed.'], ['The little rituals', 'Saturday pancakes. The way you steal the blanket. The song we always skip and then go back to.'], ['What I’m looking forward to', 'More of everything. Especially the ordinary days.']],
    ending: 'Here’s to us, and to every chapter we haven’t written yet.'}},
  {k: 'mum', reader: 'Mum', name: 'Thank you, Mum', blurb: 'Spring to winter, pressed flowers', d: {look: 'garden', world: 'seasons', occasion: ['Thank you'], tone: ['Grateful'], effect: 'petals', moment: 'seal', music: 'Lullaby', title: 'Thank you, for all of it', intro: 'I don’t say it enough, so I’ve written it down, one season at a time.',
    scenes: [['The early years', 'Packed lunches with notes in them. You never missed a single one.'], ['When things were hard', 'You stayed up with me. You never once made me feel like a burden.'], ['Now', 'I see you in how I treat people. That’s the best thing you ever gave me.']],
    ending: 'Thank you. For every single thing, seen and unseen.'}},
  {k: 'miss', reader: 'Zara', name: 'Missing you', blurb: 'A walk along the shore, gulls overhead', d: {look: 'seaside', world: 'seaside', occasion: ['Missing you'], tone: ['Nostalgic'], effect: 'lanterns', moment: 'lantern', music: 'Daydream', title: 'Wish you were here', intro: 'The sea reminded me of you today, so I wrote you a postcard. Then it turned into a letter.',
    scenes: [['That summer', 'Salt in our hair, sand in everything, laughing until we couldn’t breathe.'], ['What I miss most', 'Not the big things. Your voice in the next room. Sharing chips on the wall.']],
    ending: 'Come home soon. The kettle’s on.'}},
  {k: 'just', reader: 'you', name: 'Just because', blurb: 'A candlelit mantelpiece, a candle per chapter', d: {look: 'candle', world: 'book', occasion: ['Just because'], tone: ['Gentle'], effect: 'fireflies', moment: 'seal', music: 'Daydream', title: 'A little letter, just because', intro: 'No birthday, no reason. I just wanted you to have something to keep.',
    scenes: [['Small things I love', 'The way you hum when you cook. How you always save me the last bite.'], ['A promise', 'Whatever comes, you won’t face it alone.']],
    ending: 'That’s all. That’s everything.'}}
];
function dkExampleLetter(k) {
  const x = DK_EXAMPLES.find(e => e.k === k) || DK_EXAMPLES[0], e = x.d;
  const d = {...mkNewLetter(), ...e, scenes: e.scenes.map(([title, body]) => ({...mkBlankScene(), title, body})), mk: {touched: {title: true, intro: true, ending: true, look: true, world: true, effect: true, moment: true, music: true, atmos: true, stickers: false}, v: 2, example: k}};
  const t = LOOK_THEMES[e.look]; if (t) { Object.assign(d, {paper: t.paper, border: t.border, font: t.font, titleFont: t.tfont, ink: t.ink, envelope: t.env, sealColor: t.seal, sealMark: t.mark, decor: t.stickers.slice(0, 4), atmos: t.atmos.slice()}); }
  d.readerStyle = 'journey';
  return d;
}

/* ---------- Desk colours ---------- */
const DK_DESKS = {day: ['Day', '#c9a272', '☀'], night: ['Night', '#3b2618', '☾']};
const DK_DESK_LEGACY = {cream: 'day', rose: 'day', candle: 'night', midnight: 'night'};
const dkDesk = () => { try { let v = localStorage.getItem('unfoldDeskTheme'); v = DK_DESK_LEGACY[v] || v; return DK_DESKS[v] ? v : 'day'; } catch (e) { return 'day'; } };
function dkDeskApply() { const v = dkDesk(); document.body.dataset.desk = v; document.querySelector('meta[name=theme-color]')?.setAttribute('content', DK_DESKS[v][1]); }
const dkDesksHTML = () => `<div class="dk-desks" role="group" aria-label="Desk light"><span>Desk</span>${Object.entries(DK_DESKS).map(([k, [n, , ic]]) => `<button class="dk-desk ${dkDesk() === k ? 'on' : ''}" data-dk="desk" data-arg="${k}" aria-pressed="${dkDesk() === k}" title="${n}"><i aria-hidden="true">${ic}</i>${n}</button>`).join('')}</div>`;

/* ---------- Screens ---------- */
const DK_TABS = [
  {k: 'who', n: 'Who', ic: '✉', screens: ['who', 'occasion']},
  {k: 'write', n: 'Write', ic: '✎', screens: ['write']},
  {k: 'look', n: 'Look', ic: '❦', screens: ['theme', 'paper', 'type', 'stickers']},
  {k: 'feel', n: 'Feel', ic: '☾', screens: ['world', 'mood', 'music', 'opening']},
  {k: 'send', n: 'Send', ic: '♥', screens: ['review', 'deliver']}
];
const DK_NAMES = {who: 'Who it’s for', occasion: 'The occasion', write: 'Write', theme: 'Look', paper: 'Paper', type: 'Words', stickers: 'Stickers', world: 'World', mood: 'Mood', music: 'Music', opening: 'Opening', review: 'Review', deliver: 'Send', sent: 'Sent'};
const DK_ORDER = DK_TABS.flatMap(t => t.screens);
const DK = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem('unfoldDesk') || '{}') || {}; } catch (e) {} return {screen: s.screen || 'who', page: s.page ?? 'open', more: {}, active: false, sid: s.sid || null}; })();
const dkKeep = () => { try { localStorage.setItem('unfoldDesk', JSON.stringify({screen: DK.screen, page: DK.page, sid: draft?._sid || null})); } catch (e) {} };
const dkTabOf = s => s === 'sent' ? DK_TABS[4] : s === 'begin' ? DK_TABS[0] : DK_TABS.find(t => t.screens.includes(s)) || DK_TABS[1];
const dkTap = () => { try { navigator.vibrate?.(6); } catch (e) {} };
const dkTo = () => String(draft.to || '').trim();

/* ---------- Opening the desk ---------- */
function dkOpen(screen, opts = {}) {
  if (!draft || !Array.isArray(draft.scenes)) draft = mkNewLetter();
  if (!draft.scenes.length) draft.scenes = [mkBlankScene()];
  if (!draft.mk) draft.mk = {touched: {title: true, intro: true, ending: true, look: !!draft.look}, v: 2};
  const same = DK.sid === (draft._sid || null);
  dkGo(screen || (same ? DK.screen : 'write'), {push: false, ...opts});
}
function dkShell() {
  DK.active = true; MK.active = false; dkDeskApply();
  if (document.querySelector('.dk')) return;
  stopMusic(); jrExit();
  document.body.classList.remove('mk-mode', 'desk-mode'); document.body.classList.add('dk-mode');
  dkDeskApply();
  app.innerHTML = `<div class="dk">
    <aside class="dk-rail" aria-label="Your letter">
      <button class="dk-brand" data-dk="exit" title="Save and go home">${MK_BRAND}</button>
      <nav class="dk-tabs" id="dk-tabs" aria-label="Steps"></nav>
      <div class="dk-railfoot"><div class="dk-state" id="dk-state" role="status" aria-live="polite"></div>
        <div class="dk-tools"><button class="dk-tool" data-dk="undo" title="Undo (Ctrl+Z)">↶ Undo</button><button class="dk-tool" data-dk="redo" title="Redo (Ctrl+Shift+Z)">↷ Redo</button></div>
        ${dkDesksHTML()}
        <button class="dk-tool" data-dk="history">⟲ Save points</button><button class="dk-tool" data-dk="exit">✕ Close the desk</button></div>
    </aside>
    <div class="dk-main">
      <header class="dk-head"><button class="dk-icon" data-dk="exit" aria-label="Save and close">✕</button><div class="dk-title"><b id="dk-title"></b><small id="dk-state-m" role="status"></small></div><button class="dk-icon" data-dk="menu" aria-label="More" aria-haspopup="menu" aria-expanded="false">⋯</button>
        <div class="dk-menu" id="dk-menu" role="menu" hidden><button role="menuitem" data-dk="read">▶ Read it as they will</button><button role="menuitem" data-dk="undo">↶ Undo</button><button role="menuitem" data-dk="redo">↷ Redo</button><button role="menuitem" data-dk="save">Save now</button><button role="menuitem" data-dk="history">⟲ Save points</button><button role="menuitem" data-dk="keep">⤓ Keep a copy</button><button role="menuitem" data-dk="deskSound">♪ Desk sounds: ${(() => { try { return localStorage.getItem('unfoldDeskSound') === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; } })()}</button><button role="menuitem" data-dk="fresh">＋ Start a new letter</button>${dkDesksHTML()}</div></header>
      <button class="dk-mini" id="dk-mini" data-dk="sheet" aria-label="See your letter"></button>
      <main class="dk-stage" id="dk-stage"></main>
    </div>
    <aside class="dk-side" id="dk-side" aria-label="Your letter"></aside>
    <nav class="dk-bar" id="dk-bar" aria-label="Steps"></nav>
    <div class="dk-sheet" id="dk-sheet" hidden><div class="dk-sheet-in" role="dialog" aria-modal="true" aria-label="Your letter"><button class="dk-sheet-x" data-dk="sheetClose" aria-label="Close">✕</button><div id="dk-sheet-body"></div></div></div>
    <p id="notice" class="dk-toast" role="status" aria-live="polite"></p></div>`;
  const root = app.querySelector('.dk');
  root.addEventListener('click', dkClick); root.addEventListener('input', dkInput); root.addEventListener('change', dkChange);
  root.addEventListener('click', e => { const b = e.target.closest('[data-act="aiUse"],[data-act="aiNo"]'); if (b) { e.preventDefault(); DK_ACT[b.dataset.act](b.dataset.arg); } });
  /* Messages fade away by themselves. */
  const toast = root.querySelector('.dk-toast'); new MutationObserver(() => { clearTimeout(DK.toastT); if (toast.textContent.trim()) { toast.classList.add('on'); DK.toastT = setTimeout(() => { toast.classList.remove('on'); setTimeout(() => { if (!toast.classList.contains('on')) toast.textContent = ''; }, 400); }, 4500); } }).observe(toast, {childList: true, characterData: true, subtree: true});
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.dk-in[data-next]') && !e.isComposing) { e.preventDefault(); dkNext(); } });
  kpStatus(session ? (localStorage.getItem('unfoldDirty') ? 'Saving to your account…' : 'Saved to your account') : 'Saved on this device', session && !localStorage.getItem('unfoldDirty') ? 'ok' : '');
}
function dkTabsHTML(cur, kind) {
  const T = dkTabOf(cur), seen = draft.mk?.seen || [];
  return DK_TABS.map((t, i) => { const here = t === T, done = t.screens.some(s => seen.includes(s)) && !here;
    return `<button class="dk-seal-tab ${here ? 'here' : ''} ${done ? 'done' : ''}" data-dk="go" data-arg="${here ? cur : t.screens[0]}" ${here ? 'aria-current="step"' : ''}><i aria-hidden="true">${t.ic}</i><span>${t.n}</span>${kind === 'rail' && here && t.screens.length > 1 ? `<span class="dk-subs">${t.screens.map(s => `<em class="${s === cur ? 'on' : ''}" data-dk="go" data-arg="${s}">${DK_NAMES[s]}</em>`).join('')}</span>` : ''}</button>`; }).join('');
}
function dkGo(screen, o = {}) {
  if (!DK_ORDER.includes(screen) && screen !== 'sent' && screen !== 'begin') screen = 'write';
  const prev = DK.screen, y = scrollY, same = prev === screen && o.keep;
  if (prev === 'mood' && screen !== 'mood' && AMB.on) ambStop();
  if (prev === 'music' && screen !== 'music' && typeof musicActive === 'function' && musicActive()) { stopMusic(); SP.playing = null; }
  if (prev !== screen) DK.more = {};
  DK.screen = screen; if (o.page !== undefined) DK.page = o.page;
  draft.mk = draft.mk || {}; draft.mk.seen = [...new Set([...(draft.mk.seen || []), screen])];
  dkKeep(); dkShell();
  if (o.push !== false && !same) history.pushState({dk: screen, page: DK.page}, '', location.pathname + location.search);
  const tabs = document.querySelector('#dk-tabs'), bar = document.querySelector('#dk-bar');
  if (tabs) tabs.innerHTML = dkTabsHTML(screen, 'rail'); if (bar) bar.innerHTML = dkTabsHTML(screen, 'bar');
  document.querySelector('#dk-title').textContent = dkTo() ? `For ${dkTo()}` : 'A new letter';
  document.title = (dkTo() ? `Writing to ${dkTo()}` : 'Writing a letter') + ' · Dearloom';
  const st = document.querySelector('#dk-stage'), html = (DK_VIEW[screen] || DK_VIEW.write)();
  const dir = o.dir ?? (DK_ORDER.indexOf(screen) >= DK_ORDER.indexOf(prev) ? 1 : -1);
  st.innerHTML = `<div class="dk-screen ${o.keep || dlCalm() ? '' : dir < 0 ? 'in-back' : 'in'}" data-screen="${screen}">${html}${dkFoot(screen)}</div>`;
  document.querySelector('.dk').dataset.screen = screen;
  scrollTo({top: o.keep ? y : 0, behavior: 'auto'});
  const f = st.querySelector('[data-autofocus]'); if (f && matchMedia('(pointer:fine)').matches && !o.keep) f.focus({preventScroll: true});
  st.querySelectorAll('textarea.dk-grow').forEach(dkGrow);
  dkPreview();
}
function dkFoot(screen) {
  if (screen === 'sent' || screen === 'begin') return '';
  const i = DK_ORDER.indexOf(screen), next = DK_ORDER[i + 1], prev = DK_ORDER[i - 1];
  if (screen === 'deliver') return `<div class="dk-foot"><button class="dk-back" data-dk="go" data-arg="review">← Back</button></div>`;
  let label = next ? (dkTabOf(next) !== dkTabOf(screen) ? `Next: ${dkTabOf(next).n}` : `Next: ${DK_NAMES[next]}`) : '';
  if (screen === 'write') { const pg = dkPages(), j = pg.findIndex(p => String(p) === String(DK.page)); if (j < pg.length - 1) label = j === 0 ? 'Start the first chapter' : pg[j + 1] === 'end' ? 'Next: the final letter' : 'Next chapter'; }
  if (next === 'review') label = 'Review your letter';
  if (next === 'deliver') label = 'Seal & send';
  return `<div class="dk-foot">${prev || (screen === 'write' && DK.page !== 'open') ? '<button class="dk-back" data-dk="back">← Back</button>' : '<span></span>'}<button class="dk-next" data-dk="next">${label} <span aria-hidden="true">→</span></button></div>`;
}
function dkNext() {
  dkTap();
  if (DK.screen === 'write') { const pg = dkPages(), j = pg.findIndex(p => String(p) === String(DK.page)); if (j < pg.length - 1) return dkGo('write', {page: pg[j + 1]}); }
  if (DK.screen === 'who' && !dkTo()) { const el = document.querySelector('[data-f="to"]'); el?.classList.add('dk-nudge'); el?.focus(); setTimeout(() => el?.classList.remove('dk-nudge'), 600); return notice('Add their name, so the envelope knows who it’s for.'); }
  const i = DK_ORDER.indexOf(DK.screen); if (DK_ORDER[i + 1]) dkGo(DK_ORDER[i + 1], {page: DK_ORDER[i + 1] === 'write' ? 'open' : undefined});
}
function dkBack() {
  if (DK.screen === 'write') { const pg = dkPages(), j = pg.findIndex(p => String(p) === String(DK.page)); if (j > 0) return dkGo('write', {page: pg[j - 1], dir: -1}); }
  const i = DK_ORDER.indexOf(DK.screen); if (i > 0) dkGo(DK_ORDER[i - 1], {dir: -1, page: DK_ORDER[i - 1] === 'write' ? 'end' : undefined});
}
addEventListener('popstate', e => { if (!DK.active || !document.querySelector('.dk')) return; const s = e.state?.dk; if (s) dkGo(s, {push: false, page: e.state.page, dir: -1}); });

/* ---------- Building blocks ---------- */
const dkHead = (q, hint, kick) => `${kick ? `<p class="dk-kick">${kick}</p>` : ''}<h1 class="dk-q">${q}</h1>${hint ? `<p class="dk-hint">${hint}</p>` : ''}`;
const dkMore = (key, label, inner) => `<details class="dk-more" data-more="${key}" ${DK.more[key] ? 'open' : ''}><summary><span>${label || 'More options'}</span></summary><div class="dk-more-in">${inner}</div></details>`;
/* Three picks: big, tactile cards. */
function dkPicks(act, items, cur, cls = '') {
  return `<div class="dk-picks ${cls}" role="radiogroup">${items.map(x => `<button type="button" role="radio" aria-checked="${x.v === cur}" class="dk-pick ${x.v === cur ? 'on' : ''}" data-dk="${act}" data-arg="${esc(x.v)}">${x.art ? `<span class="dk-pick-art">${x.art}</span>` : ''}<span class="dk-pick-t"><b>${x.t}</b>${x.s ? `<small>${x.s}</small>` : ''}</span>${x.tag ? `<em class="dk-tag">${x.tag}</em>` : ''}<i class="dk-tick" aria-hidden="true">✓</i></button>`).join('')}</div>`;
}
const dkChips = (f, opts, sel, multi = true) => `<div class="dk-chips" role="group">${opts.map(o => { const on = moodList(sel).includes(o); return `<button type="button" class="dk-chip ${on ? 'on' : ''}" aria-pressed="${on}" data-dk="chip" data-f="${f}" data-arg="${esc(o)}" data-multi="${multi}">${esc(o)}</button>`; }).join('')}</div>`;
const dkThree = (list, first) => { const out = [first, ...list].filter((v, i, a) => v && a.indexOf(v) === i); return out.slice(0, 3); };
function dkGrow(t) { t.style.height = 'auto'; t.style.height = Math.min(window.innerHeight * .7, Math.max(t.scrollHeight + 2, 120)) + 'px'; }

/* ---------- The screens ---------- */
const DK_VIEW = {
  begin: () => `<section class="dk-begin">${dkHead('Let’s write something <em>worth keeping.</em>', 'Start with a blank page and a few gentle questions, or open one of these and make it yours.')}
    <div class="dk-begin-two"><button class="dk-start" data-dk="freshGo"><span class="dk-start-art" aria-hidden="true">✎</span><b>Start fresh</b><small>Who it’s for, then your own words. I’ll set the scene for you.</small></button>
    <div class="dk-start ex"><b>Start from an example</b><small>Change every word; keep the feeling.</small><div class="dk-examples">${DK_EXAMPLES.map(x => `<button class="dk-ex" data-dk="example" data-arg="${x.k}"><span class="dk-ex-env lk-${x.d.look}" aria-hidden="true">${dkExampleArt(x)}</span><span><b>${x.name}</b><small>${x.blurb}</small></span></button>`).join('')}</div></div></div>
    ${mkHasWork(draft) && !draft.mk?.example ? `<p class="dk-resume">Or <button class="dk-link" data-dk="resume">carry on with ${draft.title ? '“' + esc(draft.title) + '”' : dkTo() ? 'your letter for ' + esc(dkTo()) : 'the letter you started'}</button></p>` : ''}</section>`,

  who: () => `${dkHead('Who is this letter for?', 'Their name goes on the envelope. You can change anything later.', '1 · Who')}
    <label class="dk-field"><span class="sr-only">Their name</span><input class="dk-in big" data-f="to" data-next value="${esc(draft.to || '')}" placeholder="Their name" autocomplete="off" autocapitalize="words" enterkeyhint="next" spellcheck="false" maxlength="80" data-autofocus></label>
    <label class="dk-field"><span>Signed with love by</span><input class="dk-in" data-f="from" data-next value="${esc(draft.from || '')}" placeholder="Your name" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="80"></label>
    <p class="dk-label">They are your… <small>optional</small></p>${dkChips('relation', MK_RELATIONS.map(r => r.replace(/^My /, '')), moodList(draft.relation).map(r => r.replace(/^My /, '')))}`,

  occasion: () => {
    const occ = moodList(draft.occasion)[0] || '';
    const art = {Birthday: 'cake', Anniversary: 'heart', 'Just because': 'daisy', 'Thank you': 'letter', 'I’m sorry': 'cloud', 'Missing you': 'moon', Goodbye: 'plane', Congratulations: 'sparkle'};
    return `${dkHead(dkTo() ? `What’s the occasion for ${esc(dkTo())}?` : 'What’s the occasion?', 'I’ll choose a look, a world and a song to match. Nothing is fixed.', '1 · Who')}
    <div class="dk-occ">${MK_OCCASIONS.map(o => `<button type="button" class="dk-occ-b ${o === occ ? 'on' : ''}" aria-pressed="${o === occ}" data-dk="occasion" data-arg="${esc(o)}"><span aria-hidden="true">${STK[art[o]] ? stkSVG(art[o]) : ''}</span>${esc(o)}</button>`).join('')}</div>
    <p class="dk-label">It should feel… <small>pick any</small></p>${dkChips('tone', MK_TONES, draft.tone)}
    ${occ ? `<p class="dk-set">${dkSetLine()}</p>` : ''}`;
  },

  write: () => dkWrite(),

  theme: () => {
    const occ = moodList(draft.occasion)[0], rec = LOOK_BY_OCCASION[occ] || 'candle', three = dkThree(['candle', 'garden', 'love', 'seaside', 'atlas', 'kraft', 'post', 'minimal'], draft.look || rec);
    const card = k => ({v: k, t: LOOK_THEMES[k].name, s: LOOK_THEMES[k].blurb, art: mkThemeArt(k), tag: k === rec ? 'Made for ' + (occ || 'you').toLowerCase() : ''});
    return `${dkHead('Choose a look.', 'Paper, ink, envelope and stickers that belong together.', '3 · Look')}
    ${dkPicks('theme', three.map(card), draft.look, 'tall')}
    ${dkMore('themes', 'See all 8 looks', dkPicks('theme', Object.keys(LOOK_THEMES).filter(k => !three.includes(k)).map(card), draft.look, 'tall small'))}`;
  },

  paper: () => {
    const L = lookOf(draft), t = LOOK_THEMES[draft.look], three = dkThree(['cream', 'ivory', 'linen', 'parchment', 'blush', 'sky'], t?.paper || L.paper);
    const sw = k => ({v: k, t: LOOK_PAPERS[k].name, art: `<span class="mk-paper lk-on lk-p-${k} dk-sw" style="--paper:${LOOK_PAPERS[k].c};--ink:${LOOK_PAPERS[k].dark ? '#f1e2bd' : '#2e231b'}">${lookBorder(L.border)}<i></i><i></i><i></i></span>`, tag: k === t?.paper ? 'From your look' : ''});
    return `${dkHead('Which paper?', 'It’s what they’ll hold in their hands. A border sits in the corners.', '3 · Look')}
    ${dkPicks('paper', three.includes(L.paper) ? three.map(sw) : [sw(L.paper), ...three.slice(0, 2).map(sw)], L.paper, 'swatches')}
    ${dkMore('papers', `All ${Object.keys(LOOK_PAPERS).length} papers and borders`, `<div class="dk-grid">${Object.keys(LOOK_PAPERS).map(k => `<button type="button" class="dk-mini-sw ${L.paper === k ? 'on' : ''}" data-dk="paper" data-arg="${k}" title="${LOOK_PAPERS[k].name}"><span class="mk-paper lk-on lk-p-${k}" style="--paper:${LOOK_PAPERS[k].c}"></span><small>${LOOK_PAPERS[k].name}</small></button>`).join('')}</div>
      <p class="dk-label">Border</p><div class="dk-grid">${Object.entries(LOOK_BORDERS).map(([k, n]) => `<button type="button" class="dk-mini-sw ${L.border === k ? 'on' : ''}" data-dk="border" data-arg="${k}"><span class="mk-paper lk-on lk-p-${L.paper}" style="--paper:${LOOK_PAPERS[L.paper].c};--ink:${L.ink}">${lookBorder(k)}</span><small>${n}</small></button>`).join('')}</div>`)}`;
  },

  type: () => {
    const L = lookOf(draft), t = LOOK_THEMES[draft.look], name = esc(dkTo() ? `Dear ${dkTo()},` : 'Dear you,');
    const sets = [{v: 'theme', t: 'As your look', f: t?.font || 'classic', h: t?.tfont || 'soft', ink: t?.ink || '#2e231b'}, {v: 'hand', t: 'Handwritten', f: 'hand', h: 'hand', ink: '#2f4a9a'}, {v: 'book', t: 'Like a book', f: 'classic', h: 'soft', ink: '#2e231b'}, {v: 'type', t: 'Typewritten', f: 'typewriter', h: 'typewriter', ink: '#3b2f2a'}, {v: 'script', t: 'Calligraphy', f: 'flowing', h: 'script', ink: '#7a2233'}];
    const curSet = sets.find(s => s.f === L.font && s.h === L.tfont)?.v || '';
    const three = sets.filter(s => s.v === 'theme' || s.v === curSet || s.v === 'hand').slice(0, 3); if (three.length < 3) three.push(...sets.filter(s => !three.includes(s)).slice(0, 3 - three.length));
    const pap = s => s.v === 'theme' && LOOK_PAPERS[t?.paper] ? LOOK_PAPERS[t.paper].c : '#fffdf7';
    const card = s => ({v: s.v, t: s.t, art: `<span class="dk-type" style="color:${s.ink};background:${pap(s)}"><span style="font-family:${lookFontCSS(s.h)}">${name}</span><span style="font-family:${lookFontCSS(s.f)}">I wrote this for you.</span></span>`});
    DK.typeSets = sets;
    return `${dkHead('How should your words look?', 'The writing and the ink. Your signature goes at the end.', '3 · Look')}
    ${dkPicks('typeSet', three.map(card), curSet, 'stack')}
    <div class="dk-sig">${sigOk(draft.signature) ? `<button type="button" class="sig-show" data-dk="sign">${sigSVG(draft.signature, L.ink)}<small>Change your signature</small></button>` : `<button type="button" class="dk-signbtn" data-dk="sign"><span aria-hidden="true">✍</span> Draw your signature <small>optional</small></button>`}</div>
    ${dkMore('type', 'Choose fonts and ink yourself', `<p class="dk-label">Letter</p><div class="dk-grid fonts">${Object.entries(LOOK_FONTS).map(([k, F]) => `<button type="button" class="dk-font ${L.font === k ? 'on' : ''}" data-dk="font" data-arg="${k}"><span style="font-family:${F.css}">${name}</span><small>${F.name}</small></button>`).join('')}</div>
      <p class="dk-label">Titles</p><div class="dk-grid fonts">${Object.entries(LOOK_FONTS).map(([k, F]) => `<button type="button" class="dk-font ${L.tfont === k ? 'on' : ''}" data-dk="tfont" data-arg="${k}"><span style="font-family:${F.css}">${esc(draft.title || mkAuto().title)}</span><small>${F.name}</small></button>`).join('')}</div>
      <p class="dk-label">Ink</p><div class="dk-inks">${LOOK_INKS.map(([c, n]) => `<button type="button" class="dk-ink ${L.ink.toLowerCase() === c ? 'on' : ''}" data-dk="ink" data-arg="${c}" title="${n}" aria-label="${n} ink"><span style="background:${c}"></span></button>`).join('')}<label class="dk-ink custom" title="Any colour"><input type="color" value="${esc(L.ink)}" data-f="ink" aria-label="Any ink colour"><span>＋</span></label></div>`)}`;
  },

  stickers: () => {
    const t = LOOK_THEMES[draft.look], cur = draft.sprinkle === 'none' || !(draft.decor || []).length ? 'none' : (t && (draft.decor || []).join() === t.stickers.slice(0, 4).join() ? 'theme' : 'mine');
    const art = list => `<span class="dk-stk">${list.slice(0, 4).map(k => STK[k] ? stkSVG(k) : '').join('')}</span>`;
    const items = [t && t.stickers.length ? {v: 'theme', t: `${t.name} stickers`, s: 'A few on every page', art: art(t.stickers)} : null, {v: 'mine', t: 'Choose my own', s: (draft.decor || []).length ? `${draft.decor.length} chosen` : 'Pick from 80+', art: art((draft.decor || []).length ? draft.decor : ['heart', 'daisy', 'star', 'stamp'])}, {v: 'none', t: 'No stickers', s: 'Just paper and ink', art: '<span class="dk-stk none">—</span>'}].filter(Boolean);
    const pages = [[-1, 'Opening'], ...draft.scenes.map((s, i) => [i, s.title || `Chapter ${ROMAN[i] || i + 1}`]), [draft.scenes.length, 'Final letter']];
    if (stkTab === 'Emoji') stkTab = t ? STK[t.stickers[0]]?.cat || 'Love' : 'Love';
    return `${dkHead('Add a few stickers?', 'Like things tucked into a real letter. You can place them by hand too.', '3 · Look')}
    ${dkPicks('stk', items, cur)}
    ${cur === 'mine' || DK.more.picker ? `<div class="dk-picker"><p class="dk-label"><b id="mk-stk-n">${(draft.decor || []).length}</b> of 8 chosen</p>${stkPicker('mkStk', draft.decor || [])}</div>` : ''}
    <p class="dk-label">Decorate a page by hand</p><div class="dk-pagechips">${pages.map(([p, n]) => { const c = lookPageDeco(draft, p).length; return `<button type="button" class="dk-pagechip" data-dk="deco" data-arg="${p}">${esc(n)}${c ? ` <em>${c}</em>` : ''}</button>`; }).join('')}</div>
    ${dkMore('stk', 'How many on each page', dkChips('sprinkleC', ['A few', 'Lots'], [{few: 'A few', lots: 'Lots'}[draft.sprinkle || 'few']], false))}`;
  },

  world: () => {
    const w = worldOf(draft), t = LOOK_THEMES[draft.look], three = dkThree(['book', 'day', 'stars', 'seasons', 'seaside', 'lofi'], w || t?.world);
    const card = k => ({v: k, t: WORLDS[k].name, s: WORLDS[k].blurb, art: `<span class="mk-wart wa-${k}">${mkWorldArt(k)}</span>`, tag: k === t?.world ? 'Matches your look' : ''});
    return `${dkHead('Where should they read it?', 'Each chapter is a stop on a little journey.', '4 · Feel')}
    ${dkPicks('world', three.map(card), w, 'tall')}
    <button class="dk-try" data-dk="tryWorld">▶ Try ${esc(WORLDS[w].name)}</button>
    ${dkMore('worlds', 'All 6 worlds', dkPicks('world', Object.keys(WORLDS).filter(k => !three.includes(k)).map(card), w, 'tall small'))}`;
  },

  mood: () => {
    const at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]), fx = MOOD_EFFECTS[draft.effect] ? draft.effect : 'none';
    const s = moodSuggest(draft.occasion, draft.tone), combos = [[at[0] || s.atmos[0], fx], [s.atmos[0], s.effect], ['candle', 'fireflies'], ['rose', 'petals'], ['golden', 'sparkles'], ['dawn', 'lanterns']];
    const seen = new Set(), three = combos.filter(([a, e]) => { const k = a + e; if (seen.has(k) || !MOOD_ATMOS[a]) return false; seen.add(k); return true; }).slice(0, 3);
    const cur = (at[0] || '') + '|' + fx;
    return `${dkHead('What mood should it have?', 'The light around the letter, and something drifting through it.', '4 · Feel')}
    ${dkPicks('combo', three.map(([a, e]) => ({v: a + '|' + e, t: `${MOOD_ATMOS[a].name} + ${MOOD_EFFECTS[e].name.toLowerCase()}`, art: `<span class="dk-moodart" style="${atmosSwatch(a)}">${fxMini(e)}</span>`, tag: a === s.atmos[0] && e === s.effect && moodList(draft.occasion).length ? 'For ' + moodList(draft.occasion)[0].toLowerCase() : ''})), cur, 'wide')}
    <div class="dk-sound"><span>Ambient sound</span><b>${esc((draft.ambient || 'auto') === 'off' ? 'Off' : AMB_TYPES[ambChoice(draft)] || 'None')}</b><button class="dk-link" data-dk="ambTry">${AMB.on ? '■ Stop' : '▶ Listen'}</button></div>
    ${dkMore('mood', 'Blend, effect strength and sound', `<p class="dk-label">Atmosphere <small>blend up to 3</small></p><div class="dk-grid">${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button type="button" class="dk-tile ${at.includes(k) ? 'on' : ''}" data-dk="atmos" data-arg="${k}"><span class="mk-atm" style="${atmosSwatch(k)}"></span><b>${e.name}</b></button>`).join('')}</div>
      <p class="dk-label">Effect</p><div class="dk-grid">${Object.entries(MOOD_EFFECTS).map(([k, e]) => `<button type="button" class="dk-tile ${fx === k ? 'on' : ''}" data-dk="effect" data-arg="${k}">${fxMini(k)}<b>${e.name}</b></button>`).join('')}</div>
      <p class="dk-label">How much?</p>${dkChips('fxLevelC', ['Gentle', 'Just right', 'Lots'], [{gentle: 'Gentle', normal: 'Just right', lots: 'Lots'}[draft.fxLevel || 'normal']], false)}
      <p class="dk-label">Ambient sound</p>${dkChips('ambC', ['Match the world', ...Object.values(AMB_TYPES), 'No sound'], [(draft.ambient || 'auto') === 'auto' ? 'Match the world' : draft.ambient === 'off' ? 'No sound' : AMB_TYPES[draft.ambient]], false)}
      <p class="dk-label">Paper sounds <small>the seal, the unfolding, each page turning</small></p><div class="dk-row">${dkChips('paperC', ['On', 'Off'], [draft.paperSound === 'off' ? 'Off' : 'On'], false)}<button class="dk-link" data-dk="paperTry">▶ Hear them</button></div>
      <label class="dk-range">Ambient volume <input type="range" min="0" max="0.9" step="0.05" value="${draft.ambientVol ?? .5}" data-f="ambVol"></label>`)}`;
  },

  music: () => {
    SP.obj = null; const cur = draft.music || '', s = moodList(draft.tone)[0];
    const sug = {Romantic: 'Moonlight', Playful: 'Golden hour', Nostalgic: 'Warm memories', Gentle: 'Lullaby', Grateful: 'Golden hour'}[s] || 'Daydream';
    const three = dkThree(Object.keys(SONGS), cur && SONGS[cur] ? cur : sug);
    return `${dkHead('Choose a song.', 'It starts softly the moment they open the letter.', '4 · Feel')}
    <div class="dk-picks" role="radiogroup">${three.map(k => `<div class="dk-pick song ${cur === k ? 'on' : ''}"><button type="button" class="dk-play" data-dk="play" data-arg="${esc(k)}" aria-label="Play ${esc(k)}">${SP.playing === k && musicActive() ? '❚❚' : '▶'}</button><button type="button" class="dk-pick-t" role="radio" aria-checked="${cur === k}" data-dk="song" data-arg="${esc(k)}"><b>${esc(k)}</b><small>${esc(SONGS[k].mood)}</small></button>${k === sug ? '<em class="dk-tag">Suggested</em>' : ''}<i class="dk-tick" aria-hidden="true">✓</i></div>`).join('')}</div>
    <div class="dk-row"><button class="dk-link" data-dk="song" data-arg="">${cur ? 'No music' : '✓ No music'}</button>${cur === 'Custom song' ? `<span class="dk-note">Playing your song: ${esc(draft.musicName || 'uploaded')}</span>` : ''}</div>
    ${dkMore('music', 'All songs, or upload your own', soundPicker())}`;
  },

  opening: () => {
    const m = MOOD_MOMENTS[draft.moment] ? draft.moment : 'seal', s = moodSuggest(draft.occasion, draft.tone).moment, L = lookOf(draft), three = dkThree(['seal', 'candles', 'ribbon', 'lantern', 'firework'], m === 'seal' ? s : m);
    if (!three.includes('seal')) three[2] = 'seal';
    return `${dkHead('How do they open it?', 'The little moment before the first page.', '4 · Feel')}
    ${dkPicks('moment', three.map(k => ({v: k, t: MOOD_MOMENTS[k].name, s: MOOD_MOMENTS[k].hint, art: `<span class="mk-art">${stkSVG(MOOD_MOMENTS[k].art)}</span>`, tag: k === s && moodList(draft.occasion).length ? 'For ' + moodList(draft.occasion)[0].toLowerCase() : ''})), m)}
    ${dkMore('env', 'Envelope, wax colour and seal mark', `<p class="dk-label">Envelope</p><div class="dk-grid">${Object.entries(LOOK_ENVS).map(([k, e]) => `<button type="button" class="dk-mini-sw env ${L.env === k ? 'on' : ''}" data-dk="envelope" data-arg="${k}"><span style="background:linear-gradient(165deg,${e.c[0]},${e.c[2]})${e.air ? ';box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 7px #c8384a' : ''}"></span><small>${e.name}</small></button>`).join('')}</div>
      <p class="dk-label">Wax</p><div class="dk-grid seals">${Object.entries(LOOK_SEALS).map(([k, sc]) => `<button type="button" class="dk-mini-sw seal ${L.seal === k ? 'on' : ''}" data-dk="sealColor" data-arg="${k}"><span style="background:radial-gradient(circle at 34% 30%,${sc[0]},${sc[1]} 55%,${sc[2]})"></span><small>${k[0].toUpperCase() + k.slice(1)}</small></button>`).join('')}</div>
      <p class="dk-label">Pressed into the seal</p><div class="mk-marks">${LOOK_MARKS.map(k => { const on = (draft.sealMark || LOOK_THEMES[draft.look]?.mark || '✳') === k; return `<button type="button" class="mk-mark ${on ? 'on' : ''}" data-dk="sealMark" data-arg="${k}">${k === 'A' ? esc((String(draft.from || '').trim()[0] || 'A').toUpperCase()) + '<small>initial</small>' : k}</button>`; }).join('')}</div>`)}`;
  },

  review: () => {
    const p = mkPlayable(), n = p.scenes.length, L = lookOf(draft), song = draft.music ? (draft.music === 'Custom song' ? draft.musicName || 'your song' : draft.music) : '';
    const empty = draft.scenes.filter(s => !mkFilled(s)).length;
    const checks = [[!!dkTo(), 'Who it’s for', dkTo() || 'Add their name', 'who'], [draft.scenes.some(mkFilled), `${n} chapter${n === 1 ? '' : 's'}`, empty ? `${empty} empty one${empty === 1 ? ' is' : 's are'} left out` : 'Written', 'write', 'open'], [!!String(draft.ending || '').trim(), 'The final letter', String(draft.ending || '').trim() ? 'Written by you' : 'A suggested ending will be used', 'write', 'end'], [true, 'Look', `${LOOK_THEMES[draft.look]?.name || 'Your own'} · ${LOOK_PAPERS[L.paper].name}`, 'theme'], [true, 'Feel', `${WORLDS[worldOf(draft)].name}${song ? ' · ' + song : ''}`, 'world'], [true, 'Opening', MOOD_MOMENTS[draft.moment]?.name || 'Break the wax seal', 'opening']];
    return `${dkHead('Read it through.', 'Everything they’ll see, in order. Tap anything to change it.', '5 · Send')}
    <ul class="dk-check">${checks.map(([ok, t, s, go, pg]) => `<li class="${ok ? 'ok' : 'warn'}"><i aria-hidden="true">${ok ? '✓' : '!'}</i><span><b>${t}</b><small>${esc(s)}</small></span><button class="dk-link" data-dk="go" data-arg="${go}" ${pg ? `data-page="${pg}"` : ''}>Change</button></li>`).join('')}</ul>
    <div class="dk-review-cta"><button class="dk-cta-read" data-dk="read">▶ Read it as they will</button><button class="dk-link" data-dk="keep">⤓ Keep a copy</button></div>`;
  },

  deliver: () => {
    const W = DK.when || 'now', tz = Intl.DateTimeFormat().resolvedOptions().timeZone, e = draft.email || {}, D = emDefaults();
    return `${dkHead('How should it arrive?', dkTo() ? `${esc(dkTo())} gets a beautiful email with a wax-sealed button.` : 'They get a beautiful email with a wax-sealed button.', '5 · Send')}
    ${dkPicks('when', [{v: 'now', t: 'Right now', s: 'Lands in a minute or two', art: '<span class="dk-big">✉</span>'}, {v: 'date', t: 'On a special date', s: 'A birthday, or years from now', art: '<span class="dk-big">◷</span>'}, {v: 'link', t: 'Just a private link', s: 'No email; you share it', art: '<span class="dk-big">⚭</span>'}], W)}
    ${W !== 'link' ? `<label class="dk-field"><span>${dkTo() ? esc(dkTo()) + '’s' : 'Their'} email</span><input class="dk-in" id="dk-to-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="send" value="${esc(DK.email || '')}" placeholder="name@example.com" data-f="email"></label>` : ''}
    ${W === 'date' ? `<div class="dk-two"><label class="dk-field"><span>Date and time <small>(${esc(tz)})</small></span><input class="dk-in" id="dk-due" type="datetime-local" value="${esc(DK.due || '')}" data-f="due"></label><label class="dk-field"><span>Send it again</span><select class="dk-in" data-f="repeat">${[['0', 'Just once'], ['365', 'Every year'], ['30', 'Every month'], ['7', 'Every week']].map(([v, t]) => `<option value="${v}" ${(DK.repeat || '0') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>` : ''}
    ${W !== 'link' ? dkMore('email', 'Edit the email they receive', `<label class="dk-field"><span>Subject</span><input class="dk-in" maxlength="150" value="${esc(e.subject || '')}" placeholder="${esc(D.subject)}" data-f="em.subject"></label>
      <label class="dk-field"><span>From</span><input class="dk-in" maxlength="60" value="${esc(e.fromName || '')}" placeholder="${esc(D.fromName)}" data-f="em.fromName"></label>
      <label class="dk-field"><span>Message above the button</span><textarea class="dk-in dk-grow" rows="3" maxlength="1200" placeholder="${esc(D.message)}" data-f="em.message">${esc(e.message || '')}</textarea></label>
      <label class="dk-field"><span>Button</span><input class="dk-in" maxlength="40" value="${esc(e.button || '')}" placeholder="${esc(D.button)}" data-f="em.button"></label>
      <div class="dk-mail"><div class="jr-inbox"><span class="jr-inbox-dot">✳</span><div><b id="mail-from">Dearloom</b><span id="mail-subject"></span><small id="mail-pre"></small></div></div><iframe id="mail-frame" title="Email preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div>`) : ''}
    ${dkMore('private', 'Access code and expiry', `<label class="dk-field"><span>Access code <small>they’ll need it to open the letter</small></span><input class="dk-in" autocomplete="off" value="${esc(draft.pin || '')}" data-f="pin"></label><label class="dk-field"><span>Stop working after <small>optional</small></span><input class="dk-in" type="datetime-local" value="${esc(draft.expires || '')}" data-f="expires"></label>`)}
    ${session ? '' : `<div class="dk-signin"><b>Sign in to send</b><small>Your letter is safe on this device. A free account lets us deliver it and keep it safe.</small><input class="dk-in" id="dk-email" type="email" inputmode="email" autocomplete="email" placeholder="Your email"><input class="dk-in" id="dk-pw" type="password" autocomplete="current-password" placeholder="Password (8+ characters)"><div class="dk-row"><button class="dk-next sm" data-dk="login" data-arg="login">Sign in</button><button class="dk-link" data-dk="login" data-arg="register">Create an account</button></div></div>`}
    <button class="dk-seal-go" data-dk="seal" ${session ? '' : 'aria-disabled="true"'}><span class="dk-wax" aria-hidden="true">${esc(lookOf(draft).mark)}</span>${W === 'now' ? 'Seal & send now' : W === 'date' ? 'Seal & schedule' : 'Seal & make my link'}</button>`;
  },

  sent: () => {
    const r = DK.sentResult || {}, url = r.url || (location.origin + '/letter.html?letter=' + r.id);
    return `<section class="dk-sent"><div class="seal-stamp" aria-hidden="true"><span>${esc(lookOf(draft).mark)}</span></div>
      <h1 class="dk-q">${DK.when === 'link' ? 'Your letter is sealed.' : 'It’s on its way.'}</h1>
      <p class="dk-hint">${DK.when === 'now' ? `It should reach <b>${esc(DK.email)}</b> in a minute or two.` : DK.when === 'date' ? `It will arrive on <b>${esc(new Date(DK.dueAt * 1000).toLocaleString([], {dateStyle: 'full', timeStyle: 'short'}))}</b>.` : 'Anyone with this link can open it' + (draft.pin ? ' (with the access code).' : '.')}</p>
      <div class="seal-link"><input id="seal-url" value="${esc(url)}" readonly aria-label="Letter link" onclick="this.select()"><button class="dk-next sm" onclick="sealCopy()">Copy link</button></div>
      ${DK.when !== 'link' ? `<div class="tr-box tr-live" data-id="${esc(r.id)}">${trHTML({id: r.id, status: 'scheduled', due: DK.dueAt, recipient: DK.email})}</div>` : ''}
      <div class="dk-row center"><button class="dk-link" data-dk="lib">See all my letters</button><button class="dk-link" data-dk="fresh">Write another letter</button></div></section>`;
  }
};
function dkSetLine() {
  const t = LOOK_THEMES[draft.look], w = WORLDS[worldOf(draft)];
  return t ? `<span class="dk-set-k">I’ve set the scene</span> ${esc(t.name)} · ${esc(w.name)} · ${esc(draft.music || 'no music')} <button class="dk-link" data-dk="go" data-arg="theme">Change</button>` : '';
}
function dkExampleArt(x) { const t = LOOK_THEMES[x.d.look], E = LOOK_ENVS[t.env], S = LOOK_SEALS[t.seal]; return `<span class="dk-envart" style="background:linear-gradient(165deg,${E.c[0]},${E.c[2]})"><span style="background:radial-gradient(circle at 34% 30%,${S[0]},${S[1]} 55%,${S[2]})">${t.mark}</span></span>`; }

/* ---------- Write: one page at a time ---------- */
const dkPages = () => ['open', ...draft.scenes.map((_, i) => i), 'end'];
function dkWrite() {
  const d = draft, A = mkAuto(), pg = dkPages(); let p = DK.page; if (!pg.some(x => String(x) === String(p))) p = DK.page = 'open';
  const strip = `<nav class="dk-contents" aria-label="Pages">${pg.map((x, j) => { const here = String(x) === String(p), lab = x === 'open' ? 'Opening' : x === 'end' ? 'Final letter' : (d.scenes[x].title || `Chapter ${ROMAN[x] || x + 1}`), filled = x === 'open' ? true : x === 'end' ? !!String(d.ending || '').trim() : mkFilled(d.scenes[x]);
    return `${x === 'end' ? `<button class="dk-pg add" data-dk="addPage" aria-label="Add a chapter">＋</button>` : ''}<button class="dk-pg ${here ? 'here' : ''} ${filled ? 'filled' : ''}" data-dk="page" data-arg="${x}" ${here ? 'aria-current="page"' : ''}><em>${x === 'open' ? '✉' : x === 'end' ? '♥' : ROMAN[x] || x + 1}</em><span>${esc(lab)}</span></button>`; }).join('')}</nav>`;
  const words = [d.intro, d.ending, ...d.scenes.map(s => s.body)].join(' ').split(/\s+/).filter(Boolean).length;
  let body;
  if (p === 'open') body = `${dkHead('How does it begin?', 'The title on the first page, and a few words before the first chapter.', '2 · Write')}
    <label class="dk-field"><span>Title</span><input class="dk-in big" data-f="title" value="${esc(d.title || '')}" placeholder="${esc(A.title)}" maxlength="140" enterkeyhint="next"></label>
    <div class="dk-field"><span>Opening words</span>${rtEditor('intro', d.introHtml, d.intro, A.intro, 'dk-rt')}</div>`;
  else if (p === 'end') body = `${dkHead('If they only read one thing, what should it say?', 'The final letter: the last page they turn.', '2 · Write')}
    <div class="dk-field">${rtEditor('ending', d.endingHtml, d.ending, A.ending, 'dk-rt tall')}</div>
    ${(d.endingMore || []).map((m, i) => `<div class="dk-para"><div class="dk-row"><span class="dk-mini">Paragraph ${i + 2}</span>${dkChips('para.' + i, Object.values(LK_PARA), [LK_PARA[m.style || 'normal']], false)}<button class="dk-x" data-dk="paraDel" data-arg="${i}" aria-label="Remove paragraph">✕</button></div><textarea class="dk-in dk-grow lk-more-${m.style || 'normal'}" rows="3" data-f="para" data-i="${i}" placeholder="${m.style === 'ps' ? 'P.S. one more thing…' : 'Another paragraph…'}">${esc(m.text || '')}</textarea></div>`).join('')}
    <button class="dk-add" data-dk="paraAdd">＋ Add a paragraph <small>a P.S., a quote, a few more words</small></button>
    <div class="dk-two"><label class="dk-field"><span>Sign-off</span><select class="dk-in" data-f="signoff">${['', ...MK_SIGNOFFS].map(o => `<option value="${esc(o)}" ${o === (d.signoff || '') ? 'selected' : ''}>${o || 'None'}</option>`).join('')}</select></label><label class="dk-field"><span>Your name</span><input class="dk-in" data-f="from" value="${esc(d.from || '')}" placeholder="Your name" autocapitalize="words"></label></div>
    <div class="dk-sig">${sigOk(d.signature) ? `<button type="button" class="sig-show" data-dk="sign">${sigSVG(d.signature, lookOf(d).ink)}<small>Change your signature</small></button>` : `<button type="button" class="dk-signbtn" data-dk="sign"><span aria-hidden="true">✍</span> Draw your signature <small>optional</small></button>`}</div>`;
  else {
    const i = +p, s = d.scenes[i]; idx = i;
    const q = String(s.ask || '').trim() ? mkQ(s.ask) : 'What do you want to tell them?';
    const ph = mkPhotos(s);
    body = `<p class="dk-kick">2 · Write · Chapter ${ROMAN[i] || i + 1} of ${d.scenes.length}</p>
      <input class="dk-ask" data-f="ask" data-i="${i}" value="${esc(String(s.ask || '').replace(/\{to\}/g, mkTo()))}" placeholder="${q}" aria-label="The question for this chapter (you can rewrite it)">
      <label class="dk-field"><span>Chapter title</span><input class="dk-in" data-f="stitle" data-i="${i}" value="${esc(s.title || '')}" placeholder="${esc(MK_PROMPTS.find(x => x.q === s.ask)?.title || 'Give it a name')}" maxlength="120"></label>
      <div class="dk-field">${rtEditor('body', s.bodyHtml, s.body, s.askPh || 'Write it the way you’d say it…', 'dk-rt tall').replace('class="rt ', `data-mki="${i}" class="rt `)}</div>
      <div class="dk-photos">${ph.map((x, k) => `<figure><img src="${esc(x)}" alt="Photo ${k + 1}"><button type="button" class="dk-x" data-dk="photoDel" data-arg="${i}:${k}" aria-label="Remove photo">✕</button><button type="button" class="dk-pedit" data-dk="photoEdit" data-arg="${i}:${k}">Edit</button></figure>`).join('')}${ph.length < 4 ? `<label class="dk-addphoto"><span aria-hidden="true">＋</span><small>${ph.length ? 'Another photo' : 'Add a photo'}</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-photo="${i}" multiple></label>` : ''}</div>
      ${s.secret || DK.more.secret ? `<label class="dk-field note"><span>✉ A hidden note, tucked in for them to open</span><textarea class="dk-in dk-grow" rows="2" data-f="secret" data-i="${i}" placeholder="Something you’ve never said out loud…">${esc(s.secret || '')}</textarea></label>` : ''}
      <div class="mk-ai" id="mk-ai-${i}"></div>
      ${dkMore('chapter', 'More for this chapter', `<div class="dk-row wrap">${s.secret || DK.more.secret ? '' : '<button class="dk-chip" data-dk="secretOn">✉ Add a hidden note</button>'}<button class="dk-chip" data-dk="aiHelp" data-arg="${i}">✧ Help me write</button><button class="dk-chip" data-dk="deco" data-arg="${i}">✿ Decorate this page</button></div>
        <p class="dk-label">Page style</p>${dkChips('layoutC.' + i, ['Story', ph.length > 1 ? 'Collage' : 'Big photo', 'Quote'], [{text: 'Story', photo: 'Big photo', collage: 'Collage', quote: 'Quote'}[s.layout || 'text'] || 'Story'], false)}
        <p class="dk-label">Atmosphere for this chapter</p>${dkChips('satm.' + i, ['Same as the letter', ...Object.values(MOOD_ATMOS).map(a => a.name)], [s.atmos ? MOOD_ATMOS[s.atmos]?.name : 'Same as the letter'], false)}
        <div class="dk-row wrap"><button class="dk-chip" data-dk="move" data-arg="${i}:-1" ${i ? '' : 'disabled'}>↑ Move earlier</button><button class="dk-chip" data-dk="move" data-arg="${i}:1" ${i < d.scenes.length - 1 ? '' : 'disabled'}>↓ Move later</button><button class="dk-chip danger" data-dk="delScene" data-arg="${i}">Remove chapter</button></div>`)}`;
  }
  const add = DK.adding ? `<div class="dk-adder"><p class="dk-label">Add a chapter <small>tap a question, or ask your own</small></p><div class="dk-prompts">${MK_PROMPTS.map(x => `<button class="dk-prompt" data-dk="addPrompt" data-arg="${x.k}">${mkQ(x.q)}</button>`).join('')}<button class="dk-prompt own" data-dk="addOwn">✎ My own question</button></div></div>` : '';
  return `${strip}${add}<section class="dk-card">${body}</section><p class="dk-count" aria-live="polite">${words} words · about ${Math.max(1, Math.round(words / 170))} min to read</p>`;
}

/* ---------- Live preview ---------- */
function dkPreviewPos() {
  const s = DK.screen; if (['who', 'occasion', 'opening', 'deliver', 'sent', 'begin'].includes(s)) return 'env';
  if (s === 'write') return DK.page === 'open' ? -1 : DK.page === 'end' ? draft.scenes.length : +DK.page;
  if (s === 'review') return -1;
  return draft.scenes.findIndex(mkFilled) >= 0 ? draft.scenes.findIndex(mkFilled) : -1;
}
function dkPreview() {
  clearTimeout(DK.pt);
  const pos = DK.sheetPos ?? dkPreviewPos(), d = mkPlayableKeep(), at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]);
  const page = pos === 'env' ? mkEnvelopeHTML(draft) : mkReal(d, Math.min(+pos, draft.scenes.length));
  const side = document.querySelector('#dk-side'), mini = document.querySelector('#dk-mini');
  const box = `<div class="dk-pv ${pos === 'env' ? 'env' : ''}" style="--atmos:${atmosGradient(at.length ? at : ['candle'])}">${page}</div>`;
  if (side && getComputedStyle(side).display !== 'none') { side.innerHTML = `<p class="dk-side-k">Your letter</p>${box}<div class="dk-side-meta"><span>${esc(WORLDS[worldOf(draft)].name)}</span><span>${esc(draft.music || 'No music')}</span></div><button class="dk-cta-read" data-dk="read">▶ Read it as they will</button>`; if (pos !== 'env') mkFit(side, d); }
  if (mini && getComputedStyle(mini).display !== 'none') { mini.innerHTML = `${box}<span class="dk-mini-tap">Tap to see it</span>`; if (pos !== 'env') mkFit(mini, d); }
  const sh = document.querySelector('#dk-sheet:not([hidden]) #dk-sheet-body'); if (sh) dkSheetBody();
}
let dkPreviewSoon = () => { clearTimeout(DK.pt); DK.pt = setTimeout(dkPreview, 160); };
function dkSheetBody() {
  const body = document.querySelector('#dk-sheet-body'); if (!body) return;
  const N = draft.scenes.length, pos = DK.sheetPos ?? dkPreviewPos(), d = mkPlayableKeep(), at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]);
  body.innerHTML = `<div class="dk-pv big ${pos === 'env' ? 'env' : ''}" style="--atmos:${atmosGradient(at.length ? at : ['candle'])}">${pos === 'env' ? mkEnvelopeHTML(draft) : mkReal(d, Math.min(+pos, N))}</div>
    <div class="dk-sheet-nav">${[['env', '✳'], [-1, '✉'], ...draft.scenes.map((_, i) => [i, ROMAN[i] || i + 1]), [N, '♥']].map(([p, n]) => `<button class="${String(p) === String(pos) ? 'on' : ''}" data-dk="sheetPos" data-arg="${p}">${n}</button>`).join('')}</div>
    <button class="dk-cta-read" data-dk="read">▶ Read it as they will</button>`;
  if (pos !== 'env') mkFit(body, d);
}

/* ---------- Events ---------- */
function dkChanged() { if (typeof stSaved === 'function') stSaved(); else save(); dkPreviewSoon(); const t = document.querySelector('#dk-title'); if (t) t.textContent = dkTo() ? `For ${dkTo()}` : 'A new letter'; }
function dkInput(e) {
  const el = e.target, f = el.dataset?.f; if (el.matches('textarea.dk-grow')) dkGrow(el);
  if (!f) { if (el.closest('.rt')) { if (el.closest('.rt').dataset.field === 'intro') mkTouch('intro'); if (el.closest('.rt').dataset.field === 'ending') mkTouch('ending'); dkPreviewSoon(); } return; }
  const v = el.value, i = +el.dataset.i;
  if (f === 'to' || f === 'from') { draft[f] = v; mkSmart(); document.title = (dkTo() ? `Writing to ${dkTo()}` : 'Writing a letter') + ' · Dearloom'; }
  else if (f === 'title') { draft.title = v; mkTouch('title'); }
  else if (f === 'stitle') { draft.scenes[i].title = v; const b = document.querySelector(`.dk-pg[data-arg="${i}"] span`); if (b) b.textContent = v || `Chapter ${ROMAN[i] || i + 1}`; }
  else if (f === 'ask') draft.scenes[i].ask = v;
  else if (f === 'secret') draft.scenes[i].secret = v;
  else if (f === 'para') draft.endingMore[i].text = v;
  else if (f === 'ink') { draft.ink = v; mkTouch('ink'); }
  else if (f === 'ambVol') { draft.ambientVol = +v; if (AMB.out) AMB.out.gain.value = ambLevel(+v); }
  else if (f === 'email') { DK.email = v.trim(); return; }
  else if (f === 'due') { DK.due = v; return; }
  else if (f === 'repeat') { DK.repeat = v; return; }
  else if (f.startsWith('em.')) { emSet(f.slice(3), v); return; }
  else if (f === 'pin' || f === 'expires') { draft[f] = v; save(); return; }
  else if (f === 'signoff') draft.signoff = v;
  else return;
  dkChanged();
}
function dkChange(e) {
  const el = e.target;
  if (el.dataset?.photo != null) return dkAddPhotos(+el.dataset.photo, [...el.files]);
  if (el.dataset?.f === 'signoff') { draft.signoff = el.value; dkChanged(); }
  if (el.dataset?.f === 'repeat') DK.repeat = el.value;
  if (el.dataset?.f === 'ink') { draft.ink = el.value; mkTouch('ink'); dkChanged(); dkGo(DK.screen, {keep: true}); }
}
document.addEventListener('toggle', e => { const d = e.target; if (d.matches?.('.dk-more')) { DK.more[d.dataset.more] = d.open; if (d.open && d.dataset.more === 'email') jrMailPreview(); } }, true);
function dkClick(e) {
  const b = e.target.closest('[data-dk]'); if (!b || b.disabled) return;
  const a = b.dataset.dk, v = b.dataset.arg, f = DK_ACT[a]; if (!f) return;
  e.preventDefault(); e.stopPropagation();
  if (DK_UNDOABLE.has(a) && typeof checkpoint === 'function') checkpoint();
  f(v, b);
}
const DK_UNDOABLE = new Set(['theme', 'paper', 'border', 'typeSet', 'font', 'tfont', 'ink', 'stk', 'world', 'combo', 'atmos', 'effect', 'moment', 'envelope', 'sealColor', 'sealMark', 'occasion', 'chip', 'addPrompt', 'addOwn', 'delScene', 'move', 'photoDel', 'paraAdd', 'paraDel', 'song']);
const dkSet = (k, v, touch, keepScreen = true) => { draft[k] = v; if (touch) mkTouch(touch); dkTap(); dkChanged(); if (keepScreen) dkGo(DK.screen, {keep: true}); };
const DK_ACT = {
  go: (s, b) => { dkTap(); dkGo(s, {page: b.dataset.page ?? (s === 'write' ? DK.page : undefined)}); },
  next: () => dkNext(), back: () => dkBack(),
  page: p => { DK.adding = false; dkGo('write', {page: p === 'open' || p === 'end' ? p : +p, keep: false}); },
  addPage: () => { DK.adding = !DK.adding; dkGo('write', {keep: true}); },
  addPrompt: k => { const x = MK_PROMPTS.find(p => p.k === k); draft.scenes.push(mkBlankScene(x)); DK.adding = false; dkChanged(); dkGo('write', {page: draft.scenes.length - 1}); },
  addOwn: () => { draft.scenes.push({...mkBlankScene(), ask: ''}); DK.adding = false; dkChanged(); dkGo('write', {page: draft.scenes.length - 1}); setTimeout(() => document.querySelector('.dk-ask')?.focus(), 80); },
  delScene: a => { const i = +a, s = draft.scenes[i]; if (mkFilled(s) && !confirm(`Remove “${s.title || 'this chapter'}”? Undo can bring it back.`)) return; draft.scenes.splice(i, 1); if (!draft.scenes.length) draft.scenes.push(mkBlankScene()); dkChanged(); dkGo('write', {page: Math.min(i, draft.scenes.length - 1)}); notice('Chapter removed. Undo brings it back.'); },
  move: a => { const [i, d] = a.split(':').map(Number), j = i + d; if (j < 0 || j >= draft.scenes.length) return; const [s] = draft.scenes.splice(i, 1); draft.scenes.splice(j, 0, s); dkChanged(); dkGo('write', {page: j}); },
  secretOn: () => { DK.more.secret = true; dkGo('write', {keep: true}); setTimeout(() => document.querySelector('[data-f="secret"]')?.focus(), 60); },
  aiHelp: a => mkAI(+a),
  aiUse: a => { const i = +a, t = MK.ai?.[i]; if (!t) return; const s = draft.scenes[i]; s.body = t; delete s.bodyHtml; MK.ai[i] = ''; dkChanged(); dkGo('write', {keep: true}); },
  aiNo: a => { MK.ai[+a] = ''; const bx = document.querySelector(`#mk-ai-${a}`); if (bx) bx.innerHTML = ''; },
  photoDel: a => { const [i, k] = a.split(':').map(Number), s = draft.scenes[i], ph = mkPhotos(s); ph.splice(k, 1); mkSetPhotos(s, ph); dkChanged(); dkGo('write', {keep: true}); },
  photoEdit: a => { const [i, k] = a.split(':').map(Number); mkDecoOpen(i, {photos: true, k}); },
  deco: p => mkDecoOpen(+p),
  sign: () => sigOpen('draft'),
  paraAdd: () => { draft.endingMore = draft.endingMore || []; draft.endingMore.push({text: '', style: 'normal'}); dkChanged(); dkGo('write', {keep: true}); setTimeout(() => [...document.querySelectorAll('[data-f="para"]')].pop()?.focus(), 60); },
  paraDel: a => { draft.endingMore.splice(+a, 1); dkChanged(); dkGo('write', {keep: true}); },
  occasion: o => { draft.occasion = moodList(draft.occasion)[0] === o ? [] : [o]; mkSmart(); dkTap(); dkChanged(); dkGo('occasion', {keep: true}); },
  chip: (v, b) => {
    const f = b.dataset.f, multi = b.dataset.multi === 'true';
    if (f === 'relation') { const full = MK_RELATIONS.find(r => r.replace(/^My /, '') === v) || v, cur = moodList(draft.relation); draft.relation = cur.includes(full) ? cur.filter(x => x !== full) : [...cur, full]; }
    else if (f === 'tone') { const cur = moodList(draft.tone); draft.tone = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; mkSmart(); }
    else if (f.startsWith('para.')) { const i = +f.slice(5); draft.endingMore[i].style = Object.keys(LK_PARA).find(k => LK_PARA[k] === v) || 'normal'; }
    else if (f.startsWith('layoutC.')) { const i = +f.slice(8); draft.scenes[i].layout = {Story: 'text', 'Big photo': 'photo', Collage: 'collage', Quote: 'quote'}[v]; }
    else if (f.startsWith('satm.')) { const i = +f.slice(5); draft.scenes[i].atmos = Object.keys(MOOD_ATMOS).find(k => MOOD_ATMOS[k].name === v) || ''; }
    else if (f === 'sprinkleC') draft.sprinkle = v === 'Lots' ? 'lots' : 'few';
    else if (f === 'paperC') draft.paperSound = v === 'Off' ? 'off' : 'on';
    else if (f === 'fxLevelC') draft.fxLevel = {Gentle: 'gentle', 'Just right': 'normal', Lots: 'lots'}[v];
    else if (f === 'ambC') { draft.ambient = v === 'Match the world' ? 'auto' : v === 'No sound' ? 'off' : Object.keys(AMB_TYPES).find(k => AMB_TYPES[k] === v); if (AMB.on) { ambStop(); } }
    dkTap(); dkChanged(); dkGo(DK.screen, {keep: true});
  },
  theme: k => { mkTouch('look'); mkApplyTheme(k, true); dkTap(); dkChanged(); dkGo('theme', {keep: true}); },
  paper: k => { const P = LOOK_PAPERS[k], L = lookOf(draft); draft.paper = k; mkTouch('paper'); if (!mkT().ink) { const lum = bkLum(L.ink); if (P.dark && lum < .5) draft.ink = '#f1e2bd'; else if (!P.dark && lum > .6) draft.ink = '#2e231b'; } dkTap(); dkChanged(); dkGo('paper', {keep: true}); },
  border: k => dkSet('border', k, 'border'),
  typeSet: k => { const s = DK.typeSets.find(x => x.v === k); if (!s) return; Object.assign(draft, {font: s.f, titleFont: s.h, ink: s.ink}); mkTouch('font', 'tfont', 'ink'); dkTap(); dkChanged(); dkGo('type', {keep: true}); },
  font: k => dkSet('font', k, 'font'), tfont: k => dkSet('titleFont', k, 'tfont'), ink: c => dkSet('ink', c, 'ink'),
  stk: k => { const t = LOOK_THEMES[draft.look]; if (k === 'none') { draft.sprinkle = 'none'; } else if (k === 'theme' && t) { draft.decor = t.stickers.slice(0, 4); draft.sprinkle = draft.sprinkle === 'none' ? 'few' : draft.sprinkle || 'few'; } else { if (draft.sprinkle === 'none') draft.sprinkle = 'few'; DK.more.picker = true; if (!(draft.decor || []).length) draft.decor = []; } mkTouch('stickers'); dkTap(); dkChanged(); dkGo('stickers', {keep: true}); },
  world: k => { draft.world = k; draft.readerStyle = 'journey'; mkTouch('world'); dkTap(); dkChanged(); dkGo('world', {keep: true}); },
  tryWorld: () => dkRead(),
  combo: v => { const [a, e] = v.split('|'); draft.atmos = [a]; draft.effect = e; mkTouch('atmos', 'effect'); dkTap(); dkChanged(); dkGo('mood', {keep: true}); },
  atmos: k => { const cur = moodList(draft.atmos).filter(x => MOOD_ATMOS[x]); draft.atmos = cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k].slice(-3); if (!draft.atmos.length) draft.atmos = [k]; mkTouch('atmos'); dkTap(); dkChanged(); dkGo('mood', {keep: true}); },
  effect: k => dkSet('effect', k, 'effect'),
  ambTry: () => { if (AMB.on) { ambStop(); return dkGo('mood', {keep: true}); } const k = ambChoice(draft); if (!k) return notice('Ambient sound is off. Pick one under More options.'); ambStart(k, draft.ambientVol ?? .5); clearTimeout(DK.ambT); DK.ambT = setTimeout(() => { ambStop(); if (DK.screen === 'mood') dkGo('mood', {keep: true}); }, 12000); dkGo('mood', {keep: true}); },
  song: k => { draft.music = k; mkTouch('music'); if (!k) { stopMusic(); SP.playing = null; } dkTap(); dkChanged(); dkGo('music', {keep: true}); },
  play: k => { if (SP.playing === k && musicActive()) { stopMusic(); SP.playing = null; } else { playMusic(k, {...draft, music: k}); SP.playing = k; } dkGo('music', {keep: true}); },
  moment: k => dkSet('moment', k, 'moment'), envelope: k => dkSet('envelope', k, 'env'), sealColor: k => dkSet('sealColor', k, 'seal'), sealMark: k => dkSet('sealMark', k, 'mark'),
  when: k => { const em = document.querySelector('#dk-to-email'); if (em) DK.email = em.value.trim(); DK.when = k; dkTap(); dkGo('deliver', {keep: true}); },
  login: async (mode, btn) => { await uiWith(btn, mode === 'register' ? 'Creating…' : 'Signing in…', async () => { try { session = await api(mode, {email: document.querySelector('#dk-email').value, password: document.querySelector('#dk-pw').value}); localStorage.setItem('unfoldSession', JSON.stringify(session)); account(); kpQueue(200); notice('Signed in. You’re ready to send.'); dkGo('deliver', {keep: true}); } catch (e) { notice(e.message); } }); },
  seal: (a, btn) => dkSeal(btn),
  paperTry: () => { const v0 = typeof viewData !== 'undefined' ? viewData : null; viewData = {paperSound: 'on'}; const was = PS.muted; PS.muted = false; ['seal', 'unfold', 'turn'].forEach((k, i) => setTimeout(() => { PS.last[k] = 0; paperSound(k); if (i === 2) { viewData = v0; PS.muted = was; } }, i * 1100)); },
  deskSound: (a, b) => { let on; try { on = localStorage.getItem('unfoldDeskSound') === 'off'; localStorage.setItem('unfoldDeskSound', on ? 'on' : 'off'); } catch (e) {} b.textContent = on ? '♪ Desk sounds: on' : '♪ Desk sounds: off'; if (on) paperSound('pick', {where: 'desk'}); },
  desk: k => { try { localStorage.setItem('unfoldDeskTheme', k); } catch (e) {} dkDeskApply(); document.querySelectorAll('.dk-desk').forEach(b => { const on = b.dataset.arg === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); dkTap(); },
  read: () => dkRead(), keep: () => { kpDownloads(mkPlayable()); }, history: () => kpVersions(),
  save: (a, b) => kpSaveNow(b),
  undo: () => { if (!undoStack.length) return notice('Nothing to undo yet.'); historyStep(true); }, redo: () => { if (!redoStack.length) return notice('Nothing to redo.'); historyStep(false); },
  menu: (a, b) => { const m = document.querySelector('#dk-menu'), open = m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', open); if (open) setTimeout(() => addEventListener('click', function off(ev) { if (!ev.target.closest('#dk-menu,[data-dk=menu]')) { m.hidden = true; b.setAttribute('aria-expanded', false); removeEventListener('click', off, true); } }, true), 0); },
  sheet: () => { DK.sheetPos = null; const s = document.querySelector('#dk-sheet'); s.hidden = false; requestAnimationFrame(() => s.classList.add('open')); dkSheetBody(); },
  sheetClose: () => { const s = document.querySelector('#dk-sheet'); s.classList.remove('open'); setTimeout(() => { s.hidden = true; DK.sheetPos = null; }, 250); },
  sheetPos: p => { DK.sheetPos = p === 'env' ? 'env' : +p; dkSheetBody(); },
  exit: () => { save(); stopMusic(); ambStop(); DK.active = false; document.body.classList.remove('dk-mode'); delete document.body.dataset.desk; document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#14100c'); document.title = 'Dearloom · Letters worth keeping'; home(); },
  fresh: () => { if (mkHasWork(draft) && !confirm('Start a new letter? This one stays saved in My letters (if you’re signed in) and as your previous draft.')) return; dkBegin(); },
  freshGo: () => { mkFresh0(); dkGo('who', {page: 'open'}); },
  example: k => { mkFresh0(); draft = dkExampleLetter(k); save(); dkGo('who', {page: 'open'}); notice('Example opened. Add their name, then change any words you like.'); },
  resume: () => dkOpen(), lib: () => { DK.active = false; library(); }
};
function mkFresh0() { if (mkHasWork(draft)) { try { localStorage.setItem('unfoldDraftPrevious', JSON.stringify(draft)); } catch (e) {} } id = null; draft = mkNewLetter(); draft.mk.v = 2; idx = 0; DK.page = 'open'; save(); try { localStorage.removeItem('unfoldDirty'); } catch (e) {} }
async function dkAddPhotos(i, files) {
  const s = draft.scenes[i]; if (!s) return; const ph = mkPhotos(s), label = document.querySelector('.dk-addphoto small'); if (label) label.textContent = 'Adding…';
  if (typeof checkpoint === 'function') checkpoint();
  for (const f of files.slice(0, 4 - ph.length)) { const src = await new Promise(r => imgShrink(f, r)); if (src) ph.push(src); }
  mkSetPhotos(s, ph); dkChanged(); dkGo('write', {keep: true});
}
function dkRead() { save(); const sc = DK.screen; jrPreviewFrom(mkPlayable(), () => dkGo(sc, {keep: true, push: false})); }
async function dkSeal(btn) {
  if (!session) { document.querySelector('#dk-email')?.focus(); return notice('Sign in first, just above, so we can deliver it.'); }
  const W = DK.when || 'now', em = (document.querySelector('#dk-to-email')?.value || DK.email || '').trim(); DK.email = em;
  if (W !== 'link' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { const el = document.querySelector('#dk-to-email'); el?.classList.add('dk-nudge'); el?.focus(); return notice('Add their email address.'); }
  let due = Date.now() / 1000;
  if (W === 'date') { const v = document.querySelector('#dk-due')?.value || DK.due; if (!v) { document.querySelector('#dk-due')?.focus(); return notice('Pick a date and time.'); } due = new Date(v).getTime() / 1000; if (due < Date.now() / 1000 - 60) return notice('That time has passed. Pick a future date.'); }
  mkPrune(true);
  await uiWith(btn, 'Sealing…', async () => {
    const r = await persist(W === 'link' ? 'published' : 'scheduled', {recipient: W === 'link' ? '' : em, due, repeat: W === 'date' ? Number(DK.repeat || 0) || 0 : 0});
    if (!r) return;
    DK.sentResult = r; DK.dueAt = due; DK.when = W; dkTap(); dkGo('sent');
    if (W === 'link') return;
    let k = 0; const tick = async () => { const box = document.querySelector('.tr-live'); if (!box) return; const st = await trRefresh(r.id, box); k++; if (st && (st.status === 'failed' || (st.sent_at && (st.mail || k > 6)))) return; if (k < 30) setTimeout(tick, k < 6 ? 4000 : 10000); };
    setTimeout(tick, W === 'now' ? 2500 : 1500);
  });
}
function dkBegin() { dkShell(); DK.screen = 'begin'; const st = document.querySelector('#dk-stage'); st.innerHTML = `<div class="dk-screen in">${DK_VIEW.begin()}</div>`; document.querySelector('.dk').dataset.screen = 'begin'; ['#dk-tabs', '#dk-bar'].forEach(s => { const e = document.querySelector(s); if (e) e.innerHTML = dkTabsHTML('who', s === '#dk-tabs' ? 'rail' : 'bar'); }); document.querySelector('#dk-title').textContent = 'A new letter'; scrollTo(0, 0); dkPreview(); }

/* ---------- Save status, in words ---------- */
{ const k0 = kpStatus; kpStatus = function (t, cls) {
  const box = document.querySelector('#dk-state'), m = document.querySelector('#dk-state-m');
  if (!box && !m) return k0.apply(this, arguments);
  const warn = cls === 'warn', busy = cls === 'busy', state = warn ? 'warn' : busy ? 'busy' : session ? 'ok' : 'local';
  const txt = warn ? 'Not in your account yet · safe on this device' : busy ? 'Saving…' : session ? 'Saved' : 'Saved on this device';
  if (box) { box.dataset.state = state; box.innerHTML = `<i aria-hidden="true"></i><span>${txt}</span>${warn ? '<button class="dk-link" data-dk="save">Retry</button>' : ''}${!session && !busy ? '<button class="dk-link" onclick="DK.active=false;auth()">Sign in to keep it safe</button>' : ''}`; }
  if (m) { m.dataset.state = state; m.textContent = txt; }
}; }

/* ---------- Entry points ---------- */
askStart = function () { dkBegin(); };
creation = () => askStart();
studio = function () { if (DK.active && document.querySelector('.dk') && DK.screen && DK.screen !== 'begin') return dkGo(DK.screen, {keep: true, push: false}); if (!mkHasWork(draft)) return dkBegin(); dkOpen(); };
{ const s0 = spSave; spSave = function () { s0.apply(this, arguments); if (DK.active && !SP.obj) { mkTouch('music'); dkChanged(); } }; }
{ const c0 = dcClose; dcClose = function () { c0.apply(this, arguments); if (DK.active) dkGo(DK.screen, {keep: true, push: false}); }; }
{ const h0 = home; home = function () {
  DK.active = false; document.body.classList.remove('dk-mode'); document.title = 'Dearloom · Letters worth keeping';
  const r = h0.apply(this, arguments);
  /* A shelf of real letters, readable right here. */
  const hero = document.querySelector('.lib-hero');
  if (hero && !document.querySelector('.hm-shelf')) {
    hero.insertAdjacentHTML('afterend', `<section class="lib-section hm-shelf" aria-labelledby="hm-shelf-h">
      <p class="lib-kicker">Read one first</p>
      <h2 class="lib-h2" id="hm-shelf-h">Five letters, <em>five little worlds.</em></h2>
      <p class="lib-lead">Each one opens exactly as it would for them: the envelope, the seal, the song. Then make it yours: every word can change.</p>
      <div class="hm-ex">${DK_EXAMPLES.map(x => `<article class="hm-card lk-${x.d.look}"><button class="hm-card-env" data-hm="read" data-k="${x.k}" aria-label="Read ${esc(x.name)}">${dkExampleArt(x)}<span class="hm-world">${esc(WORLDS[x.d.world]?.name || '')}</span></button>
        <h3>${esc(x.name)}</h3><p>${esc(x.blurb)}</p><div class="hm-card-cta"><button class="hm-read" data-hm="read" data-k="${x.k}">▶ Read it</button><button class="hm-use" data-hm="use" data-k="${x.k}">Make it yours</button></div></article>`).join('')}</div></section>`);
    const ex = document.querySelector('.lib-cta .ghost'); if (ex) { ex.textContent = 'Read an example'; ex.onclick = () => dkHomeRead('just'); }
  }
  return r;
}; }
function dkHomeRead(k) { const d = dkExampleLetter(k); d.to = DK_EXAMPLES.find(e => e.k === k)?.reader || 'you'; d.from = d.from || 'Me'; jrPreviewFrom(d, () => { home(); setTimeout(() => document.querySelector('.hm-shelf')?.scrollIntoView({block: 'start'}), 30); }); }
document.addEventListener('click', e => { const b = e.target.closest('[data-hm]'); if (!b) return; e.preventDefault(); if (b.dataset.hm === 'read') dkHomeRead(b.dataset.k); else { mkFresh0(); draft = dkExampleLetter(b.dataset.k); save(); dkGo('who', {page: 'open'}); notice('Example opened. Add their name, then change any words you like.'); } });
for (const n of ['library', 'auth', 'delivery', 'templates']) { const f = window[n]; if (typeof f === 'function') window[n] = function (...a) { DK.active = false; document.body.classList.remove('dk-mode'); document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#14100c'); return f.apply(this, a); }; }
{ const p0 = preview; preview = function () { document.body.classList.remove('dk-mode'); return p0.apply(this, arguments); }; }
{ const m0 = mkChanged; mkChanged = function () { if (DK.active) return dkChanged(); return m0.apply(this, arguments); }; }
/* Keyboard: save, undo, close. */
addEventListener('keydown', e => {
  if (!DK.active || !document.querySelector('.dk')) return;
  const mod = e.ctrlKey || e.metaKey, typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable;
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); kpSaveNow(); }
  else if (mod && !typing && e.key.toLowerCase() === 'z') { e.preventDefault(); DK_ACT[e.shiftKey ? 'redo' : 'undo'](); }
  else if (e.key === 'Escape' && !document.querySelector('#dk-sheet')?.hidden) DK_ACT.sheetClose();
});
addEventListener('resize', () => { if (DK.active) dkPreviewSoon(); });
;
/* ################################################################
   v18 · Instant live preview
   Words appear in the preview as you type, on the very next frame.
   A normal keystroke only swaps the parts of the page that changed (the
   paragraph you're typing in). Photos, stickers and the page itself stay
   put, so nothing flickers or reloads. A full redraw happens only when
   you move to another page or change the look.
   ################################################################ */
/* A light copy for the preview: no deep copy of photos on every frame. */
mkPlayableKeep = function () {
  const x = {...draft, scenes: (draft.scenes || []).map(s => ({...s}))}, A = mkAuto(x);
  if (!String(x.title || '').trim()) x.title = A.title; if (!String(x.intro || '').trim()) x.intro = A.intro; if (!String(x.ending || '').trim()) x.ending = A.ending;
  return x;
};
const dkLookKey = (pos) => JSON.stringify([pos, draft.look, draft.paper, draft.border, draft.font, draft.titleFont, draft.ink, draft.world, draft.atmos, draft.decor, draft.sprinkle, draft.effect, draft.envelope, draft.sealColor, draft.sealMark, (draft.decoPages || draft.deco || null) && JSON.stringify(draft.decoPages || draft.deco), draft.scenes?.length, draft.lang]);
function dkRefit(host) {
  host.querySelectorAll('.mk-realbox').forEach(b => { const r = b.firstElementChild, k = Math.min(1, b.clientWidth / MK_PAGE_W); if (!k) return; r.style.transform = `scale(${k})`; b.style.height = Math.ceil(r.offsetHeight * k) + 'px'; });
}
/* Swap only the changed parts of the page's text; true if that was enough. */
function dkPatch(host, d, pos) {
  const paper = host.querySelector('.mk-real .jr-paper'); if (!paper) return false;
  const keep = viewData; let inner; viewData = d;
  try { inner = bkInner(pos, {i: 1}); } catch (e) { return false; } finally { viewData = keep; }
  const tmp = document.createElement('div'); tmp.innerHTML = inner.html;
  /* The border and hand-placed decorations are added when the page is dressed; leave them be. */
  const dressed = el => el.matches?.('.lk-b,.lk-deco,.lk-di');
  const oldKids = [...paper.children].filter(el => !dressed(el)), newKids = [...tmp.children].filter(el => !dressed(el));
  if (oldKids.length !== newKids.length) return false;
  for (let i = 0; i < newKids.length; i++) if (oldKids[i].outerHTML !== newKids[i].outerHTML) oldKids[i].replaceWith(newKids[i]);
  return true;
}
dkPreview = function () {
  clearTimeout(DK.pt);
  const pos = DK.sheetPos ?? dkPreviewPos(), at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]);
  const p = pos === 'env' ? 'env' : Math.min(+pos, draft.scenes.length), key = dkLookKey(p), d = mkPlayableKeep();
  const side = document.querySelector('#dk-side'), mini = document.querySelector('#dk-mini');
  const targets = [];
  if (side && getComputedStyle(side).display !== 'none') targets.push([side, 'side']);
  if (mini && getComputedStyle(mini).display !== 'none') targets.push([mini, 'mini']);
  for (const [host, kind] of targets) {
    const pv = host.querySelector('.dk-pv');
    if (pv && pv.dataset.key === key && p !== 'env') {
      if (dkPatch(host, d, p)) { dkRefit(host); if (kind === 'side') { const m = host.querySelector('.dk-side-meta'); if (m) m.innerHTML = `<span>${esc(WORLDS[worldOf(draft)].name)}</span><span>${esc(draft.music || 'No music')}</span>`; } continue; }
    }
    const page = p === 'env' ? mkEnvelopeHTML(draft) : mkReal(d, p);
    const box = `<div class="dk-pv ${p === 'env' ? 'env' : ''}" data-key="${esc(key)}" style="--atmos:${atmosGradient(at.length ? at : ['candle'])}">${page}</div>`;
    host.innerHTML = kind === 'side' ? `<p class="dk-side-k">Your letter</p>${box}<div class="dk-side-meta"><span>${esc(WORLDS[worldOf(draft)].name)}</span><span>${esc(draft.music || 'No music')}</span></div><button class="dk-cta-read" data-dk="read">▶ Read it as they will</button>` : `${box}<span class="dk-mini-tap">Tap to see it</span>`;
    if (p !== 'env') mkFit(host, d);
  }
  const sh = document.querySelector('#dk-sheet:not([hidden]) #dk-sheet-body'); if (sh) dkSheetBody();
};
;
/* ################################################################
   v18 · A real word processor at the desk
   The full toolbar sits above the text you're writing (sticky as you
   scroll), and a small bar pops up whenever you select words: bold,
   italic, underline, strikethrough, ink colour, highlight, size and the
   letter fonts. Everything is cleaned before anyone else sees it.
   ################################################################ */
const DK_BUBBLE_FONTS = [['Handwritten', 'Caveat'], ['Neat hand', 'Patrick Hand'], ['Flowing', 'Dancing Script'], ['Calligraphy', 'Pinyon Script'], ['Typewriter', 'Special Elite'], ['Elegant', 'Playfair Display'], ['Book', 'Literata']];
function rtDivider() { if (!rtRestore()) return; checkpoint(); document.execCommand('insertHTML', false, '<hr><p><br></p>'); rtInput(RT.el); }
function rtSizeStep(dir) {
  if (!rtRestore()) return;
  const n = parseFloat(getComputedStyle(getSelection().anchorNode?.parentElement || RT.el).fontSize) || RT_BASE;
  const list = RT_SIZES, i = list.findIndex(x => x >= Math.round(n * RT_BASE / (parseFloat(getComputedStyle(RT.el).fontSize) || RT_BASE)));
  const next = list[Math.max(0, Math.min(list.length - 1, (i < 0 ? 4 : i) + dir))];
  rtSize(next);
}
/* The full bar: the existing toolbar, plus a divider button. */
function dkToolbar() {
  return rtBar().replace('<button type="button" class="rt-b rt-word"', `<button type="button" class="rt-b" onmousedown="event.preventDefault()" onclick="rtDivider()" title="Decorative divider" aria-label="Decorative divider"><svg viewBox="0 0 20 20"><path d="M2 10h5M13 10h5"/><path d="M10 7.5l2.5 2.5-2.5 2.5-2.5-2.5z"/></svg></button><button type="button" class="rt-b rt-word"`);
}
{ const g0 = dkGo; dkGo = function (screen) {
  const r = g0.apply(this, arguments);
  if (DK.screen === 'write') {
    const first = document.querySelector('.dk-card .dk-rt')?.closest('.dk-field');
    if (first && !document.querySelector('#rt-bar')) first.insertAdjacentHTML('beforebegin', dkToolbar().replace('class="rt-bar"', 'class="rt-bar dk-bar-tools"'));
  }
  return r;
}; }
/* The bubble that pops up over a selection. */
function dkBubbleHTML() {
  const b = (act, ic, label, state) => `<button type="button" onmousedown="event.preventDefault()" onclick="${act}" aria-label="${label}" title="${label}"${state ? ` data-state="${state}"` : ''}>${ic}</button>`;
  return `<div class="dk-bubble" id="dk-bubble" role="toolbar" aria-label="Format selection" hidden>
    ${b("rtCmd('bold')", '<b>B</b>', 'Bold', 'bold')}${b("rtCmd('italic')", '<i>I</i>', 'Italic', 'italic')}${b("rtCmd('underline')", '<u>U</u>', 'Underline', 'underline')}${b("rtCmd('strikeThrough')", '<s>S</s>', 'Strikethrough', 'strikeThrough')}
    <span class="dk-bsep"></span>${b('rtSizeStep(-1)', 'A<small>−</small>', 'Smaller')}${b('rtSizeStep(1)', 'A<small>+</small>', 'Bigger')}
    <span class="dk-bsep"></span>${RT_COLORS.slice(0, 6).map(c => `<button type="button" class="dk-bsw" onmousedown="event.preventDefault()" onclick="rtCmd('foreColor','${c}')" style="--c:${c}" aria-label="Ink colour ${c}" title="Ink"></button>`).join('')}
    <button type="button" class="dk-bsw hl" onmousedown="event.preventDefault()" onclick="rtCmd('hiliteColor','#fff1a8')" aria-label="Highlight" title="Highlight"></button>
    <span class="dk-bsep"></span><select aria-label="Letter font" onmousedown="RT.keepSel=1" onchange="rtFont(this.value);this.selectedIndex=0"><option value="">Font</option>${DK_BUBBLE_FONTS.map(([n, f]) => `<option value="${f}" style="font-family:'${f}'">${n}</option>`).join('')}</select>
  </div>`;
}
function dkBubble() {
  let bub = document.querySelector('#dk-bubble');
  const sel = getSelection(), host = RT.el && document.querySelector('.dk') && RT.el.closest('.dk');
  if (!host || !sel.rangeCount || sel.isCollapsed || !RT.el.contains(sel.anchorNode)) { if (bub && !bub.matches(':focus-within')) bub.hidden = true; return; }
  if (!bub) { document.querySelector('.dk').insertAdjacentHTML('beforeend', dkBubbleHTML()); bub = document.querySelector('#dk-bubble'); }
  const r = sel.getRangeAt(0).getBoundingClientRect(); if (!r.width && !r.height) return;
  bub.hidden = false;
  const touch = matchMedia('(pointer:coarse)').matches, bw = bub.offsetWidth, bh = bub.offsetHeight;
  /* On phones the system's copy/paste menu sits above the selection, so ours goes below. */
  let top = touch ? r.bottom + 12 : r.top - bh - 10; if (top < 8) top = r.bottom + 10; if (top + bh > innerHeight - 8) top = Math.max(8, r.top - bh - 10);
  const left = Math.max(8, Math.min(innerWidth - bw - 8, r.left + r.width / 2 - bw / 2));
  bub.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  bub.querySelectorAll('[data-state]').forEach(x => { let on = false; try { on = document.queryCommandState(x.dataset.state); } catch (e) {} x.classList.toggle('on', on); });
}
document.addEventListener('selectionchange', () => { cancelAnimationFrame(DK.bubT); DK.bubT = requestAnimationFrame(dkBubble); });
addEventListener('scroll', () => { const b = document.querySelector('#dk-bubble'); if (b && !b.hidden) dkBubble(); }, {passive: true});
;
/* ################################################################
   v18 · Real wax at the desk, on envelopes and on the home page
   ################################################################ */
{ const m0 = mkEnvelopeHTML; mkEnvelopeHTML = function (d) {
  const L = lookOf(d), S = LOOK_SEALS[L.seal];
  return m0.apply(this, arguments).replace(/<span class="seal">[\s\S]*?<\/span><\/div>$/, `<span class="seal dl-real">${dlWaxSVG({colors: S, mark: L.mark, seed: d._sid || d.title || 'env'})}</span></div>`);
}; }
dkExampleArt = function (x) {
  const t = LOOK_THEMES[x.d.look], E = LOOK_ENVS[t.env], S = LOOK_SEALS[t.seal];
  return `<span class="dk-envart" style="background:linear-gradient(165deg,${E.c[0]},${E.c[2]})"><span class="dl-real">${dlWaxSVG({colors: S, mark: t.mark, seed: x.k})}</span></span>`;
};
function dkWaxBackgrounds() {
  const r = document.documentElement.style, W = LOOK_SEALS.wine;
  if (!r.getPropertyValue('--wax-tab')) { r.setProperty('--wax-tab', dlWaxURL({colors: W, seed: 'tab', shadow: false})); r.setProperty('--wax-tick', dlWaxURL({colors: W, seed: 'tick', shadow: false})); }
}
{ const g0 = dkGo; dkGo = function () {
  dkWaxBackgrounds(); const r = g0.apply(this, arguments);
  const L = lookOf(draft), S = LOOK_SEALS[L.seal], seed = draft._sid || draft.title || 'send';
  document.querySelectorAll('.dk .dk-wax').forEach(w => { w.innerHTML = dlWaxSVG({colors: S, mark: L.mark, seed, shadow: false}); w.classList.add('dl-real'); });
  document.querySelectorAll('.dk-sent .seal-stamp').forEach(w => { w.innerHTML = dlWaxSVG({colors: S, mark: L.mark, seed}); w.classList.add('dl-real'); });
  return r;
}; }
{ const b0 = dkBegin; dkBegin = function () { dkWaxBackgrounds(); return b0.apply(this, arguments); }; }
;
/* ################################################################
   v18 · Home page: an envelope that opens as you scroll
   The seal cracks, the flap swings open and the letter slides out.
   Tap the seal to open it without scrolling; with less motion it simply
   shows open. One value (--p, 0→1) drives everything with transforms,
   so scrolling stays smooth.
   ################################################################ */
function hmEnvelopeHTML() {
  const wax = dlWaxSVG({colors: LOOK_SEALS.wine, mark: '✳', seed: 'home'});
  return `<div class="hm-env" style="--p:0" role="img" aria-label="A sealed envelope that opens to reveal a handwritten letter">
    <div class="hm-env-back"></div>
    <div class="hm-letter"><p class="hm-l-k">A letter, kept</p><p class="hm-l-t">Dear you,</p><p class="hm-l-b">Some words deserve more than a message. These ones are for keeping.</p><i></i><i></i><i class="s"></i><p class="hm-l-sig">with love, always</p></div>
    <div class="hm-env-front"><span class="hm-stamp" aria-hidden="true"><b>✳</b><small>Dearloom · 1st class</small></span><span class="hm-postmark" aria-hidden="true"></span><span class="hm-to">For someone special</span></div>
    <div class="hm-env-flap"></div>
    <button class="hm-seal" aria-label="Break the seal"><span class="h l">${wax}</span><span class="h r">${wax}</span><svg class="dl-crack" viewBox="0 0 100 100" aria-hidden="true"><polyline points="${DL_CRACK}"/></svg></button>
    <p class="hm-hint">Scroll, or tap the seal</p></div>`;
}
const HM = {raf: 0, auto: 0};
function hmEnvSet(p) {
  const env = document.querySelector('.hm-env'); if (!env) return;
  p = Math.max(0, Math.min(1, p)); env.style.setProperty('--p', p.toFixed(4));
  env.classList.toggle('cracked', p > .06); env.classList.toggle('up', p > .27); env.classList.toggle('out', p > .45);
}
function hmEnvScroll() {
  if (HM.auto) return;
  const env = document.querySelector('.hm-env'), hero = document.querySelector('.lib-hero'); if (!env || !hero) return;
  cancelAnimationFrame(HM.raf); HM.raf = requestAnimationFrame(() => { const h = hero.offsetHeight || innerHeight; hmEnvSet(Math.max(+env.dataset.min || 0, scrollY / (h * .5))); });
}
function hmEnvOpen() {
  const env = document.querySelector('.hm-env'); if (!env) return;
  const from = +getComputedStyle(env).getPropertyValue('--p') || 0, t0 = performance.now(), dur = dlCalm() ? 1 : 2200;
  HM.auto = 1; env.dataset.min = 1;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; hmEnvSet(from + (1 - from) * e); if (k < 1) requestAnimationFrame(step); else HM.auto = 0; };
  requestAnimationFrame(step);
  try { psPlay?.('wax'); setTimeout(() => psPlay?.('slide'), 700); } catch (e) {}
}
{ const h1 = home; home = function () {
  const r = h1.apply(this, arguments);
  const art = document.querySelector('.lib-hero .lib-art');
  if (art && !art.querySelector('.hm-env')) {
    art.querySelector('svg[role=img]')?.remove();
    art.insertAdjacentHTML('beforeend', hmEnvelopeHTML());
    art.querySelector('.hm-seal').addEventListener('click', hmEnvOpen);
    if (dlCalm()) { const e = art.querySelector('.hm-env'); e.dataset.min = 1; hmEnvSet(1); } else hmEnvSet(0);
  }
  return r;
}; }
addEventListener('scroll', hmEnvScroll, {passive: true});
;
/* ################################################################
   v18 · The quiet helper (AI via Groq)
   A small ✧ beside each text box: ideas when you're stuck, or polish
   your own words (fix, warmer, shorter, more poetic) in the language you
   wrote in: English, Urdu or Roman Urdu. Results are always suggestions
   you accept or dismiss; nothing is replaced without you.
   On the occasion screen, the picks made for the letter are explained,
   and it can suggest chapter questions to add with one tap.
   It never writes the letter for you.
   ################################################################ */
const DK_AI_STYLES = [['ideas', '✧ Ideas when I’m stuck'], ['fix', 'Fix spelling & grammar'], ['warmer', 'Make it warmer'], ['shorter', 'Make it shorter'], ['poetic', 'Make it more poetic']];
function dkAIContext(field) {
  const occ = moodList(draft.occasion).join(', ') || 'no particular occasion', tone = moodList(draft.tone).join(', ') || 'not set', rel = moodList(draft.relation).join(', ') || 'not set';
  let page = 'the opening of the letter';
  if (field === 'ending') page = 'the final page of the letter';
  if (field === 'body') { const s = draft.scenes[idx] || {}; page = `a chapter${s.title ? ' titled "' + s.title + '"' : ''}${s.ask ? ', answering the question "' + String(s.ask).replace(/\{to\}/g, dkTo() || 'them') + '"' : ''}`; }
  return `Letter to: ${dkTo() || 'someone dear'}. They are the writer's: ${rel}. Occasion: ${occ}. Tone: ${tone}. This is ${page}.`;
}
function dkAIButtons() {
  document.querySelectorAll('.dk-card .dk-rt').forEach(ed => {
    const field = ed.closest('.dk-field'); if (!field || field.querySelector('.dk-ai-btn')) return;
    field.style.position = 'relative';
    field.insertAdjacentHTML('afterbegin', `<button type="button" class="dk-ai-btn" data-ai-for="${ed.dataset.field}" aria-haspopup="menu" aria-expanded="false" title="Writing help">✧ Help</button>`);
  });
}
{ const g0 = dkGo; dkGo = function () { const r = g0.apply(this, arguments); if (DK.screen === 'write') dkAIButtons(); if (DK.screen === 'occasion') dkRecoCard(); return r; }; }
document.addEventListener('click', async e => {
  const btn = e.target.closest('.dk-ai-btn');
  if (btn) {
    e.preventDefault(); const open = document.querySelector('.dk-ai-menu'); if (open) { open.remove(); if (open.dataset.for === btn.dataset.aiFor) return; }
    btn.setAttribute('aria-expanded', 'true');
    btn.insertAdjacentHTML('afterend', `<div class="dk-ai-menu" role="menu" data-for="${btn.dataset.aiFor}">${DK_AI_STYLES.map(([k, n]) => `<button type="button" role="menuitem" data-ai-style="${k}">${n}</button>`).join('')}<small>Suggestions only. Your words stay yours.</small></div>`);
    return;
  }
  const item = e.target.closest('[data-ai-style]');
  if (item) { e.preventDefault(); const menu = item.closest('.dk-ai-menu'); const field = menu.dataset.for; menu.remove(); return dkAIRun(field, item.dataset.aiStyle); }
  if (!e.target.closest('.dk-ai-menu')) document.querySelector('.dk-ai-menu')?.remove();
  const use = e.target.closest('[data-ai-use]');
  if (use) { e.preventDefault(); dkAIUse(use); }
  const back = e.target.closest('[data-ai-back]');
  if (back) { e.preventDefault(); const c = back.closest('.dk-ai-card'), ed = document.querySelector(`.dk-card .dk-rt[data-field="${c.dataset.field}"]`); if (ed) { ed.innerHTML = c.dataset.prev; RT.el = ed; rtInput(ed); dkPreviewSoon(); } c.remove(); notice('Your version is back.'); }
  const no = e.target.closest('[data-ai-no]'); if (no) { e.preventDefault(); no.closest('.dk-ai-card')?.remove(); }
  const add = e.target.closest('[data-ai-addq]'); if (add) { e.preventDefault(); checkpoint(); draft.scenes.push({...mkBlankScene(), ask: add.dataset.aiAddq}); dkChanged(); add.textContent = '✓ Added'; add.disabled = true; notice('Added as a new chapter.'); }
});
async function dkAIRun(field, style) {
  const ed = document.querySelector(`.dk-card .dk-rt[data-field="${field}"]`); if (!ed) return;
  const host = ed.closest('.dk-field'); host.parentElement.querySelectorAll('.dk-ai-card').forEach(c => c.remove());
  if (!session) { host.insertAdjacentHTML('afterend', `<div class="dk-ai-card"><p>Writing help needs a free account, so the helper knows it's you.</p><div class="dk-row"><button class="dk-next sm" onclick="DK.active=false;auth()">Sign in</button><button class="dk-link" data-ai-no>Not now</button></div></div>`); return; }
  const sel = getSelection(), useSel = sel.rangeCount && !sel.isCollapsed && ed.contains(sel.anchorNode);
  const text = useSel ? sel.toString() : ed.innerText.trim();
  if (style !== 'ideas' && !text) return notice('Write a few words first; the helper polishes your own words.');
  const range = useSel ? sel.getRangeAt(0).cloneRange() : null;
  host.insertAdjacentHTML('afterend', `<div class="dk-ai-card loading" aria-live="polite"><p>✧ Thinking…</p></div>`);
  const card = host.nextElementSibling;
  try {
    const ctx = dkAIContext(field);
    const r = style === 'ideas' ? await api('ai', {consent: true, mode: 'ideas', prompt: `${ctx}\nWhat they have written so far:\n${text || '(nothing yet)'}`})
      : await api('ai', {consent: true, mode: 'polish', style, prompt: `${ctx}\nPolish this text:\n${text}`});
    if (r.error) throw new Error(r.error);
    card.classList.remove('loading');
    if (style === 'ideas') {
      card.innerHTML = `<p class="dk-ai-k">A few things you could write about</p><ul>${(r.ideas || []).map(q => `<li>${esc(q)}</li>`).join('')}</ul><div class="dk-row"><button class="dk-link" data-ai-no>Close</button></div>`;
    } else {
      DK.aiPending = {field, text: String(r.text || '').trim(), range, prev: ed.innerHTML};
      card.innerHTML = `<p class="dk-ai-k">${{fix: 'Spelling & grammar fixed', warmer: 'A warmer version', shorter: 'A shorter version', poetic: 'A more poetic version'}[style]}${useSel ? ' of your selection' : ''}</p><div class="dk-ai-text" dir="auto">${esc(DK.aiPending.text).replace(/\n/g, '<br>')}</div><div class="dk-row"><button class="dk-next sm" data-ai-use>Use this</button><button class="dk-link" data-ai-no>Keep mine</button></div>${!useSel && /<(b|i|u|s|span|h\d|ul|ol|blockquote)\b/i.test(ed.innerHTML) ? '<small class="dk-note">Using this replaces the formatting in this box.</small>' : ''}`;
    }
  } catch (err) { card.classList.remove('loading'); card.innerHTML = `<p>${esc(err.message || 'The helper is unavailable right now.')}</p><div class="dk-row"><button class="dk-link" data-ai-no>Close</button></div>`; }
}
function dkAIUse(btn) {
  const P = DK.aiPending; if (!P) return; const ed = document.querySelector(`.dk-card .dk-rt[data-field="${P.field}"]`); if (!ed) return;
  checkpoint(); ed.focus();
  if (P.range) { const s = getSelection(); s.removeAllRanges(); s.addRange(P.range); document.execCommand('insertText', false, P.text); }
  else { ed.innerHTML = rtFromText(P.text); }
  RT.el = ed; rtInput(ed); dkPreviewSoon(); DK.aiPending = null;
  const card = btn.closest('.dk-ai-card'); if (card) { card.innerHTML = `<div class="dk-row"><span>✓ Used the helper’s version.</span><button class="dk-link" data-ai-back>Put mine back</button><button class="dk-link" data-ai-no>Close</button></div>`; card.dataset.prev = P.prev; card.dataset.field = P.field; }
}
/* Recommendations, with reasons, as soon as there's an occasion. */
function dkRecoCard() {
  const occ = moodList(draft.occasion)[0]; const host = document.querySelector('.dk-screen[data-screen="occasion"]'); if (!host || !occ) return;
  host.querySelector('.dk-set')?.remove(); host.querySelector('.dk-reco')?.remove();
  const t = LOOK_THEMES[draft.look], w = WORLDS[worldOf(draft)], song = draft.music && SONGS[draft.music], mo = MOOD_MOMENTS[draft.moment], tone = moodList(draft.tone)[0];
  const why = (a, b) => `<span>${a}</span><small>${b}</small>`;
  const rows = [
    t && ['Look', why(t.name, t.blurb), 'theme'], w && ['World', why(w.name, w.blurb), 'world'],
    ['Song', song ? why(esc(draft.music), SONGS[draft.music].mood) : why('No music', 'Add one any time'), 'music'],
    mo && ['Opening', why(mo.name, mo.hint), 'opening']].filter(Boolean);
  host.querySelector('.dk-foot')?.insertAdjacentHTML('beforebegin', `<section class="dk-reco" aria-label="Recommended for this letter"><p class="dk-kick">Recommended for ${esc(dkTo() || 'this letter')} · ${esc(occ.toLowerCase())}${tone ? ', ' + esc(tone.toLowerCase()) : ''}</p>
    <ul>${rows.map(([k, v, go]) => `<li><b>${k}</b><div>${v}</div><button class="dk-link" data-dk="go" data-arg="${go}">Change</button></li>`).join('')}</ul>
    <button class="dk-ai-q" type="button" onclick="dkRecoQuestions(this)">✧ Suggest chapter questions</button><div class="dk-reco-q"></div></section>`);
}
async function dkRecoQuestions(btn) {
  const out = btn.nextElementSibling; if (!session) { out.innerHTML = `<p class="dk-note">Writing help needs a free account. <button class="dk-link" onclick="DK.active=false;auth()">Sign in</button></p>`; return; }
  btn.disabled = true; btn.textContent = '✧ Thinking…';
  try {
    const r = await api('ai', {consent: true, mode: 'recommend', prompt: dkAIContext('body') + ` Chapters so far: ${draft.scenes.map(s => s.title || s.ask || '').filter(Boolean).join('; ') || 'none'}.`});
    if (r.error) throw new Error(r.error);
    out.innerHTML = `<ul>${(r.questions || []).map(x => `<li><div><span dir="auto">${esc(x.q)}</span><small dir="auto">${esc(x.why)}</small></div><button class="dk-chip" data-ai-addq="${esc(x.q)}">＋ Add</button></li>`).join('')}</ul>`;
  } catch (e) { out.innerHTML = `<p class="dk-note">${esc(e.message || 'The helper is unavailable right now.')}</p>`; }
  btn.disabled = false; btn.textContent = '✧ Suggest more questions';
}
