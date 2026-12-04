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
