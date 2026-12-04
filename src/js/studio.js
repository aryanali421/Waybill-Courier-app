/* ==================================================================
   Dearloom (v12) · The studio
   Each page picks a simple layout (text, photo, quote, collage) and
   is edited directly on the page. "Freeform" unlocks the drag-
   anywhere canvas. Works the same on a phone.
   ================================================================== */

const ST = {panel: 'page', dragFrom: null, saveT: null, typed: false};
const ST_LAYOUTS = [
  ['text', 'Text', 'Words only'], ['photo', 'Photo', 'A big photo, then words'], ['quote', 'Quote', 'One line, beautifully'],
  ['collage', 'Collage', 'Up to four photos'], ['freeform', 'Freeform', 'Drag anything anywhere']
];
const ST_INKS = [['#2e231b', 'Sepia'], ['#1f3550', 'Blue-black'], ['#5a1f2a', 'Burgundy'], ['#2f4a35', 'Forest']];
const ST_FONTS = [['Georgia', 'Book serif', 'Aa'], ['cursive', 'Handwritten', 'Aa'], ['sans-serif', 'Clean', 'Aa']];

const stOwner = () => pageOwner(draft, studioTab, idx);
const stKey = () => pageKey(studioTab);
function stLayout() { const o = stOwner(); if (o?.[stKey()]) return 'freeform'; return studioTab === 'memory' ? (o.layout || (o.media && o.kind === 'image' ? 'photo' : 'text')) : 'classic'; }
function stSaved(msg) {
  save(); const s = document.querySelector('#st-status'); if (!s) return;
  s.textContent = msg || 'Saving…'; clearTimeout(ST.saveT);
  ST.saveT = setTimeout(() => { s.textContent = session ? 'Saved' : 'Saved on this device'; }, 500);
}
function stEdit(el, set) { if (!el.dataset.cp) { checkpoint(); el.dataset.cp = 1; } set(el.value); stSaved(); if (el.tagName === 'TEXTAREA') stGrow(el); }
function stGrow(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
const ICON = {
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
};

/* ---------- The page list ---------- */
function stPages() {
  const item = (tab, i, num, title, sub) => {
    const on = studioTab === tab && (tab !== 'memory' || idx === i);
    return `<li ${tab === 'memory' ? `draggable="true" ondragstart="ST.dragFrom=${i};this.classList.add('dragging')" ondragend="this.classList.remove('dragging')" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="event.preventDefault();this.classList.remove('over');stMove(ST.dragFrom,${i})"` : ''}><button class="st-page ${on ? 'on' : ''}" onclick="choosePage('${tab}',${i})" ${on ? 'aria-current="page"' : ''}><b>${num}</b><span><em>${esc(title) || '<i>Untitled</i>'}</em><small>${sub}</small></span></button></li>`;
  };
  const layoutName = s => s.canvas ? 'Freeform' : (ST_LAYOUTS.find(l => l[0] === (s.layout || (s.media && s.kind === 'image' ? 'photo' : 'text'))) || ST_LAYOUTS[0])[1];
  return `<p class="st-label">Contents</p><ol class="st-list">
    ${item('opening', 0, '✉', 'The envelope', 'Title & opening words')}
    ${draft.scenes.map((s, i) => item('memory', i, ROMAN[i] || i + 1, s.title, layoutName(s) + (s.secret ? ' · hidden note' : ''))).join('')}
    <li><button class="st-add" onclick="stAddChapter()">＋ Add a chapter</button></li>
    ${item('ending', 0, '♥', 'The final letter', 'Your last words')}
  </ol>`;
}
function stAddChapter() { checkpoint(); draft.scenes.push({title: 'A new chapter', body: '', secret: '', media: '', kind: '', choices: '', layout: 'text'}); stSaved(); choosePage('memory', draft.scenes.length - 1); setTimeout(() => { const t = document.querySelector('.st-title-field'); t?.focus(); t?.select(); }, 60); }
function stMove(a, b) { if (a == null || a === b || a < 0 || b < 0 || a >= draft.scenes.length || b >= draft.scenes.length) return; checkpoint(); draft.scenes.splice(b, 0, draft.scenes.splice(a, 1)[0]); idx = b; studioTab = 'memory'; stSaved(); studio(); }
function stDeleteChapter() { if (draft.scenes.length < 2) return notice('A letter needs at least one chapter.'); if (!confirm(`Delete “${draft.scenes[idx].title || 'this chapter'}”? You can undo this.`)) return; checkpoint(); draft.scenes.splice(idx, 1); idx = Math.max(0, idx - 1); stSaved(); studio(); notice('Chapter deleted. Press Undo to bring it back.'); }
function stDuplicate() { checkpoint(); const c = structuredClone(draft.scenes[idx]); c.title = (c.title || 'Chapter') + ' (copy)'; draft.scenes.splice(idx + 1, 0, c); idx++; stSaved(); studio(); }

/* ---------- Photos ---------- */
function stReadImage(f, done) {
  imgShrink(f, done);
}
function stPhoto(f) { stReadImage(f, src => { checkpoint(); const s = draft.scenes[idx]; s.media = src; s.kind = 'image'; stSaved(); studio(); }); }
function stPhotoRemove() { checkpoint(); const s = draft.scenes[idx]; s.media = ''; s.kind = ''; stSaved(); studio(); }
function stCollage(i, f) { stReadImage(f, src => { checkpoint(); const s = draft.scenes[idx]; s.photos = s.photos || []; s.photos[i] = src; s.photos = s.photos.filter(Boolean).slice(0, 4); stSaved(); studio(); }); }
function stCollageRemove(i) { checkpoint(); const s = draft.scenes[idx]; s.photos = (s.photos || []).filter((_, k) => k !== i); stSaved(); studio(); }
function stPhotoSlot(src, onFile, onRemove, big) {
  return src ? `<figure class="st-polaroid ${big ? 'big' : ''}"><img src="${esc(src)}" alt="Photo on this page"><figcaption><label class="st-mini">Replace<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="${onFile}"></label><button class="st-mini" onclick="${onRemove}">Remove</button></figcaption></figure>`
    : `<label class="st-drop ${big ? 'big' : ''}"><span>＋ Add a photo</span><small>PNG, JPEG or WebP · up to 5 MB</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="${onFile}"></label>`;
}

/* ---------- The page itself ---------- */
function stSheet() {
  const L = stLayout(), d = draft, font = d.font === 'cursive' ? 'hand' : d.font === 'sans-serif' ? 'sans' : 'serif';
  const ink = /^#[0-9a-f]{6}$/i.test(d.ink || '') ? d.ink : '#2e231b';
  if (L === 'freeform') return `<div class="st-free">${ffEditor()}</div>`;
  const deco = typeof stkDecor === 'function' ? stkDecor(d, studioTab === 'opening' ? -1 : studioTab === 'ending' ? d.scenes.length : idx).map(s => `<div class="st-deco" style="left:${s.x}%;${s.top != null ? 'top:' + s.top + '%' : 'bottom:' + s.bottom + '%'};width:${s.w}%;aspect-ratio:${STK[s.art].ratio};rotate:${s.rot}deg">${stkSVG(s.art)}</div>`).join('') : '';
  const ta = (val, set, cls, ph) => `<textarea class="${cls}" rows="3" placeholder="${esc(ph)}" oninput="stEdit(this,v=>{${set}=v})">${esc(val)}</textarea>`;
  let inner;
  if (studioTab === 'opening') inner = `<p class="st-kick">A letter for <input class="st-inline" value="${esc(d.to)}" placeholder="their name" oninput="stEdit(this,v=>{draft.to=v})" aria-label="Recipient name"></p>
      <textarea class="st-title-field" rows="1" placeholder="Give your letter a title" oninput="stEdit(this,v=>{draft.title=v;const t=document.querySelector('.st-name');if(t)t.value=v})" aria-label="Letter title">${esc(d.title)}</textarea>
      <div class="st-rule" aria-hidden="true">❦</div>${rtEditor('intro', d.introHtml, d.intro, 'The first words they read when they open it…', 'st-body')}`;
  else if (studioTab === 'ending') inner = `<p class="st-kick">The final letter</p><h2 class="st-title-static">One last thing…</h2>
      ${rtEditor('ending', d.endingHtml, d.ending, 'The last words they’ll read…', 'st-body')}
      <p class="st-sign">— <input class="st-inline" value="${esc(d.from)}" placeholder="your name" oninput="stEdit(this,v=>{draft.from=v})" aria-label="Your signature"></p>`;
  else {
    const s = d.scenes[idx], photos = s.photos || [];
    const title = `<p class="st-kick">Chapter ${ROMAN[idx] || idx + 1}</p><textarea class="st-title-field" rows="1" placeholder="Chapter title" oninput="stEdit(this,v=>{draft.scenes[idx].title=v;const e=document.querySelector('.st-page.on em');if(e)e.textContent=v})" aria-label="Chapter title">${esc(s.title)}</textarea>`;
    const body = rtEditor('body', s.bodyHtml, s.body, L === 'quote' ? 'One line you want them to remember…' : 'Write it the way you’d say it…', L === 'quote' ? 'st-body st-quote' : 'st-body');
    const photo = stPhotoSlot(s.kind === 'image' ? s.media : '', 'stPhoto(this.files[0])', 'stPhotoRemove()', L === 'photo');
    if (L === 'photo') inner = `${title}${photo}${body}`;
    else if (L === 'quote') inner = `${title}${body}`;
    else if (L === 'collage') inner = `${title}<div class="st-collage">${[0, 1, 2, 3].map(k => k <= photos.length ? `<div class="st-cell">${stPhotoSlot(photos[k], `stCollage(${k},this.files[0])`, `stCollageRemove(${k})`)}</div>` : '').join('')}</div>${body}`;
    else inner = `${title}${s.kind === 'image' && s.media ? photo : ''}${body}`;
    if (s.secret) inner += `<button class="st-note" onclick="ST.panel='page';stPanelOpen();document.querySelector('#st-secret')?.focus()" title="Edit the hidden note">✉ hidden note</button>`;
  }
  return `${rtBar()}<article class="st-sheet is-${L} ink-${font}" style="--ink:${ink}">${inner}${deco}</article>`;
}

/* ---------- The side panel ---------- */
function stLayoutPicker() {
  const L = stLayout(), opts = studioTab === 'memory' ? ST_LAYOUTS : [['classic', 'Classic', 'Title and words'], ['freeform', 'Freeform', 'Drag anything anywhere']];
  return `<p class="st-label">Layout</p><div class="st-layouts" role="radiogroup" aria-label="Page layout">${opts.map(([k, n, h]) => `<button role="radio" aria-checked="${L === k}" class="st-layout ${L === k ? 'on' : ''}" onclick="stSetLayout('${k}')"><span class="lay lay-${k}" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>${n}</b><small>${h}</small></button>`).join('')}</div>`;
}
function stSetLayout(L) {
  const o = stOwner(), k = stKey();
  if (L === stLayout()) return;
  checkpoint();
  if (L === 'freeform') { if (o[k + 'Off']) { o[k] = o[k + 'Off']; delete o[k + 'Off']; } else page(); }
  else { if (o[k]) { o[k + 'Off'] = o[k]; delete o[k]; } if (studioTab === 'memory') o.layout = L; }
  selected = -1; stSaved(); studio();
}
function stPagePanel() {
  const L = stLayout();
  let h = stLayoutPicker();
  if (studioTab === 'memory') {
    const s = draft.scenes[idx];
    h += `<p class="st-label">Hidden note</p><textarea id="st-secret" class="st-small-text" rows="3" placeholder="Optional. A folded note they can choose to open." oninput="stEdit(this,v=>{draft.scenes[idx].secret=v})">${esc(s.secret)}</textarea>
      <p class="st-label">This chapter</p><div class="st-row"><button onclick="stMove(idx,idx-1)" ${idx === 0 ? 'disabled' : ''}>↑ Move up</button><button onclick="stMove(idx,idx+1)" ${idx === draft.scenes.length - 1 ? 'disabled' : ''}>↓ Move down</button><button onclick="stDuplicate()">Duplicate</button><button class="st-danger" onclick="stDeleteChapter()">Delete</button></div>`;
  }
  if (L === 'freeform') {
    h += `<div id="ff-panel">${ffPanel()}</div>`;
  } else h += `<p class="st-hint left">Stickers from your letter’s sticker set are placed on this page automatically. Change them in the <button class="desk-link" onclick="stTab('letter')">Letter</button> tab, or switch to Freeform to place them yourself.</p>`;
  return h;
}
function stDecor(k) { const a = draft.decor = draft.decor || []; const j = a.indexOf(k); checkpoint(); if (j >= 0) a.splice(j, 1); else if (a.length < 6) a.push(k); else return notice('Six is the limit. Remove one first.'); stSaved(); studio(); }
function stLetterPanel() {
  const d = draft, song = d.music ? (d.music === 'Custom song' ? (d.musicName || 'Your song') : d.music) : 'No music';
  return `<p class="st-label">Who it’s for</p><input value="${esc(d.to)}" placeholder="Their name" oninput="stEdit(this,v=>{draft.to=v})">
    <p class="st-label">Signed</p><input value="${esc(d.from)}" placeholder="Your name" oninput="stEdit(this,v=>{draft.from=v})">
    <p class="st-label">Handwriting</p><div class="st-fonts">${ST_FONTS.map(([k, n, a]) => `<button class="st-font ${(d.font || 'Georgia') === k ? 'on' : ''} f-${k}" onclick="checkpoint();draft.font='${k}';stSaved();studio()" aria-pressed="${(d.font || 'Georgia') === k}"><span>${a}</span><small>${n}</small></button>`).join('')}</div>
    <p class="st-label">Ink</p><div class="st-row st-swatches">${ST_INKS.map(([c, n]) => `<button class="st-swatch ink ${(d.ink || '#2e231b') === c ? 'on' : ''}" style="background:${c}" aria-label="${n} ink" aria-pressed="${(d.ink || '#2e231b') === c}" onclick="checkpoint();draft.ink='${c}';stSaved();studio()"></button>`).join('')}</div>
    <p class="st-label">Soundtrack</p><button class="st-song" onclick="openSound()">${ICON.music}<span><b>${esc(song)}</b><small>${d.music ? 'Change or preview the song' : 'Add a song that plays when they open it'}</small></span></button>
    <p class="st-label">Reader style</p><div class="st-fonts st-reader">${[['book', 'Candlelit book', '📖'], ['journey', 'Landscape journey', '⛰']].map(([k, n, a]) => `<button class="st-font ${(d.readerStyle || 'book') === k ? 'on' : ''}" aria-pressed="${(d.readerStyle || 'book') === k}" onclick="checkpoint();draft.readerStyle='${k}';stSaved();stTab('letter')"><span>${a}</span><small>${n}</small></button>`).join('')}</div>
    <p class="st-label">The mood</p>
    <div class="st-mood"><span>Effect</span><div class="st-chips">${Object.entries(MOOD_EFFECTS).map(([k, e]) => `<button class="${(d.effect || 'none') === k ? 'on' : ''}" aria-pressed="${(d.effect || 'none') === k}" onclick="stMood('effect','${k}')">${e.name}</button>`).join('')}</div></div>
    <div class="st-mood"><span>Atmosphere <small>(blend up to 3)</small></span><div class="st-chips">${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button class="${moodList(d.atmos).includes(k) ? 'on' : ''}" aria-pressed="${moodList(d.atmos).includes(k)}" onclick="stMood('atmos','${k}')"><i style="${atmosSwatch(k)}"></i>${e.name}</button>`).join('')}</div></div>
    <div class="st-mood"><span>How they open it</span><div class="st-chips">${Object.entries(MOOD_MOMENTS).map(([k, e]) => `<button class="${(d.moment || 'seal') === k ? 'on' : ''}" aria-pressed="${(d.moment || 'seal') === k}" onclick="stMood('moment','${k}')">${e.name}</button>`).join('')}</div></div>
    <p class="st-label">Sticker set <span class="st-count">${(d.decor || []).length} of 6</span></p><p class="st-hint left">Scattered across every non-freeform page.</p>${stkPicker('stDecor', d.decor || [])}
    <details class="st-ai"><summary>✧ AI writing partner</summary><p class="st-hint left">Describe who it’s for and your memories. AI drafts a whole new set of pages (you’ll be asked before anything is replaced).</p><textarea id="canvas-prompt" rows="4" placeholder="Who it’s for, the occasion and a few memories…"></textarea><button id="canvas-generate" onclick="canvasAI()">Draft pages with AI</button></details>`;
}
function stMood(k, v) {
  checkpoint();
  if (k === 'atmos') { const cur = moodList(draft.atmos); draft.atmos = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v].slice(-3); if (!draft.atmos.length) draft.atmos = [v]; }
  else draft[k] = v;
  stSaved(); stTab('letter');
}
function stTab(t) { ST.panel = t; const p = document.querySelector('#st-panel-body'); if (!p) return; p.innerHTML = t === 'letter' ? stLetterPanel() : stPagePanel(); document.querySelectorAll('.st-tabs button').forEach(b => { const on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); stPanelOpen(); }
function stPanelOpen() { document.querySelector('.st-panel')?.classList.add('open'); }

/* ---------- Render ---------- */
studio = function () {
  stopMusic(); jrExit();
  const pk = studioTab + ':' + idx; if (FF.pk !== pk) { FF.pk = pk; FF.sel = []; FF.editing = null; FF.tool = 'select'; }
  if (studioTab === 'design') studioTab = 'memory';
  if (!draft.scenes.length) draft.scenes = blank().scenes;
  idx = Math.max(0, Math.min(idx, draft.scenes.length - 1));
  const song = draft.music ? (draft.music === 'Custom song' ? (draft.musicName || 'Your song') : draft.music) : 'Add music';
  app.innerHTML = `<div class="st">
    <div class="st-bar">
      <div class="st-name-wrap"><input class="st-name" value="${esc(draft.title)}" aria-label="Letter title" oninput="stEdit(this,v=>{draft.title=v;const t=document.querySelector('.st-sheet .st-title-field');if(studioTab==='opening'&&t){t.value=v;stGrow(t)}})"><span id="st-status" class="st-status">${session ? 'Saved' : 'Saved on this device'}</span></div>
      <div class="st-actions">
        <button class="st-icon" onclick="historyStep(true)" aria-label="Undo" title="Undo (Ctrl+Z)">${ICON.undo}</button><button class="st-icon" onclick="historyStep(false)" aria-label="Redo" title="Redo (Ctrl+Shift+Z)">${ICON.redo}</button>
        <button class="st-songbtn" onclick="openSound()" title="Soundtrack">${ICON.music}<span>${esc(song)}</span></button>
        <button onclick="jrPreviewFrom(draft,studio)">${ICON.play}<span>Read it</span></button>
        ${session ? '<button class="st-hide-sm" onclick="persist(\'draft\').then(r=>r&&stSaved(\'Saved to your account\'))">Save</button>' : ''}
        <button class="primary" onclick="delivery()">Seal &amp; send</button>
      </div>
    </div>
    <div class="st-grid">
      <nav class="st-pages" aria-label="Pages">${stPages()}</nav>
      <section class="st-stage" aria-label="Page editor">${stSheet()}<p id="notice" class="notice st-notice" role="status" aria-live="polite"></p></section>
      <aside class="st-panel">
        <div class="st-tabs" role="tablist"><button role="tab" data-t="page" class="${ST.panel === 'page' ? 'on' : ''}" aria-selected="${ST.panel === 'page'}" onclick="stTab('page')">This page</button><button role="tab" data-t="letter" class="${ST.panel === 'letter' ? 'on' : ''}" aria-selected="${ST.panel === 'letter'}" onclick="stTab('letter')">Letter</button></div>
        <div id="st-panel-body" class="st-panel-body">${ST.panel === 'letter' ? stLetterPanel() : stPagePanel()}</div>
      </aside>
    </div></div>`;
  document.querySelectorAll('.st-sheet textarea').forEach(stGrow);
  if (document.querySelector('#ff-paper')) ffBind();
  document.querySelector('.st-page.on')?.scrollIntoView({block: 'nearest', inline: 'center'});
};
// Picking a sticker from the panel refreshes the panel only.
const stBaseStkRefresh = stkRefresh;
stkRefresh = function () { const el = document.querySelector('.st-panel .stk-picker'); if (el) { el.outerHTML = el.dataset.pick === 'stDecor' ? stkPicker('stDecor', draft.decor || []) : stkPicker(); return; } stBaseStkRefresh(); };
// Keep the freeform inspector in sync and keep the page list fresh after undo.
const stBaseRedraw = redraw;
redraw = function () { stBaseRedraw(); const i = document.querySelector('#object-inspector'); if (i) i.innerHTML = objectControls(); };
addEventListener('keydown', e => {
  if (!document.querySelector('.st') || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
  if (document.activeElement?.isContentEditable || (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') && !document.activeElement.classList.contains('st-name'))) return;
  e.preventDefault(); historyStep(!e.shiftKey);
});
