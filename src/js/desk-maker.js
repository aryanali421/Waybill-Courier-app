/* ################################################################
   maker.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 2) · The letter maker
   One guided place to make a letter, replacing the questions and the
   studio. Ten steps you can jump between at any time, smart defaults
   from your first answers, and a live preview of the real page.
   Everything edits the letter itself (draft), so it autosaves on this
   device and to your account exactly like before.
   ================================================================== */

/* Five tabs in the order you'd naturally go: who it's for, the words, how it looks, how it feels to read, then send.
   Look and Feel have sub-tabs for the related choices. */
const MK_GROUPS = [
  {k: 'who', n: 'For whom', ic: '✉', d: 'Name and occasion', steps: [['start', 'For whom']]},
  {k: 'words', n: 'Write', ic: '✎', d: 'Your chapters and final letter', steps: [['write', 'Write']]},
  {k: 'look', n: 'Look', ic: '❦', d: 'Theme, paper, fonts, stickers', steps: [['look', 'Theme & paper'], ['words', 'Fonts & ink'], ['stickers', 'Stickers']]},
  {k: 'feel', n: 'Feel', ic: '☾', d: 'World, mood, music, opening', steps: [['world', 'Reading world'], ['mood', 'Atmosphere & sound'], ['music', 'Music'], ['envelope', 'Envelope & opening']]},
  {k: 'send', n: 'Send', ic: '♥', d: 'Check it and send it', steps: [['finish', 'Review & send']]}
];
const MK_STEPS = MK_GROUPS.flatMap(g => g.steps.map(([k, n]) => [k, n, g.ic, g.k]));
const mkGroupOf = step => MK_GROUPS.find(g => g.steps.some(s => s[0] === step)) || MK_GROUPS[1];
const MK_PROMPTS = [
  {k: 'begin', q: 'How did it all begin?', title: 'Where it all began', ph: 'The first time we met, the first thing I noticed…'},
  {k: 'admire', q: 'What do you love most about {to}?', title: 'What I love about you', ph: 'Be specific. The small things count the most.'},
  {k: 'moment', q: 'A moment you’ll never forget', title: 'The moment I keep', ph: 'Where were you? What did it feel like?'},
  {k: 'little', q: 'Something only the two of you understand', title: 'Just between us', ph: 'A nickname, a ritual, a song you both know by heart…'},
  {k: 'place', q: 'A place that feels like ours', title: 'Our place', ph: 'A café, a bench, a kitchen at 2am…'},
  {k: 'funny', q: 'The time you laughed the hardest together', title: 'The time we couldn’t stop laughing'},
  {k: 'song', q: 'A song that makes you think of {to}', title: 'Our song'},
  {k: 'learned', q: 'Something {to} taught you', title: 'What you taught me'},
  {k: 'hard', q: 'A hard time {to} helped you through', title: 'When things were hard'},
  {k: 'firsts', q: 'Your firsts together', title: 'All our firsts'},
  {k: 'thanks', q: 'What do you want to thank {to} for?', title: 'Thank you for this'},
  {k: 'future', q: 'What do you hope for, for {to}?', title: 'Somewhere ahead', ph: 'A place you want to go, a promise, a wish…'}
];
const MK_RELATIONS = ['My partner', 'My best friend', 'My mum', 'My dad', 'My sibling', 'My child', 'My grandparent', 'A dear friend', 'Someone I miss', 'Future me'];
const MK_OCCASIONS = ['Birthday', 'Anniversary', 'Just because', 'Thank you', 'I’m sorry', 'Missing you', 'Goodbye', 'Congratulations'];
const MK_TONES = ['Heartfelt', 'Romantic', 'Playful', 'Nostalgic', 'Grateful', 'Gentle'];
const MK_SIGNOFFS = ['With love,', 'Always,', 'Yours,', 'Love always,', 'Forever yours,', 'With all my heart,', 'Warmly,', 'Cheers,'];
const MK = (() => { try { return {step: 'start', ...JSON.parse(localStorage.getItem('unfoldMaker') || '{}'), active: false}; } catch (e) { return {step: 'start', active: false}; } })();
const mkKeep = () => { try { localStorage.setItem('unfoldMaker', JSON.stringify({step: MK.step, sid: MK.sid})); } catch (e) {} };
const mkTo = () => String(draft.to || '').trim() || 'them';
const mkQ = s => esc(String(s || '').replace(/\{to\}/g, mkTo()));
const mkT = () => (draft.mk = draft.mk && typeof draft.mk === 'object' ? draft.mk : {touched: {}}).touched || (draft.mk.touched = {});
const mkTouch = (...k) => { const t = mkT(); k.forEach(x => { t[x] = true; }); };
function mkChanged() { if (typeof stSaved === 'function') stSaved(); else save(); clearTimeout(MK.pt); MK.pt = setTimeout(mkPreview, 120); }
const mkBlankScene = (p = null) => ({title: p ? p.title : '', body: '', secret: '', media: '', kind: '', choices: '', ask: p ? p.q : '', askPh: p?.ph || ''});
function mkNewLetter() {
  return {...blank(), title: '', intro: '', ending: '', scenes: [mkBlankScene(MK_PROMPTS[0]), mkBlankScene(MK_PROMPTS[1])], font: '', ink: '', theme: 'scrapbook', mk: {touched: {}, v: 1}};
}
/* Words the letter falls back on until you write your own. */
function mkAuto(d = draft) {
  const to = String(d.to || '').trim() || 'you', occ = moodList(d.occasion)[0], tone = moodList(d.tone)[0];
  const titles = {'Birthday': `Happy birthday, ${to}`, 'Anniversary': 'Us, so far', 'Just because': `A little letter for ${to}`, 'Thank you': `Thank you, ${to}`, 'I’m sorry': `${to}, I’m sorry`, 'Missing you': `Missing you, ${to}`, 'Goodbye': 'Before you go', 'Congratulations': `Look at you, ${to}`};
  const intros = {'Heartfelt': 'There are things I’ve wanted to tell you for a long time. So I wrote them down, and bound them here for you.', 'Romantic': 'Come and sit with me for a few minutes. I want to show you us, the way I see it.', 'Playful': 'Okay. Get comfy. This is a very official record of some very important memories.', 'Nostalgic': 'Some moments stay with us forever. Let me walk you back through a few of mine.', 'Grateful': 'I don’t say thank you enough. So here it is, one page at a time.', 'Gentle': 'Take your time with this. There’s no rush. It’s just for you.'};
  const endings = {'Birthday': `Happy birthday, ${to}. Here’s to another year of you, and to every page we haven’t written yet.`, 'Thank you': 'Thank you, for all of it. I hope you know how much you matter.', 'I’m sorry': 'I’m sorry. I hope this helps you see how much you mean to me.', 'Missing you': 'Wherever you are reading this, I’m missing you. Come home soon.', 'Anniversary': 'Here’s to us, and to every chapter still to come.', 'Goodbye': 'This isn’t the end of our story, just a new page. I’ll be here.', 'Congratulations': 'I’m so proud of you. Go and enjoy every second of this.'};
  return {title: titles[occ] || (d.to ? `A letter for ${to}` : 'A letter for you'), intro: intros[tone] || intros.Heartfelt, ending: endings[occ] || `Thank you for being part of my story, ${to}. Here’s to everything still ahead.`};
}

/* ---------- Smart defaults ---------- */
function mkApplyTheme(k, explicit) {
  const t = LOOK_THEMES[k]; if (!t) return;
  const T = mkT(), set = (g, f) => { if (explicit && ['paper', 'border', 'font', 'tfont', 'ink', 'env', 'seal', 'mark'].includes(g)) return f(); if (!T[g]) f(); };
  draft.look = k;
  set('paper', () => { draft.paper = t.paper; }); set('border', () => { draft.border = t.border; }); set('font', () => { draft.font = t.font; }); set('tfont', () => { draft.titleFont = t.tfont; });
  set('ink', () => { draft.ink = t.ink; }); set('env', () => { draft.envelope = t.env; }); set('seal', () => { draft.sealColor = t.seal; }); set('mark', () => { draft.sealMark = t.mark; });
  set('world', () => { draft.world = t.world; draft.readerStyle = t.world === 'book' ? 'book' : 'journey'; });
  if (!T.stickers) draft.decor = t.stickers.slice(0, 4);
  if (!T.atmos && !moodList(draft.tone).length) draft.atmos = t.atmos.slice();
  if (!T.effect && !moodList(draft.occasion).length) draft.effect = t.effect;
  if (!T.moment && !moodList(draft.occasion).length) draft.moment = t.moment;
}
function mkSmart() {
  const T = mkT(), occ = moodList(draft.occasion)[0], tones = moodList(draft.tone);
  if (!T.look) mkApplyTheme(tones.includes('Romantic') && !occ ? 'love' : LOOK_BY_OCCASION[occ] || draft.look || 'candle', false);
  if (occ || tones.length) {
    const s = moodSuggest(draft.occasion, draft.tone);
    if (!T.effect && occ) draft.effect = s.effect;
    if (!T.moment && occ) draft.moment = s.moment;
    if (!T.atmos && tones.length) draft.atmos = s.atmos;
  }
  if (!T.title) draft.title = mkAuto().title;
  /* A song to match, unless you've picked one (or chosen silence). */
  if (!T.music && (occ || tones.length)) { const t = tones[0]; draft.music = {Romantic: 'Moonlight', Playful: 'Golden hour', Nostalgic: 'Warm memories', Gentle: 'Lullaby', Grateful: 'Golden hour', Heartfelt: 'Daydream'}[t] || {Birthday: 'Golden hour', Anniversary: 'Moonlight', 'Missing you': 'Warm memories', Goodbye: 'Lullaby', Congratulations: 'Golden hour'}[occ] || 'Daydream'; }
}

/* ---------- Opening the maker ---------- */
function mkHasWork(d) { return !!(d && ((d.scenes || []).some(s => (s.body || '').trim() || s.media || s.canvas) || (d.to || '').trim() || d._sid || d.mk)); }
function mkStart() {
  mkShell(); mkRail(null);
  const resume = mkHasWork(draft), oldAsk = typeof AS !== 'undefined' && AS.a && (AS.a.to || AS.a.begin || AS.a.admire) && AS.view !== 'intro' && !draft.mk;
  mkSwap(`<section class="mk-card mk-intro">
    <div class="mk-seal" aria-hidden="true">✳</div>
    <h1 class="mk-q">Let’s make something <em>worth keeping.</em></h1>
    <p class="mk-lead">Tell me who it’s for and I’ll set the scene: the paper, the envelope, the music and the world they read it in. Then write in your own words, and change anything you like, in any order.</p>
    <div class="mk-intro-cta">
      ${oldAsk ? `<button class="primary big" data-act="fromAsk">Continue your answers for ${esc(AS.a.to || 'your letter')} →</button>` : ''}
      ${resume ? `<button class="${oldAsk ? '' : 'primary'} big" data-act="resume">Continue “${esc(draft.title || (draft.to ? 'A letter for ' + draft.to : 'your letter'))}” →</button><button class="mk-link" data-act="fresh">Start a new letter</button>` : `<button class="primary big" data-act="fresh" data-autofocus>Begin →</button>`}
    </div>
    <p class="mk-alt">Or <button class="mk-link" data-act="templates">start from a template</button>.</p>
  </section>`);
}
function mkFresh() {
  if (mkHasWork(draft)) { try { localStorage.setItem('unfoldDraftPrevious', JSON.stringify(draft)); } catch (e) {} }
  id = null; draft = mkNewLetter(); idx = 0; save(); try { localStorage.removeItem('unfoldDirty'); } catch (e) {}
  mkGo('start');
}
function mkFromAsk() {
  try { const sid = AS.sid || null, d = askCompose(); draft = {...d, mk: {touched: {title: true, intro: true}, v: 1}}; if (sid) draft._sid = sid; id = sid; AS.view = 'intro'; AS.a = {}; delete AS.sid; askSave(); }
  catch (e) { draft = mkNewLetter(); }
  idx = 0; save(); mkGo('write');
}
function mkOpen(step) {
  if (!draft || !Array.isArray(draft.scenes)) draft = mkNewLetter();
  if (!draft.scenes.length) draft.scenes = [mkBlankScene()];
  if (!draft.mk) draft.mk = {touched: {title: true, intro: true, ending: true, look: !!draft.look}, v: 1};
  mkGo(step || (MK.sid === (draft._sid || null) && MK.step) || 'write');
}

