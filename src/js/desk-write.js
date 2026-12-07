/* ################################################################
   free.js
   ################################################################ */
/* ==================================================================
   Dearloom (v13) · Freeform, properly free
   Rotate and resize right on the page, put things anywhere (even over
   the edge), make the page longer, select many (shift-click or drag a
   box), group, align, distribute, lock, hide, layer, draw with a pen,
   add shapes and a background image. Snap guides and shortcuts.
   Coordinates: x/w are % of page width, y/h are % of page height.
   ================================================================== */

const FF = {sel: [], tool: 'select', editing: null, clip: null, pen: {color: '#2e231b', w: 3}, drag: null, shapeMenu: false, lenMenu: false};
const FF_LENGTHS = [[100, 'Square'], [125, 'Portrait'], [175, 'Tall'], [250, 'Long'], [400, 'Very long']];
const FF_SHAPES = [['rect', 'Rectangle'], ['ellipse', 'Circle'], ['line', 'Line'], ['arrow', 'Arrow'], ['heart', 'Heart'], ['star', 'Star'], ['frame', 'Frame']];
const FF_PEN_COLORS = ['#2e231b', '#8e2f3c', '#b4532a', '#9a6b22', '#2f4a35', '#1f3550', '#6b3f8c', '#ffffff'];
const n0 = (v, d) => Number.isFinite(Number(v)) ? Number(v) : d;
const ffH = p => n0(p.height, 125);
const ffPage = () => page();

