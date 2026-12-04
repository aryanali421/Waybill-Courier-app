/* ==================================================================
   Dearloom (v12) · The writing desk (guided questions)
   Six core pages, then optional extra chapters, then finishing
   touches. Every answer autosaves; anything can be skipped.
   ================================================================== */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const ASK_CORE = [
  {title: 'Who is this letter for?', hint: 'Their name, or whatever you call them.', fields: [{k: 'to', type: 'text', ph: 'Their name', req: true}, {k: 'relation', type: 'chips', multi: true, label: 'They are… (pick any)', opts: ['My partner', 'My best friend', 'My mum', 'My dad', 'My sibling', 'Someone I miss', 'Future me', 'A dear friend']}]},
  {title: 'What’s the occasion?', hint: 'Pick as many as fit.', fields: [{k: 'occasion', type: 'chips', multi: true, opts: ['Birthday', 'Anniversary', 'Just because', 'Thank you', 'I’m sorry', 'Missing you', 'Goodbye', 'Congratulations']}, {k: 'tone', type: 'chips', multi: true, label: 'And how should it feel? (pick any)', opts: ['Heartfelt', 'Romantic', 'Playful', 'Nostalgic', 'Grateful', 'Gentle']}]},
  {title: 'Set the mood.', hint: 'I’ve suggested these from your answers. Change anything you like.', mood: true, fields: [{type: 'effect'}, {type: 'atmos'}, {type: 'moment'}]},
  {title: 'Take me back. How did it all begin?', hint: 'The first time you met, the first thing you noticed, where you were.', fields: [{k: 'begin', type: 'long', photo: true, ph: 'It was raining, and you…'}]},
  {title: 'What do you love most about {to}?', hint: 'Be specific. The small things count the most.', fields: [{k: 'admire', type: 'long', photo: true}]},
  {title: 'If they only read one thing, what should it say?', hint: 'This becomes the final letter, the last page they turn.', fields: [{k: 'ending', type: 'long'}]},
  {title: 'Sign it, and choose a song.', hint: 'The song starts softly the moment they break the seal.', fields: [{k: 'from', type: 'text', ph: 'Your name', label: 'Signed,'}, {type: 'music'}]}
];
const ASK_EXTRA = [
  {k: 'little', icon: 'ticket', name: 'An inside joke', title: 'What’s a little thing only the two of you would understand?', hint: 'A nickname, a ritual, a song you both know by heart.', chapter: 'Just between us', photo: true},
  {k: 'moment', icon: 'camera', name: 'A moment I’ll never forget', title: 'Tell me about a moment you’ll never forget.', hint: 'Where were you? What did it feel like?', chapter: 'The moment I keep', photo: true},
  {k: 'secret', icon: 'seal', name: 'Something I’ve never said', title: 'Is there something you’ve never said out loud?', hint: 'It’s tucked away as a hidden note they can choose to open.', secret: true},
  {k: 'future', icon: 'star', name: 'What I hope for us', title: 'What do you hope for, for {to}?', hint: 'A place you want to go, a promise, a wish.', chapter: 'Somewhere ahead'},
  {k: 'thanks', icon: 'letter', name: 'A thank you', title: 'What do you want to thank {to} for?', hint: 'Big or small. Both count.', chapter: 'Thank you for this'},
  {k: 'own', icon: 'plane', name: 'Write your own chapter', title: 'Your own chapter.', hint: 'Give it a title, then write whatever you like.', own: true, photo: true}
];
const AS = (() => { try { return JSON.parse(localStorage.getItem('unfoldAsk2') || 'null') || {view: 'intro', a: {}}; } catch (e) { return {view: 'intro', a: {}}; } })();
function askSave() { try { localStorage.setItem('unfoldAsk2', JSON.stringify(AS)); } catch (e) { try { localStorage.setItem('unfoldAsk2', JSON.stringify({...AS, a: {...AS.a, photos: {}, musicFile: '', extras: (AS.a.extras || []).map(x => ({...x, photo: ''}))}})); } catch (e2) {} } }
const askTo = () => (AS.a.to || '').trim() || 'them';
const askText = s => esc(String(s).replace(/\{to\}/g, askTo()));
function askChosenStickers() { return AS.a.decor || []; }