/* ---------- Shell ---------- */
const MK_BRAND = `<svg class="mk-candle" viewBox="0 0 16 28" aria-hidden="true"><path d="M8 1C11 5 12 8 10.5 10.5C9.5 12 6.5 12 5.5 10.5C4 8 5 5 8 1Z" fill="#f6c36a"/><rect x="4" y="13" width="8" height="14" rx="1.5" fill="#efe1c4"/></svg><span>Dearloom</span><b aria-hidden="true">✳</b>`;
function mkShell() {
  MK.active = true;
  if (document.querySelector('.mk')) return;
  stopMusic(); jrExit();
  document.body.classList.remove('desk-mode'); document.body.classList.add('mk-mode');
  app.innerHTML = `<div class="mk">
    <aside class="mk-nav" id="mk-nav" aria-label="Letter maker">
      <button class="mk-brand" data-act="exit" title="Save and go home">${MK_BRAND}</button>
      <p class="mk-nav-k">Making your letter</p>
      <nav class="mk-rail" id="mk-rail" aria-label="Steps"></nav>
      <div class="mk-navfoot">
        <div class="mk-state" id="mk-state" role="status" aria-live="polite"><i class="mk-state-dot" aria-hidden="true"></i><span id="st-status">Saved on this device</span></div>
        <div class="mk-row2"><button class="mk-tool" data-act="undo" title="Undo (Ctrl+Z)"><span aria-hidden="true">↶</span> Undo</button><button class="mk-tool" data-act="redo" title="Redo (Ctrl+Y)"><span aria-hidden="true">↷</span> Redo</button></div>
        <button class="mk-tool wide" data-act="history"><span aria-hidden="true">⟲</span> Save points &amp; history</button>
        <button class="mk-save primary" data-act="save">Save</button>
        <div class="mk-row2"><button class="mk-tool" data-act="exit"><span aria-hidden="true">✕</span> Save &amp; exit</button>${document.querySelector('header .theme-toggle')?.outerHTML || ''}</div>
      </div>
    </aside>
    <div class="mk-mob"><button class="mk-tool" data-act="menu" aria-label="Show all steps" aria-controls="mk-nav"><span aria-hidden="true">☰</span> <b id="mk-mob-step">Steps</b></button><span class="mk-mob-brand">${MK_BRAND}</span><button class="mk-save primary sm" data-act="save">Save</button></div>
    <div class="mk-scrim" data-act="menu"></div>
    <div class="mk-body"><div class="mk-stage" id="mk-stage"></div><aside class="mk-side" id="mk-side" aria-label="Live preview"></aside></div>
    <button class="mk-peek" data-act="peek" aria-label="Show the preview">◐ Preview</button>
    <p id="notice" class="mk-notice" role="status" aria-live="polite"></p></div>`;
  const root = app.querySelector('.mk');
  root.addEventListener('click', mkClick);
  root.addEventListener('input', mkInput);
  root.addEventListener('change', mkChange);
  kpStatus(session ? (localStorage.getItem('unfoldDirty') ? 'Saving to your account…' : 'Saved to your account') : 'Saved on this device', session && !localStorage.getItem('unfoldDirty') ? 'ok' : '');
  scrollTo(0, 0);
}
function mkRail(step) {
  const r = document.querySelector('#mk-rail'); if (!r) return;
  const i = MK_STEPS.findIndex(s => s[0] === step); MK.seen = MK.seen || new Set(); if (step) MK.seen.add(step);
  const G = mkGroupOf(step), gi = MK_GROUPS.indexOf(G);
  r.innerHTML = step ? MK_GROUPS.map((g, j) => { const here = g === G, seen = g.steps.some(([k]) => MK.seen.has(k));
    return `<div class="mk-grp ${here ? 'here' : ''}"><button class="mk-dot ${here ? 'here' : ''} ${seen && !here ? 'seen' : ''}" data-act="go" data-arg="${here ? step : g.steps[0][0]}" ${here ? 'aria-current="step"' : ''}><i aria-hidden="true">${j + 1}</i><span><b>${g.n}</b><small>${g.d}</small></span></button>
      ${here && g.steps.length > 1 ? `<div class="mk-subs">${g.steps.map(([k, n]) => `<button class="mk-sub ${k === step ? 'here' : ''}" data-act="go" data-arg="${k}" ${k === step ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</div>` : ''}</div>`; }).join('') : '';
  const m = document.querySelector('#mk-mob-step'); if (m) m.textContent = step ? `${G.n}${G.steps.length > 1 ? ' · ' + MK_STEPS[i][1] : ''}` : 'Steps';
}
/* A clear save status, with Retry when the account can't be reached. */
kpStatus = function (t, cls) {
  const s = document.querySelector('#st-status'), box = document.querySelector('#mk-state');
  if (s && !box) { s.textContent = t; s.dataset.state = cls || ''; return; }
  if (!box) return;
  const warn = cls === 'warn', busy = cls === 'busy';
  box.dataset.state = warn ? 'warn' : busy ? 'busy' : session ? 'ok' : 'local';
  box.innerHTML = `<i class="mk-state-dot" aria-hidden="true"></i><span id="st-status">${warn ? 'Not in your account yet. It’s safe on this device.' : busy ? 'Saving to your account…' : session ? 'All saved to your account ✓' : 'Saved on this device only'}</span>${warn ? `<button class="mk-link" data-act="retrySave">Retry now</button>${KP.err ? `<small title="${esc(KP.err)}">${esc(KP.err.slice(0, 90))}</small>` : ''}` : ''}${!session && !busy ? '<button class="mk-link" data-act="signin">Sign in to keep it safe</button>' : ''}`;
};
function mkSwap(html, dir = 1) {
  const st = document.querySelector('#mk-stage'); if (!st) return;
  const reduce = (typeof dlCalm === 'function' && dlCalm());
  st.innerHTML = `<div class="mk-page ${reduce || dir === 0 ? '' : dir < 0 ? 'in-back' : 'in'}">${html}</div>`;
  const f = st.querySelector('[data-autofocus]'); if (f && matchMedia('(pointer:fine)').matches) f.focus({preventScroll: true});
}
function mkGo(step, dir) {
  if (!MK_STEPS.some(s => s[0] === step)) step = 'write';
  const from = MK_STEPS.findIndex(s => s[0] === MK.step), to = MK_STEPS.findIndex(s => s[0] === step);
  const prev = MK.step, y = scrollY;
  if (prev === 'mood' && step !== 'mood' && AMB.on) { clearTimeout(MK.ambTimer); ambStop(); }
  if (prev !== step) MK.view = null;
  MK.step = step; MK.sid = draft._sid || null; mkKeep();
  if (prev === 'music' && step !== 'music' && typeof musicActive === 'function' && musicActive()) { stopMusic(); SP.playing = null; }
  SP.obj = null;
  mkShell(); mkRail(step);
  const i = to, nav = `<div class="mk-actions">${i > 0 ? `<button class="ghost" data-act="go" data-arg="${MK_STEPS[i - 1][0]}" data-dir="-1">← Back</button>` : '<span></span>'}<span class="mk-grow"></span><button class="mk-read" data-act="read">▶ Read it as they will</button>${i < MK_STEPS.length - 1 ? `<button class="primary" data-act="go" data-arg="${MK_STEPS[i + 1][0]}">${mkNextLabel(i)} →</button>` : ''}</div>`;
  const G = mkGroupOf(step), tabs = G.steps.length > 1 ? `<nav class="mk-tabs" aria-label="${G.n}">${G.steps.map(([k, n]) => `<button class="mk-tab ${k === step ? 'on' : ''}" data-act="go" data-arg="${k}" ${k === step ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>` : '';
  mkSwap(tabs + (MK_VIEW[step] || MK_VIEW.write)() + nav, dir ?? (to >= from ? 1 : -1));
  document.querySelector('.mk')?.setAttribute('data-step', step);
  scrollTo({top: dir === 0 ? y : 0, behavior: 'auto'});
  mkPreview();
}

function mkNextLabel(i) { const a = MK_STEPS[i], b = MK_STEPS[i + 1]; if (!b) return ''; if (b[0] === 'finish') return 'Review & send'; return a[3] === b[3] ? 'Next: ' + b[1] : 'Next: ' + mkGroupOf(b[0]).n; }
/* ---------- Small building blocks ---------- */
const mkChips = (f, opts, sel, multi = true) => `<div class="mk-chips" role="group">${opts.map(o => { const on = moodList(sel).includes(o); return `<button type="button" class="mk-chip ${on ? 'on' : ''}" aria-pressed="${on}" data-act="chip" data-f="${f}" data-arg="${esc(o)}" data-multi="${multi}">${esc(o)}</button>`; }).join('')}</div>`;
const mkHead = (k, q, hint) => `<p class="mk-count">${k}</p><h1 class="mk-q">${q}</h1>${hint ? `<p class="mk-hint">${hint}</p>` : ''}`;
function mkSwatch(f, val, cur, label, style, cls = '') { return `<button type="button" class="mk-sw ${cls} ${val === cur ? 'on' : ''}" aria-pressed="${val === cur}" data-act="set" data-f="${f}" data-arg="${esc(val)}" title="${esc(label)}" aria-label="${esc(label)}"><span style="${style}"></span><small>${esc(label)}</small></button>`; }
function mkPhotoBox(list, i) {
  const ph = mkPhotos(list[i]);
  return `<div class="mk-photos">${ph.map((p, k) => `<figure><img src="${esc(p)}" alt="Photo ${k + 1}"><button type="button" class="mk-x" data-act="photoDel" data-arg="${i}:${k}" aria-label="Remove photo">×</button><label class="mk-pbtn" title="Replace this photo">↻<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-replace="${i}:${k}"></label><button type="button" class="mk-pbtn ed" data-act="photoEdit" data-arg="${i}:${k}" title="Move, crop, resize or frame it on the page">✎</button></figure>`).join('')}${ph.length < 4 ? `<label class="mk-add"><span>＋ Photo</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-photo="${i}" multiple></label>` : ''}</div>`;
}
const mkPhotos = s => [s?.kind === 'image' && /^data:image\//.test(s.media || '') ? s.media : '', ...(Array.isArray(s?.photos) ? s.photos : [])].filter(x => /^data:image\//.test(x || ''));
function mkSetPhotos(s, ph) { s.media = ph[0] || ''; s.kind = ph[0] ? 'image' : (s.kind === 'image' ? '' : s.kind); s.photos = ph.slice(1); if (ph.length > 1 && s.layout !== 'quote') s.layout = 'collage'; else if (s.layout === 'collage') s.layout = ph.length ? 'photo' : 'text'; }

/* ---------- The steps ---------- */
const MK_VIEW = {
  start: () => `<section class="mk-card">${mkHead('For whom', 'Who is this letter for?', 'Their name, and a few words about the occasion. I’ll use these to set the scene, and you can change everything later.')}
    <div class="mk-two"><label class="mk-field"><span>Their name</span><input class="mk-input" data-f="to" value="${esc(draft.to || '')}" placeholder="e.g. Sam" autocomplete="off" data-autofocus></label>
    <label class="mk-field"><span>Signed by</span><input class="mk-input" data-f="from" value="${esc(draft.from || '')}" placeholder="Your name" autocomplete="off"></label></div>
    <p class="mk-label">They are… <span>pick any</span></p>${mkChips('relation', MK_RELATIONS, draft.relation)}
    <p class="mk-label">The occasion <span>pick any</span></p>${mkChips('occasion', MK_OCCASIONS, draft.occasion)}
    <p class="mk-label">How should it feel? <span>pick any</span></p>${mkChips('tone', MK_TONES, draft.tone)}
    <div class="mk-smart" id="mk-smart">${mkSmartNote()}</div></section>`,

  write: () => {
    const d = draft, A = mkAuto();
    const sc = d.scenes.map((s, i) => mkSceneCard(s, i)).join('');
    return `<section class="mk-card wide">${mkHead('Write', `Write it in your own words.`, 'Every chapter becomes a page they turn. Answer the questions, rewrite them, or ask your own. Empty chapters are left out.')}
    <article class="mk-sec" data-pos="-1"><div class="mk-sh"><b class="mk-num">✉</b><h2>The opening</h2></div>
      <label class="mk-field"><span>Title on the first page</span><input class="mk-input big" data-f="title" value="${esc(d.title || '')}" placeholder="${esc(A.title)}"></label>
      <label class="mk-field"><span>A few opening words</span>${rtEditor('intro', d.introHtml, d.intro, A.intro, 'mk-rt')}</label>
    </article>
    <div class="mk-scenes" id="mk-scenes">${sc}</div>
    <div class="mk-addbox"><p class="mk-label">Add a chapter <span>tap a question, or write your own</span></p>
      <div class="mk-prompts">${MK_PROMPTS.map(p => `<button type="button" class="mk-prompt" data-act="addPrompt" data-arg="${p.k}">${mkQ(p.q)}</button>`).join('')}
      <button type="button" class="mk-prompt own" data-act="addOwn">✎ Ask your own question</button><button type="button" class="mk-prompt own" data-act="addBlank">＋ Blank chapter</button></div></div>
    <article class="mk-sec end" data-pos="end"><div class="mk-sh"><b class="mk-num">♥</b><h2>The final letter</h2><small>the last page they turn</small></div>
      <div class="mk-field"><span>If they only read one thing, what should it say?</span>${rtEditor('ending', d.endingHtml, d.ending, A.ending, 'mk-rt tall')}</div>
      ${(d.endingMore || []).map((p, i, L) => `<div class="mk-para"><div class="mk-row"><span class="mk-mini-l">Paragraph ${i + 2}</span>${Object.entries(LK_PARA).map(([k, n]) => `<button type="button" class="mk-chip sm ${(p.style || 'normal') === k ? 'on' : ''}" data-act="paraStyle" data-arg="${i}:${k}">${n}</button>`).join('')}<span class="mk-grow"></span><span class="mk-tools-sm"><button type="button" data-act="paraMove" data-arg="${i}:-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button type="button" data-act="paraMove" data-arg="${i}:1" ${i < L.length - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button type="button" data-act="paraDel" data-arg="${i}" aria-label="Remove paragraph">🗑</button></span></div>
        <textarea class="mk-input mk-para-t lk-more-${p.style || 'normal'}" rows="3" data-f="para" data-i="${i}" placeholder="${p.style === 'ps' ? 'P.S. one more thing…' : 'Another paragraph…'}">${esc(p.text || '')}</textarea></div>`).join('')}
      <button type="button" class="mk-prompt own" data-act="paraAdd">＋ Add a paragraph</button>
      <div class="mk-two"><label class="mk-field"><span>Sign-off</span><select class="mk-input" data-f="signoff">${['', ...MK_SIGNOFFS].map(o => `<option value="${esc(o)}" ${o === (d.signoff || '') ? 'selected' : ''}>${o || 'None'}</option>`).join('')}</select></label>
      <label class="mk-field"><span>Your name</span><input class="mk-input" data-f="from" value="${esc(d.from || '')}" placeholder="Your name"></label></div>
      <div class="mk-sig">${sigOk(d.signature) ? `<button type="button" class="sig-show" data-act="sign">${sigSVG(d.signature, lookOf(d).ink)}<small>Change signature</small></button>` : `<button type="button" class="sig-add" data-act="sign">✍ Draw your signature <small>optional</small></button>`}</div>
    </article></section>`;
  },

  look: () => {
    const L = lookOf(draft);
    return `<section class="mk-card wide">${mkHead('Look · Theme & paper', 'Choose a theme, then make it yours.', 'A theme sets the paper, border, fonts, ink, envelope and world together. Change any piece below and the rest stays put.')}
    <div class="mk-themes">${Object.entries(LOOK_THEMES).map(([k, t]) => `<button type="button" class="mk-theme ${draft.look === k ? 'on' : ''}" aria-pressed="${draft.look === k}" data-act="theme" data-arg="${k}">${mkThemeArt(k)}<b>${t.name}</b><small>${t.blurb}</small></button>`).join('')}</div>
    <p class="mk-label">Paper <span>${Object.keys(LOOK_PAPERS).length} to choose from</span></p>
    <div class="mk-swatches papers">${Object.entries(LOOK_PAPERS).map(([k, p]) => `<button type="button" class="mk-sw paper ${L.paper === k ? 'on' : ''}" aria-pressed="${L.paper === k}" data-act="set" data-f="paper" data-arg="${k}" title="${p.name}"><span class="mk-paper lk-on lk-p-${k}" style="--paper:${p.c};--ink:${p.dark ? '#f1e2bd' : '#2e231b'}"><i></i><i></i><i></i></span><small>${p.name}</small></button>`).join('')}</div>
    <p class="mk-label">Border</p>
    <div class="mk-swatches borders">${Object.entries(LOOK_BORDERS).map(([k, n]) => `<button type="button" class="mk-sw border ${L.border === k ? 'on' : ''}" aria-pressed="${L.border === k}" data-act="set" data-f="border" data-arg="${k}" title="${n}"><span class="mk-paper lk-on lk-p-${L.paper}" style="--paper:${LOOK_PAPERS[L.paper].c};--ink:${L.ink}">${lookBorder(k)}</span><small>${n}</small></button>`).join('')}</div>
    </section>`;
  },

  words: () => {
    const L = lookOf(draft), sample = esc((draft.to ? `Dear ${draft.to},` : 'Dear you,'));
    const fonts = (f, cur) => `<div class="mk-fonts">${Object.entries(LOOK_FONTS).map(([k, F]) => `<button type="button" class="mk-font ${cur === k ? 'on' : ''}" aria-pressed="${cur === k}" data-act="set" data-f="${f}" data-arg="${k}"><span style="font-family:${F.css}">${f === 'titleFont' ? esc(draft.title || mkAuto().title) : sample}</span><small>${F.name}</small></button>`).join('')}</div>`;
    return `<section class="mk-card wide">${mkHead('Look · Fonts, ink & signature', 'How should the words look?', 'Pick a handwriting for the letter and a style for the titles. Ink colours work on light and dark papers.')}
    <p class="mk-label">Letter writing</p>${fonts('font', L.font)}
    <p class="mk-label">Titles</p>${fonts('titleFont', L.tfont)}
    <p class="mk-label">Ink</p><div class="mk-inks">${LOOK_INKS.map(([c, n]) => `<button type="button" class="mk-ink ${L.ink.toLowerCase() === c ? 'on' : ''}" aria-pressed="${L.ink.toLowerCase() === c}" data-act="set" data-f="ink" data-arg="${c}" title="${n}" aria-label="${n} ink"><span style="background:${c}"></span></button>`).join('')}<label class="mk-ink custom" title="Any colour"><input type="color" value="${esc(L.ink)}" data-f="ink" aria-label="Choose any ink colour"><span>＋</span></label></div>
    <p class="mk-label">Signature</p><div class="mk-sig">${sigOk(draft.signature) ? `<button type="button" class="sig-show" data-act="sign">${sigSVG(draft.signature, L.ink)}<small>Change signature</small></button>` : `<button type="button" class="sig-add" data-act="sign">✍ Draw your signature <small>optional · it’s written in your ink on the last page</small></button>`}</div>
    </section>`;
  },

  stickers: () => {
    const chosen = draft.decor || [], t = LOOK_THEMES[draft.look];
    if (stkTab === 'Emoji') stkTab = t ? STK[t.stickers[0]]?.cat || 'Love' : 'Love';
    const pages = [[-1, 'Opening'], ...draft.scenes.map((s, i) => [i, s.title || `Chapter ${ROMAN[i] || i + 1}`]), [draft.scenes.length, 'Final letter']];
    return `<section class="mk-card wide">${mkHead('Look · Stickers & decorations', 'Sprinkle a few through it.', 'Choose stickers to scatter across the pages, or decorate any page by hand: drag, resize and turn stickers, photos and doodles.')}
    ${t && t.stickers.length ? `<p class="mk-label">Made for ${t.name}</p><div class="mk-suggest">${t.stickers.map(k => STK[k] ? `<button type="button" class="stk-tile ${chosen.includes(k) ? 'on' : ''}" aria-pressed="${chosen.includes(k)}" data-act="stk" data-arg="${k}" title="${esc(STK[k].name)}">${stkSVG(k)}</button>` : '').join('')}</div>` : ''}
    <p class="mk-label"><b id="mk-stk-n">${chosen.length}</b> of 8 chosen · <span>how many on each page?</span></p>
    <div class="mk-chips">${[['none', 'None'], ['few', 'A few'], ['lots', 'Lots']].map(([k, n]) => `<button type="button" class="mk-chip ${(draft.sprinkle || 'few') === k ? 'on' : ''}" data-act="set" data-f="sprinkle" data-arg="${k}">${n}</button>`).join('')}</div>
    ${stkPicker('mkStk', chosen)}
    <p class="mk-label">Decorate a page by hand</p>
    <div class="mk-deco-pages">${pages.map(([p, n]) => { const c = lookPageDeco(draft, p).length; return `<button type="button" class="mk-dp" data-act="deco" data-arg="${p}"><b>${esc(n)}</b><small>${c ? c + ' placed' : 'Decorate'}</small></button>`; }).join('')}</div>
    </section>`;
  },

  envelope: () => {
    const L = lookOf(draft), m = MOOD_MOMENTS[draft.moment] ? draft.moment : 'seal';
    return `<section class="mk-card wide">${mkHead('Feel · Envelope, seal & opening', 'How does it arrive?', 'The envelope and seal they see first, and the little moment that opens it.')}
    <p class="mk-label">Envelope</p><div class="mk-swatches">${Object.entries(LOOK_ENVS).map(([k, e]) => mkSwatch('envelope', k, L.env, e.name, `background:linear-gradient(165deg,${e.c[0]},${e.c[2]})${e.air ? ';box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 7px #c8384a' : ''}`, 'env')).join('')}</div>
    <p class="mk-label">Wax seal</p><div class="mk-swatches">${Object.entries(LOOK_SEALS).map(([k, s]) => mkSwatch('sealColor', k, L.seal, k[0].toUpperCase() + k.slice(1), `background:radial-gradient(circle at 34% 30%,${s[0]},${s[1]} 55%,${s[2]})`, 'seal')).join('')}</div>
    <p class="mk-label">Pressed into the seal</p><div class="mk-marks">${LOOK_MARKS.map(k => { const on = (draft.sealMark || LOOK_THEMES[draft.look]?.mark || '✳') === k; return `<button type="button" class="mk-mark ${on ? 'on' : ''}" aria-pressed="${on}" data-act="set" data-f="sealMark" data-arg="${k}" title="${k === 'A' ? 'Your initial' : k}">${k === 'A' ? esc((String(draft.from || '').trim()[0] || 'A').toUpperCase()) + '<small>initial</small>' : k}</button>`; }).join('')}</div>
    <p class="mk-label">The opening moment <span>plays in every world</span></p>
    <div class="mk-grid moments">${Object.entries(MOOD_MOMENTS).map(([k, e]) => `<button type="button" class="mk-tile ${m === k ? 'on' : ''}" aria-pressed="${m === k}" data-act="set" data-f="moment" data-arg="${k}"><span class="mk-art">${stkSVG(e.art)}</span><b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>
    </section>`;
  },

  mood: () => {
    const at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]), fx = MOOD_EFFECTS[draft.effect] ? draft.effect : 'none';
    return `<section class="mk-card wide">${mkHead('Feel · Atmosphere & sound', 'Set the mood.', 'The light around the letter, and something drifting through it. Blend up to three atmospheres.')}
    <p class="mk-label">Atmosphere <span>pick one or blend a few</span></p>
    <div class="mk-grid">${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button type="button" class="mk-tile ${at.includes(k) ? 'on' : ''}" aria-pressed="${at.includes(k)}" data-act="atmos" data-arg="${k}"><span class="mk-atm" style="${atmosSwatch(k)}"></span><b>${e.name}</b><small>for ${e.from.toLowerCase()}</small></button>`).join('')}</div>
    <p class="mk-label">Effect</p>
    <div class="mk-grid">${Object.entries(MOOD_EFFECTS).map(([k, e]) => `<button type="button" class="mk-tile ${fx === k ? 'on' : ''}" aria-pressed="${fx === k}" data-act="set" data-f="effect" data-arg="${k}">${fxMini(k)}<b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>
    <p class="mk-label">How much?</p><div class="mk-chips">${[['gentle', 'Gentle'], ['normal', 'Just right'], ['lots', 'Lots']].map(([k, n]) => `<button type="button" class="mk-chip ${(draft.fxLevel || 'normal') === k ? 'on' : ''}" data-act="set" data-f="fxLevel" data-arg="${k}">${n}</button>`).join('')}</div>
    <p class="mk-label">Ambient sound <span>plays softly under the music</span></p>
    <div class="mk-chips">${[['auto', `Match the world (${AMB_TYPES[AMB_BY_WORLD[worldOf(draft)]] || 'none'})`], ...Object.entries(AMB_TYPES), ['off', 'No sound']].map(([k, n]) => `<button type="button" class="mk-chip ${(draft.ambient || 'auto') === k ? 'on' : ''}" data-act="amb" data-arg="${k}">${n}</button>`).join('')}</div>
    <div class="mk-row" style="margin-top:12px"><button type="button" class="mk-read" data-act="ambTry">${AMB.on ? '■ Stop' : '▶ Listen'}</button><label class="mk-mini-l">Volume <input type="range" min="0" max="0.8" step="0.05" value="${draft.ambientVol ?? .5}" data-f="ambVol" aria-label="Ambient volume"></label></div>
    <p class="mk-tip">Each chapter can have its own atmosphere too: in the Write step, under each chapter.</p>
    </section>`;
  },

  music: () => { SP.obj = null; return `<section class="mk-card wide">${mkHead('Feel · Music', 'Choose a song.', 'It starts softly the moment they open the letter. Upload your own and pick exactly where it starts.')}${soundPicker()}</section>`; },

  world: () => {
    const w = worldOf(draft);
    return `<section class="mk-card wide">${mkHead('Feel · Reading world', 'Where will they read it?', 'Each world turns your chapters into a little journey. Try any of them, it’s instant.')}
    <div class="mk-worlds">${Object.entries(WORLDS).map(([k, W]) => `<div class="mk-world ${w === k ? 'on' : ''}"><button type="button" class="mk-world-pick" aria-pressed="${w === k}" data-act="set" data-f="world" data-arg="${k}"><span class="mk-wart wa-${k}" aria-hidden="true">${mkWorldArt(k)}</span><b>${W.name}</b><small>${W.blurb}</small></button><button type="button" class="mk-link" data-act="tryWorld" data-arg="${k}">▶ Try it</button></div>`).join('')}</div>
    </section>`;
  },

  finish: () => {
    const d = draft, L = lookOf(d), n = d.scenes.filter(mkFilled).length || 1, secrets = d.scenes.filter(s => s.secret).length, w = WORLDS[worldOf(d)].name;
    const song = d.music ? (d.music === 'Custom song' ? d.musicName || 'your song' : d.music) : '';
    const warn = [!String(d.to || '').trim() && ['start', 'Add their name so the envelope says who it’s for.'], !d.scenes.some(s => (s.body || '').trim() || mkPhotos(s).length) && ['write', 'Your chapters are empty. Write at least one.'], !String(d.ending || '').trim() && ['write', 'The final letter will use a suggested ending. Write your own?'], d.scenes.some(s => !mkFilled(s)) && ['write', `${d.scenes.filter(s => !mkFilled(s)).length} empty chapter${d.scenes.filter(s => !mkFilled(s)).length === 1 ? ' is' : 's are'} left out when you send it.`]].filter(Boolean);
    return `<section class="mk-card wide mk-done">
    <p class="mk-count">Ready when you are</p><h1 class="mk-q">${esc(d.title || mkAuto().title)}</h1>
    <p class="mk-lead">${n} chapter${n === 1 ? '' : 's'}${secrets ? ', a hidden note' : ''} and a final letter${d.to ? ' for ' + esc(d.to) : ''}. ${esc(LOOK_THEMES[d.look]?.name || 'Your own look')} on ${esc(LOOK_PAPERS[L.paper].name.toLowerCase())}, read as ${esc(w)}${song ? ', with ' + esc(song) + ' playing' : ''}.</p>
    ${warn.length ? `<ul class="mk-warn">${warn.map(([s, t]) => `<li>${esc(t)} <button class="mk-link" data-act="go" data-arg="${s}">Fix</button></li>`).join('')}</ul>` : ''}
    <ol class="mk-contents"><li><b>✉</b><span>${esc(d.title || mkAuto().title)}</span></li>${d.scenes.map((s, i) => `<li><b>${ROMAN[i] || i + 1}</b><span>${esc(s.title || 'Untitled chapter')}</span>${s.secret ? '<i title="Has a hidden note">✉</i>' : ''}</li>`).join('')}<li class="end"><b>♥</b><span>The final letter</span></li></ol>
    <div class="mk-done-cta"><button class="primary big" data-act="read">▶ Read it as they will</button><button class="big" data-act="send">Seal &amp; send ✉</button><button class="big kp-save" data-act="saveNow">Save</button><button class="big" data-act="keep">⤓ Keep a copy</button><button class="big" data-act="history">Save points</button></div>
    <button class="mk-link" data-act="fresh">Write another letter</button></section>`;
  }
};
function mkSmartNote() {
  const t = LOOK_THEMES[draft.look], w = WORLDS[worldOf(draft)];
  if (!t) return '';
  return `<span class="mk-smart-k">I’ve set the scene</span><b>${esc(t.name)}</b> · ${esc(w.name)} · ${esc(MOOD_EFFECTS[draft.effect]?.name || 'No effect')} <button class="mk-link" data-act="go" data-arg="look">Change</button>`;
}
function mkSceneCard(s, i) {
  const canvas = s.canvas && Array.isArray(s.canvas.items), lay = s.layout || 'text', ph = mkPhotos(s).length, N = draft.scenes.length;
  return `<article class="mk-sec" data-i="${i}" data-pos="${i}"><div class="mk-sh"><b class="mk-num">${ROMAN[i] || i + 1}</b>
      <input class="mk-ask" data-f="ask" data-i="${i}" value="${esc(String(s.ask || '').replace(/\{to\}/g, mkTo()))}" placeholder="Your question (optional)" aria-label="Question for this chapter">
      <span class="mk-tools-sm"><button type="button" data-act="move" data-arg="${i}:-1" ${i ? '' : 'disabled'} aria-label="Move up">↑</button><button type="button" data-act="move" data-arg="${i}:1" ${i < N - 1 ? '' : 'disabled'} aria-label="Move down">↓</button><button type="button" data-act="delScene" data-arg="${i}" aria-label="Remove chapter">🗑</button></span></div>
    ${canvas ? `<p class="mk-tip">This page was designed freely in the old studio and shows exactly as you made it. <button class="mk-link" data-act="unCanvas" data-arg="${i}">Turn it back into a normal page</button></p>` : ''}
    <label class="mk-field"><span>Chapter title</span><input class="mk-input" data-f="stitle" data-i="${i}" value="${esc(s.title || '')}" placeholder="${esc(MK_PROMPTS.find(p => p.q === s.ask)?.title || 'Give it a name')}"></label>
    <div class="mk-field"><span>${s.ask ? mkQ(s.ask) : 'Your words'}</span>${rtEditor('body', s.bodyHtml, s.body, s.askPh || 'Write it the way you’d say it…', 'mk-rt').replace('class="rt ', `data-mki="${i}" class="rt `)}</div>
    ${mkPhotoBox(draft.scenes, i)}
    <div class="mk-row"><span class="mk-mini-l">Page style</span>${[['text', 'Story'], [ph > 1 ? 'collage' : 'photo', ph > 1 ? 'Collage' : 'Big photo'], ['quote', 'Quote']].map(([k, n]) => `<button type="button" class="mk-chip sm ${lay === k || (k === 'text' && !['photo', 'collage', 'quote'].includes(lay)) ? 'on' : ''}" data-act="layout" data-arg="${i}:${k}">${n}</button>`).join('')}
      <button type="button" class="mk-chip sm ${s.secret ? 'on' : ''}" data-act="secretToggle" data-arg="${i}">✉ Hidden note</button><button type="button" class="mk-chip sm" data-act="aiHelp" data-arg="${i}">✧ Help me write</button></div>
    <div class="mk-row"><span class="mk-mini-l">Atmosphere</span><button type="button" class="mk-chip sm ${s.atmos ? '' : 'on'}" data-act="satm" data-arg="${i}:same">Same as the letter</button>${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button type="button" class="mk-chip sm mk-atm-chip ${s.atmos === k ? 'on' : ''}" data-act="satm" data-arg="${i}:${k}"><i style="${atmosSwatch(k)}"></i>${e.name}</button>`).join('')}</div>
    ${s.secret || MK.secretOpen === i ? `<label class="mk-field"><span>A hidden note, tucked in for them to open</span><textarea class="mk-input" rows="2" data-f="secret" data-i="${i}" placeholder="Something you’ve never said out loud…">${esc(s.secret || '')}</textarea></label>` : ''}
    <div class="mk-ai" id="mk-ai-${i}"></div>
  </article>`;
}
function mkThemeArt(k) {
  const t = LOOK_THEMES[k], P = LOOK_PAPERS[t.paper], E = LOOK_ENVS[t.env], S = LOOK_SEALS[t.seal];
  return `<span class="mk-tart" aria-hidden="true"><span class="mk-paper lk-on lk-p-${t.paper} lk-t-${t.tfont}" style="--paper:${P.c};--ink:${t.ink};--hfont:${lookFontCSS(t.tfont)};--font:${lookFontCSS(t.font)}">${lookBorder(t.border)}<em>Dear you,</em><i></i><i></i><i></i></span><span class="mk-tenv" style="background:linear-gradient(165deg,${E.c[0]},${E.c[2]})"><span class="mk-tseal" style="background:radial-gradient(circle at 34% 30%,${S[0]},${S[1]} 55%,${S[2]})">${t.mark}</span></span>${t.stickers[0] ? `<span class="mk-tstk">${stkSVG(t.stickers[0])}</span>` : ''}</span>`;
}
function mkWorldArt(k) {
  const svgs = {
    book: '<rect x="0" y="62" width="120" height="28" fill="#3a2516"/><rect x="0" y="58" width="120" height="5" fill="#6a4a2a"/>' + [14, 46, 78, 104].map((x, i) => `<circle cx="${x}" cy="${40 - i % 2 * 4}" r="12" fill="#ffc874" opacity=".25"/><rect x="${x - 3}" y="${44 - i % 2 * 4}" width="6" height="${14 + i % 2 * 4}" fill="#efe1c4"/><path d="M${x} ${32 - i % 2 * 4}c3 4 3 7 0 9c-3-2-3-5 0-9z" fill="#ffc35c"/>`).join('') + '<rect x="36" y="12" width="48" height="34" rx="2" fill="#fbf3e2" transform="rotate(-4 60 29)"/><path d="M42 22h30M42 28h26M42 34h30" stroke="#c9b089" stroke-width="1.6" transform="rotate(-4 60 29)"/>',
    day: '<circle cx="34" cy="34" r="10" fill="#fff0c8"/><path d="M0 70Q30 48 60 62T120 56V90H0Z" fill="#7a9884"/><path d="M0 80Q40 66 80 78T120 74V90H0Z" fill="#38503f"/><path d="M90 62v-14M86 48h8" stroke="#fff3d6" stroke-width="2"/>',
    seasons: '<path d="M0 66Q30 54 60 64T120 60V90H0Z" fill="#8fb78a"/><circle cx="22" cy="54" r="9" fill="#f7b8c8"/><circle cx="52" cy="52" r="9" fill="#6c9a5c"/><circle cx="82" cy="54" r="9" fill="#d9773a"/><circle cx="108" cy="54" r="9" fill="#eef2f6"/><path d="M22 63v6M52 61v6M82 63v6M108 63v6" stroke="#4a3a2a" stroke-width="2"/>',
    stars: '<path d="M18 30L42 44L66 26L90 40L104 22" fill="none" stroke="#c9d3ff" stroke-width="1.4" stroke-dasharray="2 3"/>' + [[18, 30], [42, 44], [66, 26], [90, 40], [104, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff3c4"/>`).join('') + '<path d="M0 80Q60 64 120 78V90H0Z" fill="#0f1430"/>',
    seaside: '<circle cx="90" cy="40" r="10" fill="#ffe0b0"/><rect x="0" y="52" width="120" height="20" fill="#3f8cb8"/><path d="M6 60q6-2 12 0M40 64q6-2 12 0M80 60q6-2 12 0" stroke="#bfe2f2" stroke-width="1.5" fill="none"/><path d="M0 74Q40 64 120 72V90H0Z" fill="#e0bf88"/><path d="M22 52l4-16h4l4 16z" fill="#fffaf0"/>',
    train: '<rect x="4" y="6" width="112" height="78" rx="14" fill="none" stroke="#3b2618" stroke-width="8"/><path d="M8 62Q40 50 70 58T112 54V80H8Z" fill="#6c9a5c"/><path d="M20 60v-22M50 56v-22M80 56v-22" stroke="#4a3424" stroke-width="2"/>',
    cafe: '<rect x="4" y="6" width="112" height="78" fill="none" stroke="#2a1d16" stroke-width="7"/><path d="M60 6v78M4 36h112" stroke="#2a1d16" stroke-width="4"/><rect x="12" y="52" width="16" height="26" fill="#3e4558"/><rect x="32" y="44" width="20" height="34" fill="#3e4558"/><rect x="70" y="48" width="22" height="30" fill="#3e4558"/><rect x="16" y="58" width="4" height="5" fill="#ffcf8a"/><rect x="38" y="52" width="4" height="5" fill="#ffcf8a"/><rect x="76" y="56" width="4" height="5" fill="#ffcf8a"/>' + Array.from({length: 12}, (_, i) => `<path d="M${10 + i * 9} ${10 + (i * 13) % 30}l-2 7" stroke="#cfd8e0" stroke-width="1"/>`).join(''),
    lofi: '<rect x="0" y="0" width="120" height="90" fill="url(#lfg)"/><defs><linearGradient id="lfg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c66"/><stop offset="1" stop-color="#f2a0b4"/></linearGradient></defs><path d="M30 64L56 28Q60 24 64 28L90 64Z" fill="#8a7aae"/><path d="M56 28Q60 24 64 28L68 34l-4-2-4 3-4-3-4 2Z" fill="#fff"/><rect x="0" y="62" width="120" height="28" fill="#221a3c"/><path d="M4 66q10-8 20 0v24H4Z" fill="#3e315f"/><circle cx="96" cy="60" r="10" fill="#f4a6c0"/><circle cx="104" cy="56" r="8" fill="#f4a6c0"/><rect x="72" y="50" width="8" height="12" rx="3" fill="#ff8a6a"/><path d="M84 84C84 74 92 70 100 72L104 64l3 7l4-6l1 10c3 3 2 9-3 9Z" fill="#14101f"/>',
    cinema: '<rect x="0" y="0" width="14" height="90" fill="#0c0806"/><rect x="106" y="0" width="14" height="90" fill="#0c0806"/>' + Array.from({length: 6}, (_, i) => `<rect x="4" y="${4 + i * 15}" width="6" height="8" fill="#d9c9a8"/><rect x="110" y="${4 + i * 15}" width="6" height="8" fill="#d9c9a8"/>`).join('') + '<rect x="24" y="18" width="72" height="54" fill="#5a4028"/><text x="60" y="52" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#f3e2c0">1</text>'
  };
  return `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice">${svgs[k] || ''}</svg>`;
}

/* ---------- Live preview ---------- */
function mkPagePos() { if (MK.view != null) return MK.view; if (MK.step === 'envelope' || MK.step === 'start') return 'env'; if (MK.step === 'stickers' || MK.step === 'look' || MK.step === 'words') return MK.focus ?? 0; return MK.focus ?? -1; }
function mkSheet(d, pos, opts = {}) {
  const L = lookOf(d), P = LOOK_PAPERS[L.paper], F = LOOK_FONTS[L.font], N = d.scenes.length, A = mkAuto(d), s = pos >= 0 && pos < N ? d.scenes[pos] : null;
  const txt = (h, t) => esc(h ? (typeof rtText === 'function' ? rtText(h) : t) : t);
  let inner;
  if (pos < 0) inner = `<p class="mk-pk">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h3 class="mk-pt">${esc(d.title || A.title)}</h3><p class="mk-pb">${txt(d.introHtml, d.intro || A.intro)}</p>`;
  else if (pos >= N) inner = `<p class="mk-pk">The final letter</p><h3 class="mk-pt">One last thing…</h3><p class="mk-pb">${txt(d.endingHtml, d.ending || A.ending)}</p><p class="mk-psign">${esc(d.signoff || '')}${d.signoff ? '<br>' : ''}${sigOk(d.signature) ? sigSVG(d.signature, L.ink) : d.from ? '— ' + esc(d.from) : ''}</p>`;
  else { const ph = mkPhotos(s); inner = `<p class="mk-pk">Chapter ${ROMAN[pos] || pos + 1}</p><h3 class="mk-pt">${esc(s.title || 'Untitled chapter')}</h3>${ph.length ? `<div class="mk-pph n${Math.min(ph.length, 4)}">${ph.slice(0, 4).map(p => `<img src="${esc(p)}" alt="">`).join('')}</div>` : ''}<p class="mk-pb ${s.layout === 'quote' ? 'q' : ''}">${txt(s.bodyHtml, s.body) || '<i>Your words appear here as you write.</i>'}</p>`; }
  const stk = stkDecor(d, pos).map(x => `<div class="mk-pstk" style="left:${x.x}%;${x.top != null ? 'top:' + x.top + '%' : 'bottom:' + x.bottom + '%'};width:${x.w}%;rotate:${x.rot}deg">${stkSVG(x.art)}</div>`).join('');
  return `<div class="mk-sheet ${opts.cls || ''}" style="--paper:${P.c};--ink:${L.ink};--font:${F.css};--hfont:${lookFontCSS(L.tfont)}"><div class="mk-paper lk-on lk-p-${L.paper} lk-f-${L.font} lk-t-${L.tfont} ${P.dark ? 'lk-dark' : ''} ${F.hand ? 'is-hand' : ''}">${lookBorder(L.border)}${inner}${opts.noDeco ? '' : stk + lookDecoLayer(d, pos)}</div></div>`;
}
/* The real page, exactly as the reader draws it, at its real width (640px) and scaled to fit. */
const MK_PAGE_W = 640;
function mkReal(d, pos) {
  const keep = viewData; let inner;
  viewData = d; try { inner = bkInner(pos, {i: 1}); } catch (e) { inner = {html: `<p class="jr-body">${esc(e.message)}</p>`, canvas: false}; } finally { viewData = keep; }
  return `<div class="mk-realbox" data-pos="${pos}"><div class="mk-real" style="width:${MK_PAGE_W}px"><article class="jr-sheet in reveal done"><div class="jr-paper ${inner.canvas ? 'is-canvas' : ''}">${inner.html}</div></article></div></div>`;
}
function mkFit(root, d, noDeco) {
  root.querySelectorAll('.mk-realbox').forEach(b => {
    const sh = b.querySelector('.jr-sheet'), pos = +b.dataset.pos;
    lookDress(sh, sh.querySelector('.jr-paper'), d, pos);
    if (noDeco) sh.querySelector('.jr-paper > .lk-deco')?.remove();
    const r = b.firstElementChild;
    const fit = () => { const k = Math.min(1, b.clientWidth / MK_PAGE_W); if (!k) return; r.style.transform = `scale(${k})`; b.style.height = Math.ceil(r.offsetHeight * k) + 'px'; };
    fit();
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); ro.observe(r); ro.observe(b); }
    r.querySelectorAll('img').forEach(im => { if (!im.complete) im.addEventListener('load', fit, {once: true}); });
  });
}
function mkEnvelopeHTML(d) {
  const L = lookOf(d), E = LOOK_ENVS[L.env], S = LOOK_SEALS[L.seal];
  return `<div class="mk-env ${E.air ? 'air' : ''} ${E.dark ? 'dark' : ''}" style="--env1:${E.c[0]};--env2:${E.c[1]};--env3:${E.c[2]};--seal1:${S[0]};--seal2:${S[1]};--seal3:${S[2]}"><i class="back"></i><i class="front"></i><i class="flap"></i><span class="to" style="font-family:${lookFontCSS(L.font)}">${esc(d.to || 'For you')}</span><span class="seal">${esc(L.mark)}</span></div>`;
}
function mkPreview() {
  const side = document.querySelector('#mk-side'); if (!side || !MK.active) return;
  const pos = mkPagePos(), N = draft.scenes.length, w = worldOf(draft), at = moodList(draft.atmos).filter(k => MOOD_ATMOS[k]);
  const pages = [[-1, '✉'], ...draft.scenes.map((s, i) => [i, ROMAN[i] || i + 1]), [N, '♥']];
  const cur = pos === 'env' ? 'env' : Math.min(Number(pos), N);
  side.innerHTML = `<p class="mk-label">Live preview</p>
    <div class="mk-stagebox ${cur === 'env' ? '' : 'page'}" style="--atmos:${atmosGradient(at.length ? at : ['candle'])}">${cur === 'env' ? mkEnvelopeHTML(draft) : mkReal(mkPlayableKeep(), cur)}</div>
    <div class="mk-pnav" role="group" aria-label="Preview a page"><button type="button" class="${cur === 'env' ? 'on' : ''}" data-act="pv" data-arg="env" aria-label="Envelope">✳</button>${pages.map(([p, n]) => `<button type="button" class="${cur === p ? 'on' : ''}" data-act="pv" data-arg="${p}" aria-label="${p < 0 ? 'Opening page' : p >= N ? 'Final letter' : 'Chapter ' + n}">${n}</button>`).join('')}</div>
    <ul class="mk-facts"><li><span>Theme</span><b>${esc(LOOK_THEMES[draft.look]?.name || 'Your own')}</b></li><li><span>World</span><b>${esc(WORLDS[w].name)}</b></li><li><span>Effect</span><b>${esc(MOOD_EFFECTS[draft.effect]?.name || '—')}</b></li><li><span>Song</span><b>${esc(draft.music ? (draft.music === 'Custom song' ? draft.musicName || 'Your song' : draft.music) : 'None')}</b></li></ul>
    <button class="mk-read wide" data-act="read">▶ Read it as they will</button>`;
  if (cur !== 'env') mkFit(side, mkPlayableKeep());
}

/* ---------- Events ---------- */
function mkClick(e) {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const f = MK_ACT[b.dataset.act]; if (!f) return;
  e.preventDefault();
  if (MK_UNDOABLE.has(b.dataset.act) && typeof checkpoint === 'function') checkpoint();
  f(b.dataset.arg, b);
}
const MK_UNDOABLE = new Set(['paraAdd', 'paraDel', 'paraStyle', 'paraMove', 'satm', 'amb', 'chip', 'set', 'theme', 'atmos', 'stk', 'layout', 'addPrompt', 'addOwn', 'addBlank', 'move', 'delScene', 'unCanvas', 'secretToggle', 'photoDel', 'aiUse']);
function mkInput(e) {
  const el = e.target, f = el.dataset?.f; if (!f) return;
  const v = el.value, i = +el.dataset.i;
  if (f === 'to' || f === 'from') { draft[f] = v; mkSmart(); const n = document.querySelector('#mk-smart'); if (n) n.innerHTML = mkSmartNote(); if (f === 'from') document.querySelectorAll(`[data-f="from"]`).forEach(x => { if (x !== el) x.value = v; }); }
  else if (f === 'title') { draft.title = v; mkTouch('title'); }
  else if (f === 'stitle') { draft.scenes[i].title = v; }
  else if (f === 'ask') { draft.scenes[i].ask = v; }
  else if (f === 'secret') { draft.scenes[i].secret = v; }
  else if (f === 'para') { draft.endingMore[i].text = v; }
  else if (f === 'ambVol') { draft.ambientVol = +v; if (AMB.out && AMB.ctx) AMB.out.gain.value = +v; }
  else if (f === 'ink') { draft.ink = v; mkTouch('ink'); }
  else return;
  mkChanged();
}
function mkChange(e) {
  const el = e.target;
  if (el.dataset?.photo != null) return mkAddPhotos(+el.dataset.photo, [...el.files]);
  if (el.dataset?.replace != null) { const [i, k] = el.dataset.replace.split(':').map(Number), f = el.files[0]; if (!f) return; if (typeof checkpoint === 'function') checkpoint(); return imgShrink(f, src => { if (!src) return; const sc = draft.scenes[i], ph = mkPhotos(sc); ph[k] = src; mkSetPhotos(sc, ph); mkChanged(); mkGo('write', 0); }); }
  if (el.dataset?.f === 'signoff') { draft.signoff = el.value; mkChanged(); }
  if (el.dataset?.f === 'ink') { draft.ink = el.value; mkTouch('ink'); mkChanged(); mkGo('words', 0); }
}
document.addEventListener('focusin', e => { if (MK.active && e.target.matches?.('.mk-input,.mk-ask') && typeof checkpoint === 'function') checkpoint(); });
document.addEventListener('focusin', e => { const s = e.target.closest?.('.mk-sec'); if (!s || !MK.active) return; const p = s.dataset.pos; const v = p === 'end' ? draft.scenes.length : +p; if (MK.focus !== v || MK.view != null) { MK.focus = v; MK.view = null; mkPreview(); } const r = e.target.closest('[data-mki]'); if (r) idx = +r.dataset.mki; });
{ const f0 = rtFocus; rtFocus = function (el) { if (el.dataset.mki != null) idx = +el.dataset.mki; return f0.apply(this, arguments); }; }
{ const i0 = rtInput; rtInput = function (el) { if (el.dataset.mki != null) idx = +el.dataset.mki; i0.apply(this, arguments); if (MK.active) { if (el.dataset.field === 'intro') mkTouch('intro'); if (el.dataset.field === 'ending') mkTouch('ending'); clearTimeout(MK.pt); MK.pt = setTimeout(mkPreview, 200); } }; }
{ const b0 = rtBlur; rtBlur = function (el) { if (el.dataset.mki != null) idx = +el.dataset.mki; return b0.apply(this, arguments); }; }

const MK_ACT = {
  go: (s, b) => { document.querySelector('.mk')?.classList.remove('menu-open'); mkGo(s, b.dataset.dir ? +b.dataset.dir : undefined); },
  exit: () => { save(); stopMusic(); MK.active = false; document.body.classList.remove('mk-mode'); home(); },
  save: (a, b) => kpSaveNow(b), saveNow: (a, b) => kpSaveNow(b),
  menu: () => { document.querySelector('.mk')?.classList.toggle('menu-open'); },
  retrySave: () => { KP.tries = 0; kpPush(); },
  signin: () => { save(); MK.active = false; document.body.classList.remove('mk-mode'); auth(); },
  paraAdd: () => { draft.endingMore = draft.endingMore || []; draft.endingMore.push({text: '', style: 'normal'}); mkChanged(); mkGo('write', 0); setTimeout(() => { const t = [...document.querySelectorAll('[data-f="para"]')].pop(); t?.focus(); }, 60); },
  paraDel: a => { draft.endingMore.splice(+a, 1); mkChanged(); mkGo('write', 0); },
  paraStyle: a => { const [i, st] = a.split(':'); draft.endingMore[+i].style = st; mkChanged(); mkGo('write', 0); },
  paraMove: a => { const [i, d] = a.split(':').map(Number), L = draft.endingMore, j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; mkChanged(); mkGo('write', 0); },
  satm: a => { const [i, k] = a.split(':'); const s = draft.scenes[+i]; s.atmos = k === 'same' ? '' : k; mkChanged(); mkGo('write', 0); },
  photoEdit: a => { const [i, k] = a.split(':').map(Number); mkDecoOpen(i, {photos: true, k}); },
  amb: k => { draft.ambient = k; mkChanged(); mkGo('mood', 0); },
  ambTry: () => { if (AMB.on) { ambStop(); mkGo('mood', 0); return; } const k = ambChoice(draft); if (!k) return notice('Pick a sound first.'); ambStart(k, draft.ambientVol ?? .5); MK.ambTimer = setTimeout(() => { ambStop(); if (MK.step === 'mood') mkGo('mood', 0); }, 12000); mkGo('mood', 0); },
  undo: () => { if (!undoStack.length) return notice('Nothing to undo yet.'); historyStep(true); }, redo: () => { if (!redoStack.length) return notice('Nothing to redo.'); historyStep(false); }, history: () => kpVersions(),
  resume: () => mkOpen(), fresh: () => mkFresh(), fromAsk: () => mkFromAsk(), templates: () => { MK.active = false; document.body.classList.remove('mk-mode'); templates(); },
  peek: () => { document.querySelector('.mk')?.classList.toggle('peek'); mkPreview(); },
  pv: a => { MK.view = a === 'env' ? 'env' : +a; mkPreview(); },
  read: () => mkRead(),
  chip: (v, b) => {
    const f = b.dataset.f, multi = b.dataset.multi === 'true', cur = moodList(draft[f]);
    draft[f] = multi ? (cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]) : v;
    b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on'));
    if (f === 'occasion' || f === 'tone') { mkSmart(); const n = document.querySelector('#mk-smart'); if (n) n.innerHTML = mkSmartNote(); }
    mkChanged();
  },
  set: (v, b) => {
    const f = b.dataset.f, map = {paper: 'paper', border: 'border', font: 'font', titleFont: 'tfont', ink: 'ink', envelope: 'env', sealColor: 'seal', sealMark: 'mark', world: 'world', effect: 'effect', moment: 'moment'};
    draft[f] = v; if (map[f]) mkTouch(map[f]);
    if (f === 'world') draft.readerStyle = v === 'book' ? 'book' : 'journey';
    if (f === 'paper' && !mkT().ink) { const P = LOOK_PAPERS[v], L = lookOf(draft); const lum = typeof bkLum === 'function' ? bkLum(L.ink) : 0; if (P.dark && lum < .5) draft.ink = '#f1e2bd'; else if (!P.dark && lum > .6) draft.ink = '#2e231b'; }
    mkChanged(); mkGo(MK.step, 0);
  },
  theme: k => { mkTouch('look'); mkApplyTheme(k, true); mkChanged(); mkGo('look', 0); },
  atmos: k => { const cur = moodList(draft.atmos).filter(x => MOOD_ATMOS[x]); draft.atmos = cur.includes(k) ? cur.filter(x => x !== k) : [...cur, k].slice(-3); if (!draft.atmos.length) draft.atmos = [k]; mkTouch('atmos'); mkChanged(); mkGo('mood', 0); },
  stk: k => mkStk(k),
  deco: p => mkDecoOpen(+p),
  sign: () => sigOpen('draft'),
  send: () => { mkPrune(true); MK.active = false; document.body.classList.remove('mk-mode'); delivery(); },
  keep: () => { mkPrune(true); kpDownloads(draft); },
  tryWorld: k => { draft.world = k; draft.readerStyle = k === 'book' ? 'book' : 'journey'; mkTouch('world'); mkChanged(); mkRead(); },
  addPrompt: k => { const p = MK_PROMPTS.find(x => x.k === k); draft.scenes.push(mkBlankScene(p)); mkChanged(); mkAfterAdd(); },
  addOwn: () => { draft.scenes.push({...mkBlankScene(), ask: ' '}); mkChanged(); mkAfterAdd(true); },
  addBlank: () => { draft.scenes.push(mkBlankScene()); mkChanged(); mkAfterAdd(); },
  move: a => { const [i, d] = a.split(':').map(Number), j = i + d; if (j < 0 || j >= draft.scenes.length) return; if (typeof checkpoint === 'function') checkpoint(); const [s] = draft.scenes.splice(i, 1); draft.scenes.splice(j, 0, s); mkChanged(); mkGo('write', 0); document.querySelector(`.mk-sec[data-i="${j}"]`)?.scrollIntoView({block: 'center'}); },
  delScene: a => {
    const i = +a, s = draft.scenes[i], has = (s.body || '').trim() || mkPhotos(s).length || s.secret || s.canvas;
    if (has && !confirm(`Remove “${s.title || 'this chapter'}”? You can undo this from your save points.`)) return;
    MK.undo = {i, s}; draft.scenes.splice(i, 1); if (!draft.scenes.length) draft.scenes.push(mkBlankScene());
    mkChanged(); mkGo('write', 0); notice('Chapter removed.'); const n = document.querySelector('#notice'); if (n) n.insertAdjacentHTML('beforeend', ' <button class="mk-link" data-act="undoDel">Undo</button>');
  },
  undoDel: () => { if (!MK.undo) return; draft.scenes.splice(MK.undo.i, 0, MK.undo.s); MK.undo = null; mkChanged(); mkGo('write', 0); notice(''); },
  unCanvas: a => { if (!confirm('Turn this page back into a normal page? The free-form layout will be removed (your words stay).')) return; const s = draft.scenes[+a]; const t = (s.canvas.items || []).filter(o => o.type === 'text' && o.text).map(o => o.text); if (!s.body && t.length) s.body = t.join('\n\n'); delete s.canvas; mkChanged(); mkGo('write', 0); },
  layout: a => { const [i, k] = a.split(':'); draft.scenes[+i].layout = k; mkChanged(); mkGo('write', 0); },
  secretToggle: a => { const i = +a; if (draft.scenes[i].secret) { if (!confirm('Remove the hidden note?')) return; draft.scenes[i].secret = ''; MK.secretOpen = null; } else MK.secretOpen = i; mkChanged(); mkGo('write', 0); setTimeout(() => document.querySelector(`[data-f="secret"][data-i="${i}"]`)?.focus(), 50); },
  photoDel: a => { const [i, k] = a.split(':').map(Number), s = draft.scenes[i], ph = mkPhotos(s); ph.splice(k, 1); mkSetPhotos(s, ph); mkChanged(); mkGo('write', 0); },
  aiHelp: a => mkAI(+a),
  aiUse: a => { const i = +a, t = MK.ai?.[i]; if (!t) return; const s = draft.scenes[i]; s.body = t; delete s.bodyHtml; MK.ai[i] = ''; mkChanged(); mkGo('write', 0); },
  aiNo: a => { MK.ai[+a] = ''; const bx = document.querySelector(`#mk-ai-${a}`); if (bx) bx.innerHTML = ''; }
};
function mkAfterAdd(own) {
  mkGo('write', 0);
  const last = document.querySelector('.mk-sec[data-i]:last-of-type') || [...document.querySelectorAll('.mk-sec[data-i]')].pop();
  last?.scrollIntoView({block: 'center', behavior: 'smooth'}); last?.classList.add('fresh');
  const f = own ? last?.querySelector('.mk-ask') : last?.querySelector('.rt'); if (f) { if (own) f.value = ''; f.focus({preventScroll: true}); }
}
function mkStk(k) {
  const a = draft.decor = (draft.decor || []).filter(x => STK[x]);
  const j = a.indexOf(k); if (j >= 0) a.splice(j, 1); else if (a.length < 8) a.push(k); else return notice('Eight is the limit. Tap one to remove it first.');
  if (draft.sprinkle === 'none' && a.length) draft.sprinkle = 'few';
  mkTouch('stickers'); mkChanged();
  document.querySelectorAll(`[data-act="stk"][data-arg="${k}"], .stk-picker [onclick="mkStk('${k}')"]`).forEach(b => { const on = a.includes(k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const n = document.querySelector('#mk-stk-n'); if (n) n.textContent = a.length;
}
async function mkAddPhotos(i, files) {
  const s = draft.scenes[i]; if (!s) return;
  const ph = mkPhotos(s);
  for (const f of files.slice(0, 4 - ph.length)) { const src = await new Promise(r => imgShrink(f, r)); if (src) ph.push(src); }
  mkSetPhotos(s, ph); mkChanged(); mkGo('write', 0);
  document.querySelector(`.mk-sec[data-i="${i}"]`)?.scrollIntoView({block: 'center'});
}
async function mkAI(i) {
  if (!session) return notice('Sign in to use AI writing help (it’s free).');
  const s = draft.scenes[i], box = document.querySelector(`#mk-ai-${i}`); if (!box) return;
  if (!confirm('Send this chapter’s question and your words to Groq to suggest a draft? Avoid very private details.')) return;
  box.innerHTML = '<p class="mk-tip">✧ Writing a suggestion…</p>';
  try {
    const r = await api('ai', {consent: true, prompt: `Help me write one chapter of a personal letter to ${draft.to || 'someone I love'} (${moodList(draft.relation).join(', ') || 'someone close'}). Occasion: ${moodList(draft.occasion).join(', ') || 'none'}. Tone: ${moodList(draft.tone).join(', ') || 'heartfelt'}.\nChapter question: ${String(s.ask || s.title || '').replace(/\{to\}/g, mkTo())}\nWhat I have so far: ${s.body || '(nothing yet)'}\nWrite 2 short paragraphs in my voice. Keep every fact I gave. Use [brackets] for details only I know. No title.`});
    MK.ai = MK.ai || {}; MK.ai[i] = r.text || '';
    box.innerHTML = `<div class="mk-ai-card"><p class="mk-label">A suggestion <span>edit it after you use it</span></p><p>${esc(r.text || '').replace(/\n/g, '<br>')}</p><div class="mk-row"><button class="primary" data-act="aiUse" data-arg="${i}">Use this</button><button data-act="aiNo" data-arg="${i}">No thanks</button></div></div>`;
  } catch (e) { box.innerHTML = `<p class="mk-tip">${esc(e.message)}</p>`; }
}
/* Empty chapters are left out of what they read. */
const mkFilled = s => !!((s.body || '').trim() || mkPhotos(s).length || (s.secret || '').trim() || s.canvas || (s.deco || []).length || (s.kind && s.media));
function mkPrune(fill) {
  const keep = draft.scenes.filter(mkFilled);
  if (keep.length !== draft.scenes.length) { draft.scenes = keep.length ? keep : [{...mkBlankScene(), title: 'For you', body: 'I wanted you to have this. That’s all. That’s everything.'}]; save(); }
  if (fill) { const A = mkAuto(); if (!String(draft.title || '').trim()) draft.title = A.title; if (!String(draft.intro || '').trim()) { draft.intro = A.intro; delete draft.introHtml; } if (!String(draft.ending || '').trim()) { draft.ending = A.ending; delete draft.endingHtml; } save(); }
}
/* What the reader gets: suggested words filled in, empty chapters left out, nothing changed in your draft. */
function mkPlayable(d = draft) {
  const x = structuredClone(d), A = mkAuto(x);
  if (!String(x.title || '').trim()) x.title = A.title;
  if (!String(x.intro || '').trim()) { x.intro = A.intro; delete x.introHtml; }
  if (!String(x.ending || '').trim()) { x.ending = A.ending; delete x.endingHtml; }
  const sc = x.scenes.filter(mkFilled);
  x.scenes = sc.length ? sc : [{...mkBlankScene(), title: 'For you', body: 'I wanted you to have this. That’s all. That’s everything.'}];
  return x;
}
function mkRead() { const step = MK.step; save(); jrPreviewFrom(mkPlayable(), () => mkGo(step, 0)); }

/* ---------- Entry points: one maker everywhere ---------- */
askStart = function () { MK.active = true; mkStart(); };
creation = () => askStart();
studio = function () { if (!draft?.mk && !mkHasWork(draft)) return mkStart(); if (MK.active && document.querySelector('.mk') && MK.step) { if (!draft.scenes?.length) draft.scenes = [mkBlankScene()]; return mkGo(MK.step, 0); } mkOpen(MK.active ? MK.step : undefined); };
askChosenStickers = () => MK.active ? draft.decor || [] : AS.a.decor || [];
window.mkStkPick = mkStk; window.mkStk = mkStk;
{ const s0 = spSave; spSave = function () { s0.apply(this, arguments); if (MK.active && !SP.obj) { mkTouch('music'); mkChanged(); } }; }
{ const h0 = home; home = function () { MK.active = false; document.body.classList.remove('mk-mode'); return h0.apply(this, arguments); }; }
for (const n of ['library', 'auth', 'delivery', 'templates']) { const f = window[n]; if (typeof f === 'function') window[n] = function (...a) { MK.active = false; document.body.classList.remove('mk-mode'); return f.apply(this, a); }; }
{ const p0 = preview; preview = function () { document.body.classList.remove('mk-mode'); return p0.apply(this, arguments); }; }
/* Effects intensity, used by the book. */
{ const a0 = bkFxAmbient; bkFxAmbient = function (type, level) { return a0.call(this, type, level * ({gentle: .5, lots: 1.9}[viewData?.fxLevel] || 1)); }; }

/* The sign-off ("With love,") sits above the signature on the last page, in every reader. */
{ const g0 = sigBlock; sigBlock = function (d, c, kind) { const so = String(d?.signoff || '').trim(); return (so ? `<p class="lk-signoff rv" style="--i:${c.i += 2}">${esc(so)}</p>` : '') + g0.apply(this, arguments); }; }

addEventListener('resize', () => { if (MK.active) { clearTimeout(MK.rt); MK.rt = setTimeout(mkPreview, 150); } });

;
/* ################################################################
   deco.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 2) · Decorate a page
   A simple decorate mode that replaces the free-form studio: the page
   stays a normal page, and you place stickers, photos, doodles and
   little notes on top. Drag to move, the corner dot to resize, the
   round arrow to turn. Positions are kept as percentages of the page,
   so they land in the same place on every screen.
   ================================================================== */

const DC = {pos: -1, sel: -1, mode: 'move', pen: '#2e231b', size: 5, strokes: [], drag: null};
const dcList = (pos = DC.pos, make) => {
  const N = draft.scenes.length;
  if (pos < 0) return make ? (draft.openingDeco = draft.openingDeco || []) : draft.openingDeco || [];
  if (pos >= N) return make ? (draft.endingDeco = draft.endingDeco || []) : draft.endingDeco || [];
  const s = draft.scenes[pos]; return make ? (s.deco = s.deco || []) : s.deco || [];
};
function mkDecoOpen(pos, opt = {}) {
  DC.pos = Math.max(-1, Math.min(pos, draft.scenes.length)); DC.sel = -1; DC.mode = 'move'; DC.strokes = []; DC.crop = -1;
  document.querySelector('.dc')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<div class="dc" role="dialog" aria-modal="true" aria-label="Decorate this page">
    <div class="dc-top"><button class="dc-pg" data-dc="prev" aria-label="Previous page">‹</button><b class="dc-name"></b><button class="dc-pg" data-dc="next" aria-label="Next page">›</button><span class="mk-grow"></span><button class="primary" data-dc="done">Done</button></div>
    <div class="dc-main"><div class="dc-stage"><div class="dc-page"></div><p class="dc-hint">Drag to move · corner dot to resize · ⟳ to turn · arrow keys nudge</p></div>
    <aside class="dc-tools">
      <div class="dc-tabs" role="tablist"><button data-dc="tab" data-arg="stk" class="on">✿ Stickers</button><button data-dc="tab" data-arg="photo">▧ Photo</button><button data-dc="tab" data-arg="doodle">✎ Doodle</button><button data-dc="tab" data-arg="note">Aa Note</button></div>
      <div class="dc-panel"></div>
    </aside></div></div>`);
  const root = document.querySelector('.dc');
  root.addEventListener('click', dcClick); root.addEventListener('pointerdown', dcDown);
  root.addEventListener('keydown', dcKey); root.addEventListener('change', dcChange);
  dcTab(opt.photos ? 'photo' : 'stk'); dcRender();
  document.body.classList.add('dc-open');
  if (opt.photos) dcLift(Number.isFinite(opt.k) ? opt.k : 0);
}
function dcClose() {
  dcCommitDoodle();
  document.querySelector('.dc')?.remove(); document.body.classList.remove('dc-open');
  mkChanged(); if (MK.active) { MK.view = DC.pos; mkGo(MK.step || 'stickers', 0); }
}
function dcName(pos) { const N = draft.scenes.length; return pos < 0 ? 'Opening page' : pos >= N ? 'Final letter' : `Chapter ${ROMAN[pos] || pos + 1}${draft.scenes[pos].title ? ' · ' + draft.scenes[pos].title : ''}`; }
function dcRender() {
  const root = document.querySelector('.dc'); if (!root) return;
  root.querySelector('.dc-name').textContent = dcName(DC.pos);
  const pg = root.querySelector('.dc-page'), dd = mkPlayableKeep();
  pg.innerHTML = mkReal(dd, DC.pos); mkFit(pg, dd, true);
  const paper = pg.querySelector('.jr-paper');
  paper.insertAdjacentHTML('beforeend', `<div class="lk-deco dc-layer">${dcList().map((x, i) => lookDecoItem(x, true, i)).join('')}</div><canvas class="dc-ink" ${DC.mode === 'doodle' ? '' : 'hidden'}></canvas>`);
  dcSelect(DC.sel);
  if (DC.mode === 'doodle') dcInkSize();
}
/* The page as it reads, without leaving out the chapter you're decorating. */
function mkPlayableKeep() { const x = structuredClone(draft), A = mkAuto(x); if (!String(x.title || '').trim()) x.title = A.title; if (!String(x.intro || '').trim()) x.intro = A.intro; if (!String(x.ending || '').trim()) x.ending = A.ending; return x; }
function dcSelect(i) {
  DC.sel = i;
  document.querySelectorAll('.dc .lk-di').forEach(el => el.classList.toggle('sel', +el.dataset.i === i));
  const x = dcList()[i], bar = document.querySelector('.dc-selbar');
  if (bar) bar.remove();
  if (x) document.querySelector('.dc-stage').insertAdjacentHTML('beforeend', `<div class="dc-selbar"><button data-dc="smaller" aria-label="Smaller">−</button><button data-dc="bigger" aria-label="Bigger">＋</button><button data-dc="turnL" aria-label="Turn left">↺</button><button data-dc="turnR" aria-label="Turn right">↻</button><button data-dc="front" aria-label="Bring to front">⬆</button>${x.t === 'img' ? `<button data-dc="cropStart">✂ Crop</button><button data-dc="frame">▢ Frame</button>` : ''}<button data-dc="dup" aria-label="Duplicate">⧉</button><button data-dc="del" class="danger" aria-label="Remove">🗑</button></div>`);
}
function dcTab(t) {
  if (DC.mode === 'doodle' && t !== 'doodle') dcCommitDoodle();
  DC.mode = t === 'doodle' ? 'doodle' : 'move';
  document.querySelectorAll('.dc-tabs button').forEach(b => b.classList.toggle('on', b.dataset.arg === t));
  const p = document.querySelector('.dc-panel'); if (!p) return;
  if (t === 'stk') { if (stkTab === 'Emoji') stkTab = 'Love'; p.innerHTML = stkPicker('dcAddStk', []) + `<p class="dc-sub">Emoji</p><div class="dc-emoji">${STK_EMOJI.map(e => `<button data-dc="emoji" data-arg="${e}">${e}</button>`).join('')}</div>`; p.querySelector('.stk-picker').dataset.pick = 'dcAddStk'; }
  else if (t === 'photo') p.innerHTML = `<label class="mk-add big"><span>＋ Add a photo</span><small>It lands on the page in a little frame; drag it anywhere</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-dcfile multiple></label>`;
  else if (t === 'doodle') p.innerHTML = `<p class="dc-sub">Draw straight onto the page. Each doodle becomes something you can move.</p><div class="dc-pens">${['#2e231b', '#7a2233', '#d6455e', '#2f4a9a', '#2f5d3a', '#c9963c', '#7a6ab0', '#ffffff'].map(c => `<button data-dc="pen" data-arg="${c}" class="${DC.pen === c ? 'on' : ''}" style="background:${c}" aria-label="Pen colour"></button>`).join('')}</div><p class="dc-sub">Thickness</p><div class="dc-sizes">${[2, 5, 9].map(n => `<button data-dc="psize" data-arg="${n}" class="${DC.size === n ? 'on' : ''}"><i style="height:${n}px"></i></button>`).join('')}</div><div class="mk-row"><button data-dc="undoStroke">↶ Undo stroke</button><button class="primary" data-dc="doneDoodle">Keep doodle</button></div>`;
  else if (t === 'note') p.innerHTML = `<p class="dc-sub">A few words in your handwriting, anywhere on the page.</p><textarea id="dc-note" class="mk-input" rows="3" maxlength="300" placeholder="p.s. I still have the ticket"></textarea><div class="dc-pens">${['#2e231b', '#7a2233', '#2f4a9a', '#2f5d3a', '#c9963c'].map(c => `<button data-dc="ncolor" data-arg="${c}" class="${(DC.ncolor || '#2e231b') === c ? 'on' : ''}" style="background:${c}" aria-label="Note colour"></button>`).join('')}</div><button class="primary" data-dc="addNote">Add to page</button>`;
  const ink = document.querySelector('.dc-ink'); if (ink) { ink.hidden = DC.mode !== 'doodle'; if (!ink.hidden) dcInkSize(); }
}
function dcAdd(item) {
  const L = dcList(DC.pos, true), k = L.length % 6;
  L.push({x: 30 + k * 8, y: 30 + (k % 3) * 14, w: 22, r: Math.round(Math.random() * 14 - 7), ...item});
  mkTouch('stickers'); save(); dcRender(); dcSelect(L.length - 1);
}
function dcAddStk(k) { if (!STK[k]) return; dcAdd({t: 'stk', art: k, w: STK[k].tape ? 32 : STK[k].ratio > 1.8 ? 30 : 20}); }
window.dcAddStk = dcAddStk;

/* ---------- Pointer: move, resize, turn ---------- */
function dcRect() { return document.querySelector('.dc .jr-paper')?.getBoundingClientRect(); }
function dcDown(e) {
  if (DC.mode === 'doodle' && e.target.classList.contains('dc-ink')) return dcInkDown(e);
  const it = e.target.closest('.lk-di.ed'); const h = e.target.dataset?.h;
  if (!it) { if (e.target.closest('.dc-page') && !e.target.closest('.dc-selbar')) dcSelect(-1); return; }
  const i = +it.dataset.i, x = dcList()[i], R = dcRect(); if (!x || !R) return;
  if (h === 'del') return;
  e.preventDefault(); dcSelect(i); it.setPointerCapture?.(e.pointerId);
  const cx = R.left + R.width * x.x / 100, cy = R.top + R.height * x.y / 100;
  DC.drag = {i, h: h || 'move', sx: e.clientX, sy: e.clientY, x0: x.x, y0: x.y, w0: x.w, r0: x.r || 0, cx, cy, d0: Math.hypot(e.clientX - cx, e.clientY - cy) || 1, a0: Math.atan2(e.clientY - cy, e.clientX - cx), R, el: it, moved: false};
  const mv = ev => dcMove(ev), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (DC.drag?.moved) { save(); } DC.drag = null; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function dcMove(e) {
  const D = DC.drag; if (!D) return; const x = dcList()[D.i]; if (!x) return;
  D.moved = true;
  if (D.h === 'move') { x.x = +(D.x0 + (e.clientX - D.sx) / D.R.width * 100).toFixed(2); x.y = +(D.y0 + (e.clientY - D.sy) / D.R.height * 100).toFixed(2); x.x = Math.max(-5, Math.min(105, x.x)); x.y = Math.max(-5, Math.min(105, x.y)); }
  else if (D.h === 'rs') x.w = +Math.max(4, Math.min(90, D.w0 * Math.hypot(e.clientX - D.cx, e.clientY - D.cy) / D.d0)).toFixed(2);
  else if (D.h === 'rt') { let r = D.r0 + (Math.atan2(e.clientY - D.cy, e.clientX - D.cx) - D.a0) * 180 / Math.PI; r = ((r + 540) % 360) - 180; if (Math.abs(r) < 4) r = 0; x.r = Math.round(r); }
  dcPlace(D.el, x);
}
function dcPlace(el, x) { if (!el) return; el.style.left = x.x + '%'; el.style.top = x.y + '%'; el.style.width = x.w + '%'; el.style.setProperty('--r', (x.r || 0) + 'deg'); }
function dcKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); return dcClose(); }
  if (DC.sel < 0 || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const x = dcList()[DC.sel]; if (!x) return; const step = e.shiftKey ? 5 : 1;
  const k = {ArrowLeft: () => { x.x -= step; }, ArrowRight: () => { x.x += step; }, ArrowUp: () => { x.y -= step; }, ArrowDown: () => { x.y += step; }, '+': () => { x.w = Math.min(90, x.w * 1.1); }, '=': () => { x.w = Math.min(90, x.w * 1.1); }, '-': () => { x.w = Math.max(4, x.w / 1.1); }, '[': () => { x.r = (x.r || 0) - 5; }, ']': () => { x.r = (x.r || 0) + 5; }, Delete: () => dcDel(), Backspace: () => dcDel()}[e.key];
  if (!k) return; e.preventDefault(); k(); save(); dcPlace(document.querySelector(`.dc .lk-di[data-i="${DC.sel}"]`), x);
}
function dcDel() { const L = dcList(DC.pos, true); if (DC.sel < 0 || !L[DC.sel]) return; L.splice(DC.sel, 1); DC.sel = -1; save(); dcRender(); }
function dcClick(e) {
  const del = e.target.closest('[data-h="del"]'); if (del) { DC.sel = +del.closest('.lk-di').dataset.i; return dcDel(); }
  const b = e.target.closest('[data-dc]'); if (!b) return;
  const a = b.dataset.dc, v = b.dataset.arg, L = dcList(DC.pos, true), x = L[DC.sel], N = draft.scenes.length;
  const upd = () => { save(); dcPlace(document.querySelector(`.dc .lk-di[data-i="${DC.sel}"]`), x); };
  ({
    done: dcClose, tab: () => dcTab(v),
    prev: () => { dcCommitDoodle(); DC.pos = DC.pos <= -1 ? N : DC.pos - 1; DC.sel = -1; dcRender(); },
    next: () => { dcCommitDoodle(); DC.pos = DC.pos >= N ? -1 : DC.pos + 1; DC.sel = -1; dcRender(); },
    emoji: () => dcAdd({t: 'emoji', text: v, w: 12}),
    smaller: () => { if (x) { x.w = Math.max(4, x.w / 1.15); upd(); } }, bigger: () => { if (x) { x.w = Math.min(90, x.w * 1.15); upd(); } },
    turnL: () => { if (x) { x.r = (x.r || 0) - 10; upd(); } }, turnR: () => { if (x) { x.r = (x.r || 0) + 10; upd(); } },
    front: () => { if (x) { L.splice(DC.sel, 1); L.push(x); save(); dcRender(); dcSelect(L.length - 1); } },
    dup: () => { if (x) { L.push({...x, x: x.x + 4, y: x.y + 4}); save(); dcRender(); dcSelect(L.length - 1); } },
    frame: () => { if (x) { x.frame = x.frame === 'none' ? '' : 'none'; save(); dcRender(); } },
    del: dcDel,
    pen: () => { DC.pen = v; dcTab('doodle'); }, psize: () => { DC.size = +v; dcTab('doodle'); },
    undoStroke: () => { DC.strokes.pop(); dcInkDraw(); }, doneDoodle: () => { dcCommitDoodle(); dcTab('stk'); },
    ncolor: () => { DC.ncolor = v; const t = document.querySelector('#dc-note')?.value; dcTab('note'); document.querySelector('#dc-note').value = t || ''; },
    addNote: () => { const t = document.querySelector('#dc-note')?.value.trim(); if (!t) return; dcAdd({t: 'note', text: t, color: DC.ncolor || '#2e231b', font: lookOf(draft).font === 'script' ? 'flowing' : 'hand', w: 34, r: -3}); document.querySelector('#dc-note').value = ''; }
  }[a] || (() => {}))();
}
async function dcChange(e) {
  if (e.target.dataset.dcfile == null) return;
  for (const f of [...e.target.files].slice(0, 4)) { const src = await new Promise(r => imgShrink(f, r)); if (src) dcAdd({t: 'img', src, w: 30}); }
  e.target.value = '';
}

/* ---------- Doodles ---------- */
function dcInkSize() { const cv = document.querySelector('.dc-ink'), R = dcRect(); if (!cv || !R) return; const dpr = Math.min(2, devicePixelRatio || 1); cv.width = R.width * dpr; cv.height = R.height * dpr; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); dcInkDraw(); }
function dcInkDraw() {
  const cv = document.querySelector('.dc-ink'), R = dcRect(); if (!cv || !R) return; const g = cv.getContext('2d');
  g.clearRect(0, 0, R.width, R.height); g.lineCap = g.lineJoin = 'round';
  for (const s of DC.strokes) { g.strokeStyle = s.c; g.lineWidth = s.w; g.beginPath(); s.p.forEach(([x, y], k) => k ? g.lineTo(x * R.width, y * R.height) : g.moveTo(x * R.width, y * R.height)); if (s.p.length === 1) g.lineTo(s.p[0][0] * R.width + .1, s.p[0][1] * R.height); g.stroke(); }
}
function dcInkDown(e) {
  e.preventDefault(); const cv = e.target, R = dcRect(); cv.setPointerCapture?.(e.pointerId);
  const s = {c: DC.pen, w: DC.size, p: [[(e.clientX - R.left) / R.width, (e.clientY - R.top) / R.height]]}; DC.strokes.push(s);
  const mv = ev => { s.p.push([(ev.clientX - R.left) / R.width, (ev.clientY - R.top) / R.height]); dcInkDraw(); };
  const up = () => { cv.removeEventListener('pointermove', mv); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); dcInkDraw(); };
  cv.addEventListener('pointermove', mv); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); dcInkDraw();
}
/* Strokes of one colour become one doodle you can move, sized to fit them. */
function dcCommitDoodle() {
  if (!DC.strokes.length) return; const R = dcRect(); if (!R) { DC.strokes = []; return; }
  const byColour = {}; for (const s of DC.strokes) (byColour[s.c + '|' + s.w] = byColour[s.c + '|' + s.w] || []).push(s);
  const L = dcList(DC.pos, true);
  for (const group of Object.values(byColour)) {
    const pts = group.flatMap(s => s.p.map(([x, y]) => [x * R.width, y * R.height])), w = group[0].w;
    const x0 = Math.min(...pts.map(p => p[0])) - w, x1 = Math.max(...pts.map(p => p[0])) + w, y0 = Math.min(...pts.map(p => p[1])) - w, y1 = Math.max(...pts.map(p => p[1])) + w;
    const vw = Math.max(4, x1 - x0), vh = Math.max(4, y1 - y0);
    const path = group.map(s => s.p.map(([x, y], k) => `${k ? 'L' : 'M'}${(x * R.width - x0).toFixed(1)} ${(y * R.height - y0).toFixed(1)}`).join('') + (s.p.length === 1 ? `L${(s.p[0][0] * R.width - x0 + .1).toFixed(1)} ${(s.p[0][1] * R.height - y0).toFixed(1)}` : '')).join('');
    L.push({t: 'doodle', path, vw: +vw.toFixed(1), vh: +vh.toFixed(1), color: group[0].c, size: w, x: +((x0 + vw / 2) / R.width * 100).toFixed(2), y: +((y0 + vh / 2) / R.height * 100).toFixed(2), w: +(vw / R.width * 100).toFixed(2), r: 0});
  }
  DC.strokes = []; mkTouch('stickers'); save(); dcRender();
}
addEventListener('resize', () => { if (!document.querySelector('.dc')) return; dcCommitDoodle(); dcRender(); });

{ const r0 = stkRefresh; stkRefresh = function () { const el = document.querySelector('.stk-picker'); if (el?.dataset.pick === 'dcAddStk') { el.outerHTML = stkPicker('dcAddStk', []); return; } return r0.apply(this, arguments); }; }

/* ---------- Editing photos ---------- */
/* A chapter's own photo becomes a free photo you can move, crop and frame. */
function dcLift(k) {
  const s = draft.scenes[DC.pos]; if (!s) return; const ph = mkPhotos(s); if (!ph[k]) return;
  if (typeof checkpoint === 'function') checkpoint();
  const src = ph.splice(k, 1)[0]; mkSetPhotos(s, ph); if (!ph.length && ['photo', 'collage'].includes(s.layout)) s.layout = 'text';
  const im = new Image(); im.onload = () => { const L = dcList(DC.pos, true); L.push({t: 'img', src, x: 50, y: 34, w: 56, r: -2, ar: +(im.naturalWidth / im.naturalHeight).toFixed(3), frame: 'polaroid'}); save(); dcRender(); dcSelect(L.length - 1); notice('Your photo can now be moved, resized, turned, cropped and framed.'); }; im.src = src;
}
function dcPhotoPanel() {
  const s = draft.scenes[DC.pos], ph = s ? mkPhotos(s) : [], x = dcList()[DC.sel];
  return `${x && x.t === 'img' ? `<p class="dc-sub">This photo</p><div class="dc-frames">${Object.entries(LK_FRAMES).map(([k, n]) => `<button data-dc="frameSet" data-arg="${k}" class="${(x.frame || 'polaroid') === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mk-row"><button data-dc="cropStart">${DC.crop === DC.sel ? '✓ Done cropping' : '✂ Crop & zoom'}</button><label class="dc-filebtn">↻ Replace<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-dcreplace></label></div>
    ${DC.crop === DC.sel ? `<p class="dc-sub">Drag the photo to choose what shows. Zoom:</p><input type="range" min="1" max="3" step="0.05" value="${x.z || 1}" data-dczoom aria-label="Zoom"><div class="dc-frames">${[['', 'Original'], ['1', 'Square'], ['0.75', 'Portrait'], ['1.778', 'Wide']].map(([v, n]) => `<button data-dc="aspect" data-arg="${v}" class="${String(x.car || '') === v ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}` : ''}
    ${ph.length ? `<p class="dc-sub">Photos in this chapter’s layout</p><div class="dc-lift">${ph.map((p, k) => `<figure><img src="${esc(p)}" alt=""><button data-dc="lift" data-arg="${k}">Place freely</button></figure>`).join('')}</div>` : ''}
    <label class="mk-add big"><span>＋ Add a photo</span><small>It lands on the page in a frame; drag it anywhere</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-dcfile multiple></label>`;
}
function dcRefreshPhotoPanel() { if (document.querySelector('.dc-tabs .on')?.dataset.arg !== 'photo') return; const p = document.querySelector('.dc-panel'); if (p) p.innerHTML = dcPhotoPanel(); }
{
  const t0 = dcTab; dcTab = function (t) { t0.apply(this, arguments); if (t === 'photo') dcRefreshPhotoPanel(); };
  const s0 = dcSelect; dcSelect = function (i) {
    if (i !== DC.crop) DC.crop = -1; s0.apply(this, arguments);
    const x = dcList()[i];
    if (x?.t === 'img' && document.querySelector('.dc-tabs .on')?.dataset.arg !== 'photo' && DC.mode !== 'doodle') dcTab('photo'); else dcRefreshPhotoPanel();
    document.querySelector('.dc')?.classList.toggle('cropping', DC.crop >= 0);
  };
  const c0 = dcClick; dcClick = function (e) {
    const b = e.target.closest('[data-dc]'), a = b?.dataset.dc, v = b?.dataset.arg, L = dcList(DC.pos, true), x = L[DC.sel];
    if (a === 'lift') return dcLift(+v);
    if (a === 'frameSet' && x) { x.frame = v; save(); dcRender(); return; }
    if (a === 'cropStart' && x) { DC.crop = DC.crop === DC.sel ? -1 : DC.sel; if (DC.crop >= 0 && !x.ar) { const im = new Image(); im.onload = () => { x.ar = +(im.naturalWidth / im.naturalHeight).toFixed(3); save(); dcRender(); }; im.src = x.src; } dcRender(); return; }
    if (a === 'aspect' && x) { if (v) x.car = +v; else delete x.car; save(); dcRender(); return; }
    if (a === 'frame' && x) { const ks = Object.keys(LK_FRAMES), i = ks.indexOf(x.frame || 'polaroid'); x.frame = ks[(i + 1) % ks.length]; save(); dcRender(); return; }
    return c0.apply(this, arguments);
  };
  const ch0 = dcChange; dcChange = async function (e) {
    if (e.target.dataset.dcreplace != null) { const x = dcList()[DC.sel], f = e.target.files[0]; if (!x || !f) return; const src = await new Promise(r => imgShrink(f, r)); if (!src) return; if (typeof checkpoint === 'function') checkpoint(); const im = new Image(); im.onload = () => { x.src = src; x.ar = +(im.naturalWidth / im.naturalHeight).toFixed(3); x.ox = 0; x.oy = 0; save(); dcRender(); }; im.src = src; return; }
    if (e.target.dataset.dcfile != null) { for (const f of [...e.target.files].slice(0, 4)) { const src = await new Promise(r => imgShrink(f, r)); if (!src) continue; const ar = await new Promise(r => { const im = new Image(); im.onload = () => r(+(im.naturalWidth / im.naturalHeight).toFixed(3)); im.onerror = () => r(0); im.src = src; }); dcAdd({t: 'img', src, w: 34, ar, frame: 'polaroid'}); } e.target.value = ''; return; }
    return ch0.apply(this, arguments);
  };
  /* While cropping, dragging moves the picture inside its frame. */
  const d0 = dcDown; dcDown = function (e) {
    const it = e.target.closest('.lk-di.ed'), i = it ? +it.dataset.i : -1;
    if (DC.crop >= 0 && i === DC.crop && !e.target.dataset?.h) {
      const x = dcList()[i], r = it.querySelector('.lk-crop')?.getBoundingClientRect(); if (!r) return d0.apply(this, arguments);
      e.preventDefault(); const sx = e.clientX, sy = e.clientY, ox = x.ox || 0, oy = x.oy || 0, z = x.z || 1;
      const mv = ev => { x.ox = Math.max(-50, Math.min(50, +(ox + (ev.clientX - sx) / r.width * 100 / z).toFixed(2))); x.oy = Math.max(-50, Math.min(50, +(oy + (ev.clientY - sy) / r.height * 100 / z).toFixed(2))); const im = it.querySelector('.lk-crop img'); if (im) im.style.transform = `scale(${z}) translate(${x.ox}%,${x.oy}%)`; };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); save(); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); return;
    }
    return d0.apply(this, arguments);
  };
}
document.addEventListener('input', e => { if (e.target.dataset?.dczoom == null) return; const x = dcList()[DC.sel]; if (!x) return; if (!x.car && !x.ar) x.ar = 1.333; x.z = +e.target.value; const im = document.querySelector(`.dc .lk-di[data-i="${DC.sel}"] .lk-crop img`); if (im) im.style.transform = `scale(${x.z}) translate(${x.ox || 0}%,${x.oy || 0}%)`; clearTimeout(DC.zt); DC.zt = setTimeout(save, 300); });
/* Clicking a photo in the chapter's own layout offers to make it free. */
document.addEventListener('click', e => { const fig = e.target.closest('.dc .jr-paper .jr-polaroid, .dc .jr-paper .jr-collage figure'); if (!fig || DC.mode === 'doodle') return; const all = [...document.querySelectorAll('.dc .jr-paper .jr-polaroid, .dc .jr-paper .jr-collage figure')]; const k = all.indexOf(fig); if (k >= 0 && confirm('Move this photo freely on the page? You can then resize, turn, crop and frame it.')) dcLift(k); });