/* ---------- Rendering (shared by the editor and both readers) ---------- */
function ffShape(o) {
  const f = o.fill && o.fill !== 'none' ? o.fill : 'none', s = o.stroke || '#2e231b', sw = n0(o.sw, 2), st = `stroke-width:calc(${sw} * .15625cqw)`, ve = 'vector-effect="non-scaling-stroke"';
  const box = (inner, keep) => `<svg class="ff-svg" viewBox="0 0 100 100" preserveAspectRatio="${keep ? 'xMidYMid meet' : 'none'}" aria-hidden="true">${inner}</svg>`;
  switch (o.shape) {
    case 'ellipse': return box(`<ellipse cx="50" cy="50" rx="50" ry="50" fill="${f}" stroke="${s}" style="${st}" ${ve}/>`);
    case 'line': return box(`<line x1="0" y1="50" x2="100" y2="50" stroke="${s}" style="${st}" stroke-linecap="round" ${ve}/>`);
    case 'arrow': return box(`<path d="M0 50H98M80 28L99 50L80 72" fill="none" stroke="${s}" style="${st}" stroke-linecap="round" stroke-linejoin="round" ${ve}/>`);
    case 'heart': return box(`<path d="M50 90C20 70 4 52 4 33C4 18 16 7 30 7C39 7 46 12 50 19C54 12 61 7 70 7C84 7 96 18 96 33C96 52 80 70 50 90Z" fill="${f === 'none' ? 'none' : f}" stroke="${s}" style="${st}" ${ve}/>`, true);
    case 'star': return box(`<path d="${typeof stkStar === 'function' ? stkStar(50, 54, 48, 21) : ''}" fill="${f}" stroke="${s}" style="${st}" stroke-linejoin="round" ${ve}/>`, true);
    case 'frame': return box(`<rect x="0" y="0" width="100" height="100" fill="${f}" stroke="${s}" style="${st}" ${ve}/><rect x="4" y="4" width="92" height="92" fill="none" stroke="${s}" style="stroke-width:calc(${Math.max(.5, sw / 2)} * .15625cqw)" opacity=".7" ${ve}/>`);
    default: return box(`<rect x="0" y="0" width="100" height="100" rx="${n0(o.radius, 0)}" fill="${f}" stroke="${s}" style="${st}" ${ve}/>`);
  }
}
function ffInner(o, i, edit, c) {
  if (o.type === 'image') return /^data:image\/(png|jpeg|webp|gif);base64,/i.test(o.src || '') ? `<img draggable="false" src="${esc(o.src)}" alt="" style="${o.flip ? 'transform:scaleX(-1)' : ''}">` : '';
  if (o.type === 'sticker') return STK[o.art] ? stkSVG(o.art) : `<span class="ff-emoji">${esc(o.text)}</span>`;
  if (o.type === 'shape') return ffShape(o);
  if (o.type === 'draw') return `<svg class="ff-svg" viewBox="0 0 ${n0(o.vw, 100)} ${n0(o.vh, 100)}" preserveAspectRatio="none" aria-hidden="true"><path d="${esc(o.d || '')}" fill="none" stroke="${esc(o.stroke || '#2e231b')}" style="stroke-width:calc(${n0(o.sw, 3)} * .15625cqw)" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  if (o.type === 'signature' && typeof sigSVG === 'function') return sigSVG(o.sig, o.color);
  if (edit && FF.editing === i) return rtEditor('item:' + i, o.html, o.text, 'Type here…', 'ff-rt');
  const body = c ? rtOr(o.html, o.text, c) : (o.html ? rtClean(o.html) : esc(o.text));
  return `<div class="ff-text">${body}</div>`;
}
function ffStyle(o, i) {
  return `left:${n0(o.x, 0)}%;top:${n0(o.y, 0)}%;width:${n0(o.w, 20)}%;height:${n0(o.h, 20)}%;transform:rotate(${n0(o.angle, 0)}deg);z-index:${i + 1};opacity:${n0(o.opacity, 1)};font-size:${n0(o.size, 22) / 6.4}cqw;color:${safeColor(o.color)};font-family:${fonts.includes(o.font) ? o.font : 'Georgia'}`;
}
function ffPaperStyle(p) {
  return `aspect-ratio:100/${ffH(p)};background-color:${safeColor(p.paper || '#fffaf0')};${/^data:image\//.test(p.bg || '') ? `--bg:url("${p.bg}");--bgo:${n0(p.bgOpacity, 1)};` : ''}`;
}
/* Reader version (replaces the old scrapbook renderer). */
jrCanvas = function (p, c) {
  const items = p.items.map((o, i) => [o, i]).filter(([o]) => !o.hidden).sort((a, b) => n0(a[0].y, 0) - n0(b[0].y, 0));
  let out = '';
  for (const [o, i] of items) {
    if (o.type === 'text' && !o.html && (!o.text || o.text === 'Click twice to write…')) continue;
    const anim = o.type === 'text' ? '' : `<div class="rv ${o.type === 'sticker' ? 'jr-stamp' : 'jr-drop'}" style="--i:${c.i += 2}">`;
    out += `<div class="ff-item t-${o.type}" style="${ffStyle(o, i)}">${anim}${ffInner(o, i, false, c)}${anim ? '</div>' : ''}</div>`;
  }
  return `<div class="jr-canvas ff-paper ${p.bg ? 'has-bg' : ''}" style="${ffPaperStyle(p)}">${out}</div>`;
};

/* ---------- The editor ---------- */
function ffEditor() {
  const p = ffPage();
  const tool = (k, label, icon) => `<button type="button" class="ff-tool ${FF.tool === k ? 'on' : ''}" onclick="ffTool('${k}')" aria-pressed="${FF.tool === k}" title="${label}">${icon}<span>${label}</span></button>`;
  return `${rtBar()}<div class="ff-bar" role="toolbar" aria-label="Freeform tools">
      ${tool('select', 'Select', '⬚')}${tool('text', 'Text', 'T')}${tool('pen', 'Draw', '✎')}
      <div class="ff-pop ${FF.shapeMenu ? 'open' : ''}"><button type="button" class="ff-tool" onclick="FF.shapeMenu=!FF.shapeMenu;FF.lenMenu=false;ffRender()">◇<span>Shapes ▾</span></button><div class="ff-menu">${FF_SHAPES.map(([k, n]) => `<button type="button" onclick="ffAddShape('${k}')">${n}</button>`).join('')}</div></div>
      <label class="ff-tool">▧<span>Photo</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="ffAddPhoto(this.files[0]);this.value=''"></label>
      <button type="button" class="ff-tool" onclick="ST.panel='page';stPanelOpen();document.querySelector('.st-panel .stk-picker')?.scrollIntoView({behavior:'smooth',block:'center'})">✿<span>Sticker</span></button>
      ${typeof sigOpen === 'function' ? `<button type="button" class="ff-tool" onclick="sigOpen('free')">✍<span>Signature</span></button>` : ''}
      <div class="ff-pop ${FF.lenMenu ? 'open' : ''}"><button type="button" class="ff-tool" onclick="FF.lenMenu=!FF.lenMenu;FF.shapeMenu=false;ffRender()">↕<span>Page length ▾</span></button><div class="ff-menu">${FF_LENGTHS.map(([h, n]) => `<button type="button" class="${ffH(p) === h ? 'on' : ''}" onclick="ffLength(${h})">${n}</button>`).join('')}</div></div>
    </div>
    ${FF.tool === 'pen' ? `<div class="ff-penbar"><span>Pen</span>${FF_PEN_COLORS.map(c => `<button type="button" class="ff-dot ${FF.pen.color === c ? 'on' : ''}" style="background:${c}" onclick="FF.pen.color='${c}';ffRender()" aria-label="Pen colour ${c}"></button>`).join('')}<span>Size</span>${[[2, 'Fine'], [4, 'Medium'], [8, 'Bold'], [14, 'Marker']].map(([w, n]) => `<button type="button" class="ff-w ${FF.pen.w === w ? 'on' : ''}" onclick="FF.pen.w=${w};ffRender()">${n}</button>`).join('')}</div>` : ''}
    <div class="ff-wrap"><div id="ff-paper" class="ff-paper editing tool-${FF.tool} ${p.bg ? 'has-bg' : ''}" style="${ffPaperStyle(p)}">
      ${p.items.map((o, i) => o.hidden ? '' : `<div class="ff-item t-${o.type} ${FF.sel.includes(i) ? 'sel' : ''} ${o.locked ? 'locked' : ''} ${FF.editing === i ? 'is-editing' : ''}" data-i="${i}" style="${ffStyle(o, i)}">${ffInner(o, i, true)}</div>`).join('')}
      ${ffBox(p)}<div class="ff-marquee" hidden></div><i class="ff-guide v" hidden></i><i class="ff-guide h" hidden></i>
    </div></div>
    <p class="st-hint">${FF.tool === 'pen' ? 'Draw on the page. Switch back to Select to move your drawing.' : FF.tool === 'text' ? 'Click anywhere on the page to add text.' : 'Shift-click or drag a box to select several · double-click text to write · drag the round handle to rotate (hold Shift to snap)'}</p>`;
}
function ffBox(p) {
  if (!FF.sel.length || FF.editing != null) return '';
  const items = FF.sel.map(i => p.items[i]).filter(Boolean); if (!items.length) return '';
  if (items.length === 1) {
    const o = items[0];
    return `<div class="ff-box single ${o.locked ? 'locked' : ''}" style="left:${o.x}%;top:${o.y}%;width:${o.w}%;height:${o.h}%;transform:rotate(${n0(o.angle, 0)}deg)">${o.locked ? '<span class="ff-lock">🔒</span>' : `<span class="ff-h tl" data-h="tl"></span><span class="ff-h tr" data-h="tr"></span><span class="ff-h bl" data-h="bl"></span><span class="ff-h br" data-h="br"></span><span class="ff-h ml" data-h="ml"></span><span class="ff-h mr" data-h="mr"></span><span class="ff-rot" data-h="rot" title="Drag to rotate"></span><span class="ff-angle" hidden></span>`}</div>`;
  }
  const b = ffBounds(items);
  return `<div class="ff-box multi" style="left:${b.x}%;top:${b.y}%;width:${b.w}%;height:${b.h}%"><span class="ff-count">${items.length} selected</span></div>`;
}
const ffBounds = items => { const x = Math.min(...items.map(o => o.x)), y = Math.min(...items.map(o => o.y)); return {x, y, w: Math.max(...items.map(o => o.x + o.w)) - x, h: Math.max(...items.map(o => o.y + o.h)) - y}; };
function ffRender() {
  const host = document.querySelector('.st-free'); if (!host) return;
  host.innerHTML = ffEditor(); ffBind();
  const pan = document.querySelector('#ff-panel'); if (pan) pan.innerHTML = ffPanel();
  if (FF.editing != null) { const ed = host.querySelector('.ff-rt'); if (ed) { ed.focus(); const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }
}
redraw = function () { ffRender(); };
objectControls = function () { return ffPanel(); };
canvasMarkup = function (p, edit) { return edit ? ffEditor() : jrCanvas(p, {i: 1}); };

/* ---------- The panel ---------- */
const ffName = o => o.type === 'text' ? (o.text || 'Text').slice(0, 24) : o.type === 'image' ? 'Photo' : o.type === 'sticker' ? (STK[o.art]?.name || 'Sticker') : o.type === 'shape' ? (FF_SHAPES.find(s => s[0] === o.shape)?.[1] || 'Shape') : o.type === 'draw' ? 'Drawing' : o.type === 'signature' ? 'Signature' : 'Item';
const ffIcon = o => ({text: 'T', image: '▧', sticker: '✿', shape: '◇', draw: '✎', signature: '✍'})[o.type] || '•';
function ffPanel() {
  const p = ffPage(), sel = FF.sel.filter(i => p.items[i]), items = sel.map(i => p.items[i]);
  const b = (fn, label, dis) => `<button type="button" onclick="${fn}" ${dis ? 'disabled' : ''}>${label}</button>`;
  let h = '';
  if (!items.length) {
    h += `<p class="st-label">Page</p><div class="st-row">${FF_LENGTHS.map(([v, n]) => `<button class="${ffH(p) === v ? 'on' : ''}" onclick="ffLength(${v})">${n}</button>`).join('')}</div>
      <p class="st-label">Paper</p><div class="st-row st-swatches">${colors.map(c => `<button class="st-swatch" style="background:${c}" aria-label="Paper colour ${c}" onclick="checkpoint();page().paper='${c}';stSaved();ffRender()"></button>`).join('')}<input type="color" value="${safeColor(p.paper)}" aria-label="Custom paper colour" onchange="checkpoint();page().paper=this.value;stSaved();ffRender()"></div>
      <p class="st-label">Background image</p>${p.bg ? `<div class="st-row"><button onclick="checkpoint();delete page().bg;stSaved();ffRender()">Remove</button></div><label class="st-mini-label">Fade</label><input type="range" min=".1" max="1" step=".05" value="${n0(p.bgOpacity, 1)}" oninput="page().bgOpacity=+this.value;document.querySelector('#ff-paper').style.setProperty('--bgo',this.value)" onchange="stSaved()">` : `<label class="st-btnlike">＋ Choose an image<input type="file" accept="image/png,image/jpeg,image/webp" onchange="ffBg(this.files[0])"></label>`}`;
  } else {
    const one = items.length === 1 ? items[0] : null, grouped = items.some(o => o.group), locked = items.every(o => o.locked);
    h += `<p class="st-label">${items.length === 1 ? ffName(one) : items.length + ' items'}</p>
      <div class="st-row">${b('ffArrange(1)', 'Forward')}${b('ffArrange(-1)', 'Backward')}${b('ffArrange(99)', 'To front')}${b('ffArrange(-99)', 'To back')}</div>
      <p class="st-label">Align ${items.length === 1 ? 'to page' : ''}</p><div class="st-row ff-align">${[['l', '⇤ Left'], ['c', '↔ Centre'], ['r', 'Right ⇥'], ['t', '⤒ Top'], ['m', '↕ Middle'], ['b', 'Bottom ⤓']].map(([k, n]) => b(`ffAlign('${k}')`, n)).join('')}</div>
      ${items.length > 2 ? `<div class="st-row">${b("ffDistribute('x')", 'Distribute across')}${b("ffDistribute('y')", 'Distribute down')}</div>` : ''}
      <div class="st-row" style="margin-top:8px">${items.length > 1 ? b('ffGroup()', 'Group') : ''}${grouped ? b('ffUngroup()', 'Ungroup') : ''}${b('ffLock()', locked ? 'Unlock' : 'Lock')}${b('ffDuplicate()', 'Duplicate')}${b('ffDelete()', 'Delete')}</div>
      <label class="st-mini-label">Opacity</label><input type="range" min=".1" max="1" step=".05" value="${n0(items[0].opacity, 1)}" oninput="ffSetAll('opacity',+this.value,true)" onchange="stSaved()">`;
    if (one && one.type === 'image') h += `<div class="st-row">${b("ffSetAll('flip',!page().items[FF.sel[0]].flip)", '⇋ Flip')}</div>`;
    if (one && (one.type === 'shape' || one.type === 'draw')) {
      const sw = c => `<button class="st-swatch" style="background:${c}" onclick="ffSetAll('stroke','${c}')" aria-label="Line colour ${c}"></button>`;
      h += `<label class="st-mini-label">Line colour</label><div class="st-row st-swatches">${FF_PEN_COLORS.map(sw).join('')}<input type="color" value="${safeColor(one.stroke)}" onchange="ffSetAll('stroke',this.value)"></div>
        <label class="st-mini-label">Line width</label><input type="range" min="0" max="20" step="1" value="${n0(one.sw, 2)}" oninput="ffSetAll('sw',+this.value,true)" onchange="stSaved();ffRender()">`;
      if (one.type === 'shape' && !['line', 'arrow'].includes(one.shape)) h += `<label class="st-mini-label">Fill</label><div class="st-row st-swatches"><button class="st-swatch" style="background:repeating-linear-gradient(45deg,#fff 0 3px,#ddd 3px 6px)" onclick="ffSetAll('fill','none')" aria-label="No fill"></button>${['#f4a3b4', '#f7d77e', '#b6dba3', '#9cc3d4', '#d9cff0', '#8e2f3c', '#2e231b'].map(c => `<button class="st-swatch" style="background:${c}" onclick="ffSetAll('fill','${c}')" aria-label="Fill ${c}"></button>`).join('')}<input type="color" value="${safeColor(one.fill)}" onchange="ffSetAll('fill',this.value)"></div>${one.shape === 'rect' ? `<label class="st-mini-label">Rounded corners</label><input type="range" min="0" max="50" value="${n0(one.radius, 0)}" oninput="ffSetAll('radius',+this.value,true)" onchange="stSaved();ffRender()">` : ''}`;
    }
    if (one && one.type === 'text') h += `<p class="st-hint left">Double-click the text to write. The toolbar above the page formats it.</p>`;
  }
  h += `<p class="st-label">Layers <span class="st-count">top first</span></p><ol class="ff-layers">${p.items.map((o, i) => [o, i]).reverse().map(([o, i]) => `<li class="${sel.includes(i) ? 'on' : ''}"><button class="ff-layer" onclick="ffSelect([${i}])"><i>${ffIcon(o)}</i>${esc(ffName(o))}${o.group ? ' <small>group</small>' : ''}</button><button class="ff-mini ${o.hidden ? 'off' : ''}" onclick="ffToggle(${i},'hidden')" aria-label="${o.hidden ? 'Show' : 'Hide'} ${esc(ffName(o))}">${o.hidden ? '◌' : '👁'}</button><button class="ff-mini ${o.locked ? 'on' : ''}" onclick="ffToggle(${i},'locked')" aria-label="${o.locked ? 'Unlock' : 'Lock'} ${esc(ffName(o))}">${o.locked ? '🔒' : '🔓'}</button></li>`).join('') || '<li class="empty">Nothing on this page yet</li>'}</ol>`;
  if (typeof stkPicker === 'function') h += `<p class="st-label">Stickers</p>${stkPicker()}`;
  return h;
}

/* ---------- Actions ---------- */
function ffSelect(list) { FF.sel = [...new Set(list)].filter(i => ffPage().items[i]); FF.editing = null; ffRender(); }
function ffTool(t) { FF.tool = t; FF.shapeMenu = false; FF.lenMenu = false; if (t !== 'select') FF.sel = []; FF.editing = null; ffRender(); }
function ffAdd(o, edit) { checkpoint(); const p = ffPage(); p.items.push({angle: 0, opacity: 1, ...o}); FF.sel = [p.items.length - 1]; FF.editing = edit ? p.items.length - 1 : null; FF.tool = 'select'; stSaved(); ffRender(); }
function ffAddShape(k) { FF.shapeMenu = false; const p = ffPage(), wide = ['line', 'arrow'].includes(k); const w = wide ? 40 : 28, h = wide ? 6 * 100 / ffH(p) : 28 * 100 / ffH(p); ffAdd({type: 'shape', shape: k, x: 50 - w / 2, y: 40, w, h, stroke: k === 'heart' ? '#8e2f3c' : '#2e231b', fill: k === 'heart' ? '#e2506a' : k === 'star' ? '#f7c948' : 'none', sw: k === 'frame' ? 3 : 2}); }
function ffAddPhoto(f) {
  imgShrink(f, src => { const im = new Image(); im.onload = () => { const p = ffPage(), w = 46, h = w * (im.height / im.width) * 100 / ffH(p); ffAdd({type: 'image', src, x: 27, y: 20, w, h, angle: -2}); }; im.src = src; });
}
function ffBg(f) { imgShrink(f, src => { checkpoint(); const p = ffPage(); p.bg = src; p.bgOpacity = p.bgOpacity ?? 1; stSaved(); ffRender(); }, 2000); }
function ffLength(h) { FF.lenMenu = false; checkpoint(); const p = ffPage(), old = ffH(p); p.height = h; const k = old / h; p.items.forEach(o => { o.y *= k; o.h *= k; }); stSaved(); ffRender(); }
function ffGrow() { const p = ffPage(), bottom = Math.max(100, ...p.items.filter(o => o.type !== 'sticker' || true).map(o => o.y + o.h)); if (bottom > 101 && ffH(p) < 800) { const old = ffH(p), nh = Math.min(800, Math.ceil(old * (bottom + 4) / 100)), k = old / nh; p.height = nh; p.items.forEach(o => { o.y *= k; o.h *= k; }); notice('The page grew to fit.'); } }
function ffSetAll(k, v, live) { const p = ffPage(); if (!live) checkpoint(); FF.sel.forEach(i => { if (p.items[i]) p.items[i][k] = v; }); if (live) { FF.sel.forEach(i => { const el = document.querySelector(`.ff-item[data-i="${i}"]`); if (el && k === 'opacity') el.style.opacity = v; }); if (k !== 'opacity') ffRenderPaperOnly(); } else { stSaved(); ffRender(); } }
function ffRenderPaperOnly() { const p = ffPage(); FF.sel.forEach(i => { const el = document.querySelector(`.ff-item[data-i="${i}"]`); if (el) el.innerHTML = ffInner(p.items[i], i, true); }); }
function ffArrange(n) {
  checkpoint(); const p = ffPage(), a = p.items, sel = [...FF.sel].sort((x, y) => x - y), picked = sel.map(i => a[i]);
  if (Math.abs(n) === 99) { const rest = a.filter((_, i) => !sel.includes(i)); p.items = n > 0 ? [...rest, ...picked] : [...picked, ...rest]; FF.sel = picked.map(o => p.items.indexOf(o)); }
  else { const order = n > 0 ? [...sel].reverse() : sel; for (const i of order) { const j = i + n; if (j < 0 || j >= a.length || sel.includes(j)) continue; [a[i], a[j]] = [a[j], a[i]]; } FF.sel = picked.map(o => a.indexOf(o)); }
  stSaved(); ffRender();
}
function ffAlign(k) {
  checkpoint(); const p = ffPage(), items = FF.sel.map(i => p.items[i]), one = items.length === 1, b = one ? {x: 0, y: 0, w: 100, h: 100} : ffBounds(items);
  items.forEach(o => { if (o.locked) return; if (k === 'l') o.x = b.x; if (k === 'r') o.x = b.x + b.w - o.w; if (k === 'c') o.x = b.x + b.w / 2 - o.w / 2; if (k === 't') o.y = b.y; if (k === 'b') o.y = b.y + b.h - o.h; if (k === 'm') o.y = b.y + b.h / 2 - o.h / 2; });
  stSaved(); ffRender();
}
function ffDistribute(axis) {
  checkpoint(); const p = ffPage(), items = FF.sel.map(i => p.items[i]).sort((a, b) => axis === 'x' ? a.x - b.x : a.y - b.y), s = axis === 'x' ? 'w' : 'h';
  const first = items[0][axis], last = items[items.length - 1][axis] + items[items.length - 1][s], total = items.reduce((t, o) => t + o[s], 0), gap = (last - first - total) / (items.length - 1);
  let pos = first; items.forEach(o => { o[axis] = pos; pos += o[s] + gap; }); stSaved(); ffRender();
}
function ffGroup() { checkpoint(); const g = 'g' + Date.now().toString(36); FF.sel.forEach(i => { ffPage().items[i].group = g; }); stSaved(); ffRender(); notice('Grouped. Click any part to pick up the whole group.'); }
function ffUngroup() { checkpoint(); FF.sel.forEach(i => { delete ffPage().items[i].group; }); stSaved(); ffRender(); }
function ffLock() { checkpoint(); const p = ffPage(), all = FF.sel.every(i => p.items[i].locked); FF.sel.forEach(i => { p.items[i].locked = !all; }); stSaved(); ffRender(); }
function ffToggle(i, k) { checkpoint(); const o = ffPage().items[i]; o[k] = !o[k]; if (k === 'hidden' && o.hidden) FF.sel = FF.sel.filter(x => x !== i); stSaved(); ffRender(); }
function ffDuplicate() { checkpoint(); const p = ffPage(), g = 'g' + Date.now().toString(36), groups = {}; const copies = FF.sel.map(i => { const o = structuredClone(p.items[i]); o.x += 3; o.y += 3; o.locked = false; if (o.group) o.group = groups[o.group] = groups[o.group] || g + Object.keys(groups).length; return o; }); p.items.push(...copies); FF.sel = copies.map(o => p.items.indexOf(o)); stSaved(); ffRender(); }
function ffDelete() { if (!FF.sel.length) return; checkpoint(); const p = ffPage(), del = new Set(FF.sel.filter(i => !p.items[i]?.locked)); p.items = p.items.filter((_, i) => !del.has(i)); FF.sel = []; stSaved(); ffRender(); }
function ffWithGroups(list) { const p = ffPage(), gs = new Set(list.map(i => p.items[i]?.group).filter(Boolean)); return [...new Set([...list, ...p.items.map((o, i) => gs.has(o.group) ? i : -1).filter(i => i >= 0)])]; }

/* ---------- Pointer work: move, resize, rotate, marquee, draw ---------- */
function ffBind() {
  const paper = document.querySelector('#ff-paper'), wrap = document.querySelector('.ff-wrap'); if (!paper) return;
  wrap.addEventListener('pointerdown', ffDown);
  paper.addEventListener('dblclick', e => { const it = e.target.closest('.ff-item'); if (!it) return; const i = +it.dataset.i, o = ffPage().items[i]; if (o?.type === 'text' && !o.locked) { FF.editing = i; FF.sel = [i]; ffRender(); } });
}
function ffPt(e, paper) { const r = paper.getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100, r}; }
function ffDown(e) {
  if (e.button !== 0) return;
  const paper = document.querySelector('#ff-paper'), p = ffPage(), pt = ffPt(e, paper);
  if (e.target.closest('.rt')) return;
  if (FF.editing != null) { const t = FF.editing; FF.editing = null; ffFitText(t); ffRender(); return; }
  if (FF.tool === 'pen') return e.target.closest('#ff-paper') ? ffPen(e, paper) : undefined;
  if (FF.tool === 'text') { if (!e.target.closest('#ff-paper')) return; e.preventDefault(); return ffAdd({type: 'text', html: '', text: '', x: Math.min(90, pt.x), y: Math.min(95, pt.y), w: 40, h: 10 * 100 / ffH(p), size: 22, color: '#2e231b', font: 'Georgia'}, true); }
  const handle = e.target.dataset?.h, itemEl = e.target.closest('.ff-item');
  e.preventDefault(); paper.setPointerCapture(e.pointerId);
  if (handle && FF.sel.length === 1) return handle === 'rot' ? ffRotate(e, paper) : ffResize(e, paper, handle);
  let idx = itemEl ? +itemEl.dataset.i : -1;
  if (idx < 0 && e.target.closest('.ff-box')) idx = FF.sel[0] ?? -1;
  if (idx < 0) return ffMarquee(e, paper, pt);
  let sel = e.shiftKey ? (FF.sel.includes(idx) ? FF.sel.filter(i => i !== idx) : [...FF.sel, idx]) : FF.sel.includes(idx) ? FF.sel : [idx];
  sel = ffWithGroups(sel); if (sel.join() !== FF.sel.join()) { FF.sel = sel; ffRender(); }
  const moving = FF.sel.filter(i => !p.items[i].locked); if (!moving.length) return;
  const start = moving.map(i => ({i, x: p.items[i].x, y: p.items[i].y})), others = p.items.map((o, i) => [o, i]).filter(([o, i]) => !FF.sel.includes(i) && !o.hidden).map(([o]) => o);
  let moved = false;
  const move = ev => {
    const q = ffPt(ev, document.querySelector('#ff-paper') || paper); let dx = q.x - pt.x, dy = q.y - pt.y;
    if (!moved && Math.hypot(dx, dy) < .5) return; if (!moved) { checkpoint(); moved = true; }
    const b0 = ffBounds(start.map(s => ({x: s.x, y: s.y, w: p.items[s.i].w, h: p.items[s.i].h})));
    const snap = ev.altKey ? {dx, dy, gx: null, gy: null} : ffSnap(b0, dx, dy, others);
    start.forEach(s => { const o = p.items[s.i]; o.x = s.x + snap.dx; o.y = s.y + snap.dy; const el = document.querySelector(`.ff-item[data-i="${s.i}"]`); if (el) { el.style.left = o.x + '%'; el.style.top = o.y + '%'; } });
    const box = document.querySelector('.ff-box'); if (box) { const bb = ffBounds(FF.sel.map(i => p.items[i])); if (FF.sel.length === 1) { box.style.left = p.items[FF.sel[0]].x + '%'; box.style.top = p.items[FF.sel[0]].y + '%'; } else { box.style.left = bb.x + '%'; box.style.top = bb.y + '%'; } }
    ffGuides(snap.gx, snap.gy);
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); ffGuides(null, null); if (moved) { ffGrow(); stSaved(); ffRender(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function ffSnap(b, dx, dy, others) {
  const T = 1, xs = [0, 50, 100], ys = [0, 50, 100];
  others.forEach(o => { xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
  let best = {d: T, v: null, adj: 0}, bestY = {d: T, v: null, adj: 0};
  for (const e of [b.x + dx, b.x + dx + b.w / 2, b.x + dx + b.w]) for (const t of xs) if (Math.abs(e - t) < best.d) best = {d: Math.abs(e - t), v: t, adj: t - e};
  for (const e of [b.y + dy, b.y + dy + b.h / 2, b.y + dy + b.h]) for (const t of ys) if (Math.abs(e - t) < bestY.d) bestY = {d: Math.abs(e - t), v: t, adj: t - e};
  return {dx: dx + best.adj, dy: dy + bestY.adj, gx: best.v, gy: bestY.v};
}
function ffGuides(gx, gy) {
  const v = document.querySelector('.ff-guide.v'), h = document.querySelector('.ff-guide.h'); if (!v) return;
  v.hidden = gx == null; h.hidden = gy == null; if (gx != null) v.style.left = gx + '%'; if (gy != null) h.style.top = gy + '%';
}
function ffMarquee(e, paper, pt) {
  const m = paper.querySelector('.ff-marquee'), p = ffPage(); let moved = false;
  const move = ev => { const q = ffPt(ev, paper); if (!moved && Math.hypot(q.x - pt.x, q.y - pt.y) < .8) return; moved = true; m.hidden = false; const x = Math.min(pt.x, q.x), y = Math.min(pt.y, q.y); m.style.cssText = `left:${x}%;top:${y}%;width:${Math.abs(q.x - pt.x)}%;height:${Math.abs(q.y - pt.y)}%`; m.dataset.box = [x, y, Math.abs(q.x - pt.x), Math.abs(q.y - pt.y)].join(); };
  const up = ev => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up);
    if (!moved) { if (FF.sel.length) { FF.sel = []; ffRender(); } return; }
    const [x, y, w, h] = m.dataset.box.split(',').map(Number);
    let sel = p.items.map((o, i) => (!o.hidden && o.x < x + w && o.x + o.w > x && o.y < y + h && o.y + o.h > y) ? i : -1).filter(i => i >= 0);
    if (ev.shiftKey) sel = [...FF.sel, ...sel];
    FF.sel = ffWithGroups(sel); ffRender();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function ffResize(e, paper, h) {
  const p = ffPage(), i = FF.sel[0], o = p.items[i], r = paper.getBoundingClientRect(), s = {x: o.x, y: o.y, w: o.w, h: o.h}, a = n0(o.angle, 0) * Math.PI / 180, keep = o.type === 'image' || o.type === 'sticker' || o.type === 'signature' || ['heart', 'star'].includes(o.shape);
  const sx = e.clientX, sy = e.clientY; let moved = false;
  const move = ev => {
    if (!moved) { checkpoint(); moved = true; }
    const dxp = ev.clientX - sx, dyp = ev.clientY - sy, lx = dxp * Math.cos(a) + dyp * Math.sin(a), ly = -dxp * Math.sin(a) + dyp * Math.cos(a);
    let dw = lx / r.width * 100, dh = ly / r.height * 100;
    if (h.includes('l')) dw = -dw; if (h[0] === 't') dh = -dh; if (h === 'ml' || h === 'mr') dh = 0;
    let w = Math.max(3, s.w + dw), hh = Math.max(2, s.h + dh);
    if ((keep || ev.shiftKey) && h.length === 2 && h !== 'ml' && h !== 'mr') { const k = Math.max(w / s.w, hh / s.h); w = s.w * k; hh = s.h * k; }
    o.w = w; o.h = hh; o.x = h.includes('l') ? s.x + s.w - w : s.x; o.y = h[0] === 't' ? s.y + s.h - hh : s.y;
    const el = document.querySelector(`.ff-item[data-i="${i}"]`), box = document.querySelector('.ff-box');
    for (const x of [el, box]) if (x) { x.style.left = o.x + '%'; x.style.top = o.y + '%'; x.style.width = o.w + '%'; x.style.height = o.h + '%'; }
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (moved) { ffGrow(); stSaved(); ffRender(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function ffRotate(e, paper) {
  const p = ffPage(), i = FF.sel[0], o = p.items[i], el = document.querySelector(`.ff-item[data-i="${i}"]`), box = document.querySelector('.ff-box'), tag = box.querySelector('.ff-angle');
  const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let moved = false;
  const move = ev => {
    if (!moved) { checkpoint(); moved = true; tag.hidden = false; }
    let ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
    if (ev.shiftKey) ang = Math.round(ang / 15) * 15; else for (const sn of [0, 90, 180, -90, 270, -180]) if (Math.abs(ang - sn) < 3) ang = sn;
    ang = ((ang + 540) % 360) - 180; o.angle = Math.round(ang * 10) / 10;
    el.style.transform = box.style.transform = `rotate(${o.angle}deg)`; tag.textContent = Math.round(o.angle) + '°';
  };
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); if (moved) { stSaved(); ffRender(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up);
}
function ffPen(e, paper) {
  e.preventDefault(); paper.setPointerCapture(e.pointerId);
  const pts = [ffPt(e, paper)], ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('class', 'ff-live'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  const path = document.createElementNS(ns, 'path'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', FF.pen.color); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round'); path.setAttribute('vector-effect', 'non-scaling-stroke'); path.style.strokeWidth = `calc(${FF.pen.w} * .15625cqw)`;
  svg.appendChild(path); paper.appendChild(svg);
  const draw = () => path.setAttribute('d', ffSmooth(pts));
  const move = ev => { const q = ffPt(ev, paper), l = pts[pts.length - 1]; if (Math.hypot(q.x - l.x, q.y - l.y) > .25) { pts.push(q); draw(); } };
  const up = () => {
    paper.removeEventListener('pointermove', move); paper.removeEventListener('pointerup', up); svg.remove();
    if (pts.length < 2) return;
    const xs = pts.map(q => q.x), ys = pts.map(q => q.y), pad = .5, x = Math.min(...xs) - pad, y = Math.min(...ys) - pad, w = Math.max(...xs) - x + pad, h = Math.max(...ys) - y + pad;
    const rel = pts.map(q => ({x: (q.x - x) / w * 1000, y: (q.y - y) / h * 1000}));
    checkpoint(); const p = ffPage(); p.items.push({type: 'draw', d: ffSmooth(rel), vw: 1000, vh: 1000, x, y, w, h, stroke: FF.pen.color, sw: FF.pen.w, angle: 0, opacity: 1});
    stSaved(); ffRender();
  };
  paper.addEventListener('pointermove', move); paper.addEventListener('pointerup', up);
}
/* Catmull-Rom → cubic Bézier: turns a shaky line into a smooth one. */
function ffSmooth(pts) {
  if (pts.length < 3) return `M${pts.map(p => p.x.toFixed(2) + ' ' + p.y.toFixed(2)).join('L')}`;
  let d = `M${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${(p1.x + (p2.x - p0.x) / 6).toFixed(2)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(2)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(2)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}
function ffFitText(i) {
  const el = document.querySelector(`.ff-item[data-i="${i}"]`), paper = document.querySelector('#ff-paper'), o = ffPage().items[i]; if (!el || !paper || !o) return;
  const inner = el.querySelector('.rt,.ff-text'); if (!inner) return;
  const need = inner.scrollHeight / paper.getBoundingClientRect().height * 100; if (need > o.h) { o.h = need + .5; }
  if (!o.text?.trim() && !o.html) { ffPage().items.splice(i, 1); FF.sel = []; }
  save();
}

/* ---------- Keyboard ---------- */
addEventListener('keydown', e => {
  if (!document.querySelector('#ff-paper') || e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
    if (e.key === 'Escape' && FF.editing != null && document.querySelector('#ff-paper')) { const t = FF.editing; FF.editing = null; ffFitText(t); ffRender(); }
    return;
  }
  const p = ffPage(), mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape') { FF.sel = []; FF.tool = 'select'; ffRender(); return; }
  if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); FF.sel = p.items.map((o, i) => o.hidden ? -1 : i).filter(i => i >= 0); ffRender(); return; }
  if (!FF.sel.length) { if (!mod && e.key.toLowerCase() === 't') ffTool('text'); if (!mod && e.key.toLowerCase() === 'p') ffTool('pen'); if (!mod && e.key.toLowerCase() === 'v') ffTool('select'); if (mod && e.key.toLowerCase() === 'v' && FF.clip) { e.preventDefault(); ffPaste(); } return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ffDelete(); return; }
  if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); ffDuplicate(); return; }
  if (mod && e.key.toLowerCase() === 'g') { e.preventDefault(); e.shiftKey ? ffUngroup() : ffGroup(); return; }
  if (mod && e.key.toLowerCase() === 'c') { FF.clip = FF.sel.map(i => structuredClone(p.items[i])); notice(`Copied ${FF.clip.length} item${FF.clip.length > 1 ? 's' : ''}.`); return; }
  if (mod && e.key.toLowerCase() === 'v' && FF.clip) { e.preventDefault(); ffPaste(); return; }
  if (e.key === 'Enter' && FF.sel.length === 1 && p.items[FF.sel[0]].type === 'text') { e.preventDefault(); FF.editing = FF.sel[0]; ffRender(); return; }
  const step = e.shiftKey ? 5 : .5, mv = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[e.key];
  if (mv) { e.preventDefault(); if (!FF.nudge) { checkpoint(); FF.nudge = true; setTimeout(() => FF.nudge = false, 800); } FF.sel.forEach(i => { const o = p.items[i]; if (!o.locked) { o.x += mv[0]; o.y += mv[1]; } }); save(); ffRender(); }
});
function ffPaste() { checkpoint(); const p = ffPage(), add = FF.clip.map(o => ({...structuredClone(o), x: o.x + 4, y: o.y + 4})); p.items.push(...add); FF.sel = add.map(o => p.items.indexOf(o)); stSaved(); ffRender(); }

/* Stickers dropped from the panel land as freeform items. */
stkAdd = function (id) { const s = STK[id]; if (!s) return; const p = ffPage(), w = s.tape ? 30 : s.cat === 'Words' ? 30 : 20, h = w * (100 / ffH(p)) / s.ratio; ffAdd({type: 'sticker', art: id, text: '', x: 50 - w / 2 + (p.items.length % 5) * 3, y: 30 + (p.items.length % 5) * 3, w, h, angle: Math.round(Math.random() * 16 - 8)}); };
stkAddEmoji = function (t) { const p = ffPage(); ffAdd({type: 'sticker', text: t, x: 43, y: 40, w: 14, h: 14 * 100 / ffH(p), size: 48}); };

;
/* ################################################################
   studio.js
   ################################################################ */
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