/* ---------- Shared helpers used across the app ---------- */
function jrExit() { jrClear(); document.body.classList.remove('reader-mode', 'journey-mode', 'desk-mode'); JR.mode = null; document.querySelector('.sp-modal')?.remove(); }
function jrPreviewFrom(d, back) { preview(d); JR.back = back; }
leaveReader = function () { const b = JR.back; JR.back = null; stopMusic(); jrExit(); (b || studio)(); };
for (const n of ['studio', 'library', 'auth', 'templates']) { const f = window[n]; window[n] = function (...a) { stopMusic(); jrExit(); return f.apply(this, a); }; }
creation = () => askStart();
function askBlank() { id = null; draft = blank(); idx = 0; studioTab = 'opening'; save(); studio(); }

/* ---------- The desk ---------- */
const THEME_BTN = () => document.querySelector('header .theme-toggle')?.outerHTML || '';
function deskShell() {
  if (document.querySelector('.desk')) return;
  jrExit(); stopMusic();
  document.body.classList.add('desk-mode');
  app.innerHTML = `<div class="desk"><div class="desk-glow" aria-hidden="true"></div>
    <div class="desk-top"><button class="desk-exit" onclick="askExit()" aria-label="Save and exit"><span aria-hidden="true">✕</span> <b>Save &amp; exit</b></button><div class="desk-prog" id="desk-prog"></div><div class="desk-tools"><span id="desk-save-st" class="desk-save-st" role="status" aria-live="polite"></span><button class="desk-save" onclick="askSaveNow()">Save</button>${THEME_BTN()}</div></div>
    <div class="desk-body"><div class="desk-stage" id="desk-stage"></div><aside class="desk-preview" id="desk-preview" aria-label="Live preview of your letter" hidden></aside></div><p id="notice" class="desk-notice" role="status" aria-live="polite"></p></div>`;
  app.querySelector('.desk').addEventListener('input', () => { const n = document.querySelector('#notice'); if (n && n.textContent) n.textContent = ''; askCollect(); clearTimeout(AS.pt); AS.pt = setTimeout(askPreview, 250); });
  scrollTo(0, 0);
}
function deskSwap(html, dir = 1) {
  const st = document.querySelector('#desk-stage'); if (!st) return;
  const old = st.firstElementChild, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const put = () => {
    st.innerHTML = `<div class="desk-page ${reduce ? '' : dir > 0 ? 'turn-in' : 'turn-back-in'}">${html}</div>`;
    const pg = st.firstElementChild; pg.addEventListener('animationend', e => { if (e.target === pg) pg.className = 'desk-page'; }, {once: true});
    scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'});
    const f = st.querySelector('[data-autofocus]'); if (f && matchMedia('(pointer:fine)').matches) f.focus({preventScroll: true});
  };
  if (old && !reduce) { old.classList.add(dir > 0 ? 'turn-out' : 'turn-back-out'); setTimeout(put, 380); } else put();
}
function deskProgress(i) {
  const pv = document.querySelector('#desk-preview'); if (pv) { pv.hidden = !(typeof i === 'number' || ['Extra chapters', 'Extra chapter', 'Finishing touches'].includes(i)); document.querySelector('.desk')?.classList.toggle('has-preview', !pv.hidden); if (!pv.hidden) setTimeout(askPreview, 0); }
  const p = document.querySelector('#desk-prog'); if (!p) return;
  if (typeof i !== 'number') { p.innerHTML = i ? `<span class="desk-prog-label">${i}</span>` : ''; return; }
  p.innerHTML = `<span class="desk-prog-label">Page ${ROMAN[i]} of ${ROMAN[ASK_CORE.length - 1]}</span><span class="desk-ribbon" aria-hidden="true">${ASK_CORE.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'here' : ''}"></i>`).join('')}</span>`;
}
function askStart() {
  deskShell(); deskProgress(null);
  const a = AS.a, resume = a.to && AS.view !== 'intro';
  deskSwap(`<section class="desk-card desk-intro">
    <div class="desk-seal" aria-hidden="true">✳</div>
    <h1 class="desk-q">Let’s write something <em>worth keeping.</em></h1>
    <p class="desk-lead">Six short pages of questions, then you can add as many extra chapters as you like. Answer in your own words, skip anything, and I’ll bind it into a letter you can watch, change and send.</p>
    <div class="desk-intro-cta">${resume ? `<button class="primary big" onclick="askShow(AS.view,1)">Continue your letter for ${esc(a.to)} →</button><button class="desk-link" onclick="askReset()">Start a new one instead</button>` : `<button class="primary big" data-autofocus onclick="askShow(0,1)">Begin →</button>`}</div>
    <p class="desk-alt">Prefer a blank page? <button class="desk-link" onclick="askBlank()">Open the studio</button> or <button class="desk-link" onclick="templates()">use a template</button>.</p>
  </section>`);
}
function askReset() { AS.view = 0; AS.a = {}; delete AS.sid; askSave(); askShow(0, 1); }
function askExit() { askCollect(); askSave(); stopMusic(); home(); }
function askShow(v, dir = 1) {
  if (SP.obj && !(typeof v === 'number' && ASK_CORE[v]?.fields.some(f => f.type === 'music'))) { stopMusic(); SP.playing = null; SP.obj = null; }
  AS.view = v; askSave(); deskShell();
  if (typeof v === 'number') return askCore(v, dir);
  if (v === 'hub') return askHub(dir);
  if (v === 'touch') return askTouch(dir);
  if (v?.extra) return askExtra(v, dir);
  askStart();
}

/* ---------- Fields ---------- */
function askField(f) {
  const v = AS.a[f.k] ?? '';
  const label = f.label ? `<p class="desk-label">${askText(f.label)}</p>` : '';
  if (f.type === 'text') return `${label}<input class="desk-input" data-k="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" autocomplete="off" ${f.req ? 'required aria-required="true"' : ''} data-autofocus onkeydown="if(event.key==='Enter'){event.preventDefault();askNext()}">`;
  if (f.type === 'chips') { const sel = moodList(v); return `${label}<div class="desk-chips" role="group" aria-label="${esc(f.label || 'Choose')}">${f.opts.map(o => `<button type="button" class="desk-chip ${sel.includes(o) ? 'on' : ''}" aria-pressed="${sel.includes(o)}" onclick="askChip('${f.k}',${esc(JSON.stringify(o))},this,${!!f.multi})">${esc(o)}</button>`).join('')}</div>`; }
  if (f.type === 'effect') return `<p class="desk-label">The effect</p><div class="mood-grid fx" role="radiogroup" aria-label="Effect">${Object.entries(MOOD_EFFECTS).map(([k, e]) => `<button type="button" role="radio" aria-checked="${AS.a.effect === k}" class="mood-card ${AS.a.effect === k ? 'on' : ''}" onclick="askMood('effect','${k}',this)">${fxMini(k)}<b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>`;
  if (f.type === 'atmos') return `<p class="desk-label">The atmosphere <span>pick one or blend a few</span></p><div class="mood-grid at" role="group" aria-label="Atmosphere">${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button type="button" aria-pressed="${moodList(AS.a.atmos).includes(k)}" class="mood-card ${moodList(AS.a.atmos).includes(k) ? 'on' : ''}" onclick="askMood('atmos','${k}',this)"><span class="mood-sw" style="${atmosSwatch(k)}" aria-hidden="true"></span><b>${e.name}</b><small>for ${e.from.toLowerCase()}</small></button>`).join('')}</div>`;
  if (f.type === 'moment') return `<p class="desk-label">How they open it</p><div class="mood-grid mo" role="radiogroup" aria-label="Opening moment">${Object.entries(MOOD_MOMENTS).map(([k, e]) => `<button type="button" role="radio" aria-checked="${AS.a.moment === k}" class="mood-card ${AS.a.moment === k ? 'on' : ''}" onclick="askMood('moment','${k}',this)"><span class="mood-art" aria-hidden="true">${stkSVG(e.art)}</span><b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>`;
  if (f.type === 'long') return `${label}<textarea class="desk-text" data-k="${f.k}" rows="6" placeholder="${esc(f.ph || 'Write it the way you’d say it…')}" data-autofocus onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();askNext()}">${esc(v)}</textarea>${f.photo ? askPhotoField(AS.a.photos?.[f.k], `askPhoto('${f.k}',`) : ''}`;
  if (f.type === 'music') { SP.obj = AS.a; return `<p class="desk-label">The soundtrack</p>${soundPicker()}`; }
  return '';
}
function askPhotoField(src, call) {
  return `<div class="desk-photo">${src ? `<figure><img src="${esc(src)}" alt="Your photo"><button type="button" class="desk-link" onclick="${call}null)">Remove photo</button></figure>` : `<label class="desk-add"><span>＋ Add a photo</span><small>Optional · PNG, JPEG or WebP</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="${call}this.files[0])"></label>`}</div>`;
}
function askCollect() { document.querySelectorAll('#desk-stage [data-k]').forEach(el => { AS.a[el.dataset.k] = el.value.trim(); }); askSave(); }
function askChip(k, v, btn, multi) {
  if (multi) { const cur = moodList(AS.a[k]); AS.a[k] = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; }
  else AS.a[k] = AS.a[k] === v ? '' : v;
  if (k === 'occasion' || k === 'tone') AS.a.moodTouched = false;
  askSave();
  const sel = moodList(AS.a[k]);
  btn.parentElement.querySelectorAll('.desk-chip').forEach(b => { const on = sel.includes(b.textContent); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  askPreview();
}
function askMood(k, v, btn) {
  if (k === 'atmos') { const cur = moodList(AS.a.atmos); AS.a.atmos = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v].slice(-3); if (!AS.a.atmos.length) AS.a.atmos = [v]; }
  else AS.a[k] = v;
  AS.a.moodTouched = true; askSave();
  const box = btn.parentElement, sel = k === 'atmos' ? AS.a.atmos : [AS.a[k]];
  box.querySelectorAll('.mood-card').forEach(b => { const key = (b.getAttribute('onclick').match(/'([a-z]+)',this/) || [])[1], on = sel.includes(key); b.classList.toggle('on', on); b.setAttribute(k === 'atmos' ? 'aria-pressed' : 'aria-checked', on); });
  askPreview();
}
function askMoodDefaults() { if (AS.a.moodTouched && AS.a.effect) return; const s = moodSuggest(AS.a.occasion, AS.a.tone); AS.a.effect = s.effect; AS.a.moment = s.moment; AS.a.atmos = s.atmos; askSave(); }
function askReadImage(f, done) {
  if (!f) return done(null);
  imgShrink(f, done);
}
function askPhoto(k, f) {
  askCollect();
  askReadImage(f, src => { AS.a.photos = AS.a.photos || {}; if (src) AS.a.photos[k] = src; else delete AS.a.photos[k]; askSave(); const box = document.querySelector('.desk-photo'); if (box) box.outerHTML = askPhotoField(AS.a.photos[k], `askPhoto('${k}',`); });
}

/* ---------- Core pages ---------- */
function askCore(i, dir) {
  const q = ASK_CORE[i], last = i === ASK_CORE.length - 1;
  if (!q) return askShow('hub', dir);
  if (q.mood) askMoodDefaults();
  deskProgress(i);
  deskSwap(`<section class="desk-card"><p class="desk-count">Page ${ROMAN[i]}</p>
    <h1 class="desk-q">${askText(q.title)}</h1>${q.hint ? `<p class="desk-hint">${askText(q.hint)}</p>` : ''}
    <div class="desk-fields">${q.fields.map(askField).join('')}</div></section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span>${q.fields.some(f => f.req) ? '' : '<button class="desk-link" onclick="askNext(true)">Skip</button>'}<button class="primary" onclick="askNext()">${last ? 'Continue to chapters →' : 'Continue →'}</button></div>`, dir);
}
function askNext(skip) {
  const v = AS.view;
  if (typeof v !== 'number') return;
  if (!skip) askCollect();
  const req = ASK_CORE[v].fields.find(f => f.req);
  if (req && !(AS.a[req.k] || '').trim()) { const el = document.querySelector(`[data-k="${req.k}"]`); el?.classList.add('shake'); setTimeout(() => el?.classList.remove('shake'), 500); el?.focus(); return notice('Add a name to continue.'); }
  notice('');
  askShow(v + 1 < ASK_CORE.length ? v + 1 : 'hub', 1);
}
function askBack() {
  askCollect(); const v = AS.view;
  if (v === 0) return askStart();
  if (typeof v === 'number') return askShow(v - 1, -1);
  if (v === 'hub') return askShow(ASK_CORE.length - 1, -1);
  if (v === 'touch') return askShow('hub', -1);
}

/* ---------- Optional chapters ---------- */
function askChapters() {
  const a = AS.a, t = s => (s || '').trim(), photos = a.photos || {}, out = [];
  if (t(a.begin)) out.push({title: 'Where it all began', body: t(a.begin), media: photos.begin || ''});
  for (const x of a.extras || []) { const p = ASK_EXTRA.find(e => e.k === x.k); if (p && !p.secret && t(x.body)) out.push({title: p.own ? (t(x.title) || 'One more thing') : p.chapter, body: t(x.body), media: x.photo || '', ref: x.id}); }
  if (t(a.admire)) out.push({title: 'What I love about you', body: t(a.admire), media: photos.admire || ''});
  return out;
}
function askHub(dir) {
  deskProgress('Extra chapters');
  const ex = AS.a.extras || [], ch = askChapters(), secret = ex.find(x => x.k === 'secret' && (x.body || '').trim());
  const toc = ch.map((c, i) => `<li><b>${ROMAN[i]}</b><span>${esc(c.title)}</span>${c.ref ? `<button class="desk-link" onclick="askShow({extra:'edit',id:'${c.ref}'},1)">Edit</button>` : ''}</li>`).join('') + (secret ? `<li class="secret"><b>✉</b><span>A hidden note</span><button class="desk-link" onclick="askShow({extra:'edit',id:'${secret.id}'},1)">Edit</button></li>` : '') + `<li class="end"><b>♥</b><span>The final letter</span></li>`;
  deskSwap(`<section class="desk-card wide"><p class="desk-count">Optional</p>
    <h1 class="desk-q">Want to add more chapters?</h1>
    <p class="desk-hint">Each one becomes another page in ${esc(askTo())}’s letter. Add as many as you like, or none at all.</p>
    <div class="desk-hub">
      <div><p class="desk-label">Your letter so far</p><ol class="desk-toc">${toc}</ol></div>
      <div><p class="desk-label">Add a chapter</p><div class="desk-prompts">${ASK_EXTRA.map(p => { const done = !p.own && ex.some(x => x.k === p.k && (x.body || '').trim()); return `<button class="desk-prompt ${done ? 'done' : ''}" onclick="askShow({extra:'${p.k}'},1)"><span class="desk-prompt-art">${stkSVG(p.icon)}</span><span><b>${esc(p.name)}</b><small>${done ? '✓ Added · tap to edit' : p.secret ? 'A hidden note' : 'A new page'}</small></span></button>`; }).join('')}</div></div>
    </div></section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span><button class="primary" onclick="askShow('touch',1)">Finishing touches →</button></div>`, dir);
}
function askExtra(v, dir) {
  const ex = AS.a.extras = AS.a.extras || [];
  let item = v.id ? ex.find(x => x.id === v.id) : null;
  const p = ASK_EXTRA.find(e => e.k === (item ? item.k : v.extra)); if (!p) return askShow('hub', -1);
  if (!item && !p.own) item = ex.find(x => x.k === p.k);
  const cur = item || {id: 'x' + Date.now().toString(36), k: p.k, title: '', body: '', photo: ''};
  AS.editing = cur;
  deskProgress('Extra chapter');
  deskSwap(`<section class="desk-card"><p class="desk-count">${esc(p.name)}</p>
    <h1 class="desk-q">${askText(p.title)}</h1>${p.hint ? `<p class="desk-hint">${askText(p.hint)}</p>` : ''}
    <div class="desk-fields">${p.own ? `<p class="desk-label">Chapter title</p><input class="desk-input" id="ex-title" value="${esc(cur.title)}" placeholder="e.g. Our first trip together" data-autofocus>` : ''}
    <textarea class="desk-text" id="ex-body" rows="7" placeholder="Write it the way you’d say it…" ${p.own ? '' : 'data-autofocus'}>${esc(cur.body)}</textarea>
    ${p.photo ? askPhotoField(cur.photo, 'askExtraPhoto(') : ''}</div></section>
    <div class="desk-actions"><button class="ghost" onclick="askShow('hub',-1)">Cancel</button><span></span>${item ? '<button class="desk-link danger" onclick="askExtraRemove()">Remove</button>' : ''}<button class="primary" onclick="askExtraSave()">Save chapter</button></div>`, dir);
}
function askExtraPhoto(f) { askReadImage(f, src => { AS.editing.photo = src || ''; const box = document.querySelector('.desk-photo'); if (box) box.outerHTML = askPhotoField(AS.editing.photo, 'askExtraPhoto('); }); }
function askExtraSave() {
  const c = AS.editing, body = document.querySelector('#ex-body').value.trim(), t = document.querySelector('#ex-title');
  if (!body) return notice('Write something first, or press Cancel.');
  c.body = body; if (t) c.title = t.value.trim();
  const ex = AS.a.extras = AS.a.extras || []; if (!ex.includes(c) && !ex.some(x => x.id === c.id)) ex.push(c); else { const i = ex.findIndex(x => x.id === c.id); ex[i] = c; }
  askSave(); askShow('hub', -1);
}
function askExtraRemove() { const c = AS.editing; AS.a.extras = (AS.a.extras || []).filter(x => x.id !== c.id); askSave(); askShow('hub', -1); }

/* ---------- Finishing touches ---------- */
function askSticker(k) {
  const a = AS.a.decor = AS.a.decor || [];
  const j = a.indexOf(k); if (j >= 0) a.splice(j, 1); else if (a.length < 6) a.push(k); else return notice('Six is the limit. Tap one to remove it first.');
  askSave(); stkRefresh(); const n = document.querySelector('#stk-n'); if (n) n.textContent = a.length;
}
function askTouch(dir) {
  deskProgress('Finishing touches');
  if (stkTab === 'Emoji') stkTab = 'Love';
  deskSwap(`<section class="desk-card wide"><p class="desk-count">Finishing touches</p>
    <h1 class="desk-q">Scatter a few stickers through it.</h1>
    <p class="desk-hint">Pressed flowers, stamps, washi tape. Choose up to six, or skip this.</p>
    <p class="desk-label"><b id="stk-n">${(AS.a.decor || []).length}</b> of 6 chosen</p>${stkPicker('askSticker', AS.a.decor || [])}
    ${session ? `<label class="desk-ai"><input type="checkbox" ${AS.a.polish ? 'checked' : ''} onchange="AS.a.polish=this.checked;askSave()"> ✧ Gently polish my wording with AI <small>(your answers are sent to Groq)</small></label>` : ''}
    </section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span><button class="primary big" onclick="askBuild()">Bind my letter ✧</button></div>`, dir);
}

/* ---------- Binding ---------- */
function askCompose() {
  const a = AS.a, to = (a.to || '').trim() || 'you', t = s => (s || '').trim(), occ = moodList(a.occasion)[0], tone = moodList(a.tone)[0];
  const titles = {'Birthday': `Happy birthday, ${to}`, 'Anniversary': 'Us, so far', 'Just because': `A little letter for ${to}`, 'Thank you': `Thank you, ${to}`, 'I’m sorry': `${to}, I’m sorry`, 'Missing you': `Missing you, ${to}`, 'Goodbye': 'Before you go', 'Congratulations': `Look at you, ${to}`};
  const intros = {'Heartfelt': 'There are things I’ve wanted to tell you for a long time. So I wrote them down, and bound them here for you.', 'Romantic': 'Come and sit with me for a few minutes. I want to show you us, the way I see it.', 'Playful': 'Okay. Get comfy. This is a very official record of some very important memories.', 'Nostalgic': 'Some moments stay with us forever. Let me walk you back through a few of mine.', 'Grateful': 'I don’t say thank you enough. So here it is, one page at a time.', 'Gentle': 'Take your time with this. There’s no rush. It’s just for you.'};
  const endings = {'Birthday': `Happy birthday, ${to}. Here’s to another year of you, and to every page we haven’t written yet.`, 'Thank you': 'Thank you, for all of it. I hope you know how much you matter.', 'I’m sorry': 'I’m sorry. I hope this helps you see how much you mean to me.', 'Missing you': 'Wherever you are reading this, I’m missing you. Come home soon.'};
  const scenes = askChapters().map(c => ({title: c.title, body: c.body, secret: '', media: c.media || '', kind: c.media ? 'image' : '', choices: ''}));
  const secret = t((a.extras || []).find(x => x.k === 'secret')?.body);
  if (secret) { if (scenes.length) scenes[Math.min(scenes.length - 1, Math.floor(scenes.length / 2))].secret = secret; else scenes.push({title: 'One more thing', body: 'There’s a note tucked in here. Open it whenever you’re ready.', secret, media: '', kind: '', choices: ''}); }
  if (!scenes.length) scenes.push({title: 'For you', body: 'I wanted you to have this. That’s all. That’s everything.', secret: '', media: '', kind: '', choices: ''});
  const mood = a.effect ? {effect: a.effect, moment: a.moment, atmos: moodList(a.atmos)} : moodSuggest(a.occasion, a.tone);
  return {...blank(), title: titles[occ] || `A letter for ${to}`, to: t(a.to), from: t(a.from), intro: intros[tone] || intros.Heartfelt, ending: t(a.ending) || endings[occ] || `Thank you for being part of my story, ${to}. Here’s to everything still ahead.`, scenes, decor: (a.decor || []).filter(k => STK[k]), music: a.music || '', musicFile: a.music === 'Custom song' ? a.musicFile || '' : '', musicName: a.musicName || '', musicVolume: a.musicVolume ?? .35, musicStart: a.musicStart || 0, musicEnd: a.musicEnd || 0, musicFadeIn: a.musicFadeIn !== false, musicFadeOut: a.musicFadeOut !== false, relation: moodList(a.relation), occasion: moodList(a.occasion), tone: moodList(a.tone), effect: mood.effect, moment: mood.moment, atmos: mood.atmos};
}
async function askBuild() {
  stopMusic(); SP.playing = null; SP.obj = null;
  const d = askCompose(), lines = ['Gathering your pages…', ...d.scenes.map(s => `Binding “${s.title}”…`), 'Pressing the flowers…', 'Warming the wax…'];
  deskProgress('Binding');
  deskSwap(`<section class="desk-bind" role="status"><div class="desk-candle" aria-hidden="true"><i class="flame"></i><i class="wax"></i></div><h1 class="desk-bind-line" id="bind-line">${lines[0]}</h1></section>`, 1);
  let k = 0; const tick = setInterval(() => { const el = document.querySelector('#bind-line'); if (!el) return clearInterval(tick); k = Math.min(k + 1, lines.length - 1); el.textContent = lines[k]; }, 650);
  const wait = new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(4200, 650 * lines.length)));
  let out = d;
  if (AS.a.polish && session) {
    try {
      const prompt = `Polish this personal letter. Keep the writer's own words, voice and every fact; only smooth the phrasing, fix grammar and help it flow. Never invent memories, names or events. Return exactly ${d.scenes.length} scenes in the same order.\nRecipient: ${d.to}\nRelationship: ${moodList(d.relation).join(', ')}\nOccasion: ${moodList(d.occasion).join(', ')}\nTone: ${moodList(d.tone).join(', ')}\n\nTitle: ${d.title}\nIntro: ${d.intro}\n${d.scenes.map((s, i) => `Scene ${i + 1} title: ${s.title}\nScene ${i + 1} body: ${s.body}`).join('\n')}\nFinal letter: ${d.ending}`;
      const j = (await api('ai', {consent: true, mode: 'journey', prompt})).journey;
      out = {...d, title: j.title || d.title, intro: j.intro || d.intro, ending: j.ending || d.ending, scenes: j.scenes.length === d.scenes.length ? d.scenes.map((s, i) => ({...s, title: j.scenes[i].title || s.title, body: j.scenes[i].body || s.body})) : d.scenes};
    } catch (e) { notice('AI polish skipped: ' + e.message); }
  }
  await wait; clearInterval(tick);
  try { if (draft && (draft.scenes?.some(s => s.body) || id)) localStorage.setItem('unfoldDraftPrevious', JSON.stringify(draft)); } catch (e) {}
  /* If the answers were already saved to the account, the finished letter replaces that same copy. */
  const sid = AS.sid || null; id = sid; draft = sid ? {...out, _sid: sid} : out; idx = 0; studioTab = 'opening'; save();
  AS.view = 'intro'; AS.a = {}; delete AS.sid; askSave();
  askResult(true);
}
function askResult(fresh) {
  deskShell(); deskProgress('Your letter is ready');
  const d = draft, secrets = d.scenes.filter(s => s.secret).length;
  deskSwap(`<section class="desk-done">
    <p class="lib-kicker">Bound and ready</p>
    <h1 class="desk-done-title">${esc(d.title)}</h1>
    <p class="desk-lead">${d.scenes.length} chapter${d.scenes.length === 1 ? '' : 's'}${secrets ? ', a hidden note' : ''} and a final letter${d.to ? ' for ' + esc(d.to) : ''}${d.music ? ', with ' + esc(d.music === 'Custom song' ? (d.musicName || 'your song') : d.music) + ' playing' : ''}.</p>
    <ol class="desk-contents">${d.scenes.map((s, i) => `<li><b>${ROMAN[i]}</b><span>${esc(s.title)}</span>${s.secret ? '<i title="Has a hidden note">✉</i>' : ''}</li>`).join('')}<li class="end"><b>♥</b><span>The final letter</span></li></ol>
    <div class="desk-done-cta"><button class="primary big" onclick="jrPreviewFrom(draft,()=>askResult())">▶ Read it as they will</button><button class="big" onclick="studio()">Edit in the studio</button><button class="big" onclick="delivery()">Seal &amp; send ✉</button><button class="big kp-save" onclick="kpSaveNow(this)">Save</button><button class="big kp-offer" onclick="kpDownloads()">⤓ Keep a copy</button></div>
    <button class="desk-link" onclick="askStart()">Write another letter</button>
  </section>`, 1);
  if (fresh) document.querySelector('.desk')?.classList.add('celebrate');
}

/* ---------- Live preview beside the questions ---------- */
function askPreview() {
  const pv = document.querySelector('#desk-preview'); if (!pv || pv.hidden) return;
  const d = askCompose(), fx = d.effect || 'none', song = AS.a.music ? (AS.a.music === 'Custom song' ? (AS.a.musicName || 'Your song') : AS.a.music) : '';
  const ch = askChapters(), secret = (AS.a.extras || []).some(x => x.k === 'secret' && (x.body || '').trim());
  pv.innerHTML = `<p class="desk-label">Live preview</p>
    <div class="pv-book" style="--atmos:${atmosGradient(d.atmos)}">
      <div class="pv-sky">${fxMini(fx)}<span class="pv-moment">${stkSVG(MOOD_MOMENTS[d.moment]?.art || 'seal')}</span></div>
      <div class="pv-page">
        <p class="pv-kick">${AS.a.to ? 'A letter for ' + esc(AS.a.to) : 'A letter for…'}</p>
        <h3 class="pv-title">${AS.a.to || AS.a.occasion ? esc(d.title) : '<i>Your title appears here</i>'}</h3>
        <ol class="pv-toc">${ch.map((c, i) => `<li><b>${ROMAN[i]}</b>${esc(c.title)}</li>`).join('') || '<li class="empty"><b>·</b>Your chapters appear as you answer</li>'}${secret ? '<li><b>✉</b><i>a hidden note</i></li>' : ''}<li><b>♥</b>The final letter</li></ol>
        ${AS.a.from ? `<p class="pv-sign">— ${esc(AS.a.from)}</p>` : ''}
      </div>
    </div>
    <ul class="pv-facts">
      <li><span>Effect</span><b>${MOOD_EFFECTS[fx]?.name || '—'}</b></li>
      <li><span>Atmosphere</span><b>${moodList(d.atmos).map(k => MOOD_ATMOS[k]?.name).filter(Boolean).join(' + ') || '—'}</b></li>
      <li><span>Opens by</span><b>${MOOD_MOMENTS[d.moment]?.name || '—'}</b></li>
      <li><span>Song</span><b>${esc(song) || 'None yet'}</b></li>
    </ul>`;
}
