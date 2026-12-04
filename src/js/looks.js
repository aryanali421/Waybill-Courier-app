/* ==================================================================
   Dearloom (v15 stage 2) · Looks
   Themes, papers, borders, fonts, inks, envelopes and seals. One place
   decides how a letter looks, and the maker's preview, the book, every
   reading world and the downloaded copy all use it, so what you choose
   is what they see.
   ================================================================== */

const LOOK_PAPERS = {
  cream:     {name: 'Cream',          c: '#fbf3e2'},
  white:     {name: 'Clean white',    c: '#fffefb'},
  ivory:     {name: 'Laid ivory',     c: '#fbf7ec'},
  parchment: {name: 'Old parchment',  c: '#f1e0bd'},
  blush:     {name: 'Rose blush',     c: '#fbe9e7'},
  sage:      {name: 'Sage',           c: '#eaf0e2'},
  sky:       {name: 'Sky blue',       c: '#e9f1f7'},
  lilac:     {name: 'Lilac',          c: '#efe9f6'},
  kraft:     {name: 'Kraft',          c: '#d9bf98'},
  lined:     {name: 'Lined notebook', c: '#fffdf6'},
  grid:      {name: 'Graph paper',    c: '#fbfcf8'},
  dotted:    {name: 'Dot grid',       c: '#fdfbf5'},
  linen:     {name: 'Linen',          c: '#f6f0e4'},
  watercolour: {name: 'Watercolour',  c: '#fdf8f4'},
  newsprint: {name: 'Newsprint',      c: '#ece6d8'},
  midnight:  {name: 'Midnight chart', c: '#1c2347', dark: true},
  noir:      {name: 'Coffee black',   c: '#2a2320', dark: true}
};
const LOOK_BORDERS = {
  none: 'No border', rule: 'Fine line', double: 'Double line', gilt: 'Gilt frame', deco: 'Art deco', aged: 'Aged edges', airmail: 'Airmail stripes',
  lace: 'Lace', botanical: 'Botanical corners', postal: 'Postmarked', hearts: 'Little hearts', atlas: 'Star chart', washi: 'Washi tape'
};
const LOOK_FONTS = {
  classic:    {name: 'Book serif',    css: "'Literata',Georgia,serif"},
  soft:       {name: 'Soft serif',    css: "'Fraunces',Georgia,serif"},
  romantic:   {name: 'Romantic serif', css: "'Cormorant Garamond',Georgia,serif"},
  book:       {name: 'Old book',      css: "'EB Garamond',Georgia,serif"},
  display:    {name: 'Elegant',       css: "'Playfair Display',Georgia,serif"},
  hand:       {name: 'Handwritten',   css: "'Caveat','Segoe Script','Bradley Hand',cursive", hand: true},
  neat:       {name: 'Neat hand',     css: "'Patrick Hand','Segoe Print',cursive", hand: true},
  flowing:    {name: 'Flowing',       css: "'Dancing Script','Segoe Script',cursive", hand: true},
  script:     {name: 'Calligraphy',   css: "'Pinyon Script','Snell Roundhand',cursive", hand: true, big: true},
  typewriter: {name: 'Typewriter',    css: "'Special Elite','Courier New',monospace"},
  modern:     {name: 'Modern',        css: "system-ui,-apple-system,'Segoe UI',sans-serif"}
};
const LOOK_INKS = [['#2e231b', 'Sepia black'], ['#1f2a44', 'Midnight'], ['#2f4a9a', 'Royal blue'], ['#7a2233', 'Wine'], ['#8a3a6a', 'Plum'], ['#2f5d3a', 'Forest'], ['#6a4a2a', 'Walnut'], ['#3a3a3a', 'Graphite'], ['#c9963c', 'Gold'], ['#f4ead6', 'Cream']];
const LOOK_ENVS = {
  kraft: {name: 'Kraft', c: ['#e2c69f', '#c6a47a', '#d8b98f']}, cream: {name: 'Cream', c: ['#f8eedb', '#e6d3b0', '#efdfc2']},
  white: {name: 'Airmail', c: ['#fbfaf5', '#e8e4da', '#f1eee6'], air: true}, blush: {name: 'Blush', c: ['#f6d3d3', '#e2a9ad', '#efc0c3']},
  sage: {name: 'Sage', c: ['#d9e3cf', '#b0c29e', '#c6d4b6']}, sky: {name: 'Sky', c: ['#d6e5f1', '#a9c3db', '#c0d5e7']},
  navy: {name: 'Navy', c: ['#2e3b6e', '#1d2550', '#26305e'], dark: true}, wine: {name: 'Wine', c: ['#7a2c3c', '#561c29', '#6a2433'], dark: true},
  black: {name: 'Black', c: ['#2c2826', '#171413', '#221e1c'], dark: true}
};
const LOOK_SEALS = {wine: ['#c0566a', '#8c2d3e', '#6e1f2d'], rose: ['#f09aae', '#d0607c', '#a84160'], gold: ['#f2d27e', '#c9962e', '#94691a'], navy: ['#6f86c9', '#2f4a8a', '#1d2f62'], forest: ['#7fb07a', '#3f6e46', '#284a2e'], lilac: ['#c8b0e6', '#8f6ec0', '#644696'], black: ['#6a6260', '#2c2826', '#141110']};
const LOOK_MARKS = ['✳', '♥', '✦', '☾', '❀', '✉', '∞', 'A'];

const LOOK_THEMES = {
  candle:  {name: 'Candlelit library', blurb: 'Gilt edges, cream paper, a wax seal', paper: 'cream', border: 'gilt', font: 'classic', tfont: 'soft', ink: '#2e231b', env: 'kraft', seal: 'wine', mark: '✳', world: 'book', atmos: ['candle'], effect: 'fireflies', moment: 'seal', stickers: ['seal', 'sprig', 'key', 'quill', 'letter']},
  garden:  {name: 'Pressed-flower garden', blurb: 'Botanical corners and flowing script', paper: 'sage', border: 'botanical', font: 'book', tfont: 'script', ink: '#2f5d3a', env: 'sage', seal: 'rose', mark: '❀', world: 'seasons', atmos: ['dawn'], effect: 'petals', moment: 'ribbon', stickers: ['lavender', 'fern', 'rose', 'butterfly', 'daisy', 'tapeflower']},
  atlas:   {name: 'Antique star atlas', blurb: 'Midnight paper, gold ink, constellations', paper: 'midnight', border: 'atlas', font: 'classic', tfont: 'display', ink: '#f1e2bd', env: 'navy', seal: 'gold', mark: '☾', world: 'stars', atmos: ['dawn'], effect: 'sparkles', moment: 'lantern', stickers: ['constellation', 'crescent', 'comet', 'planet', 'compass', 'tapenavy']},
  post:    {name: 'Vintage post office', blurb: 'Typewriter, parchment and postmarks', paper: 'parchment', border: 'postal', font: 'typewriter', tfont: 'soft', ink: '#3b2f2a', env: 'white', seal: 'wine', mark: '✉', world: 'day', atmos: ['sepia'], effect: 'leaves', moment: 'seal', stickers: ['postmark', 'airmail', 'postage', 'stamp', 'ticket', 'tapekraft']},
  kraft:   {name: 'Kraft scrapbook', blurb: 'Brown paper, washi tape and doodles', paper: 'kraft', border: 'washi', font: 'neat', tfont: 'hand', ink: '#2e231b', env: 'kraft', seal: 'black', mark: '♥', world: 'day', atmos: ['golden'], effect: 'confetti', moment: 'ribbon', stickers: ['tapepink', 'camera', 'dheart', 'darrow', 'ticket', 'heart']},
  minimal: {name: 'Modern minimal', blurb: 'White space and a single fine line', paper: 'white', border: 'rule', font: 'modern', tfont: 'display', ink: '#1f2a44', env: 'white', seal: 'black', mark: '✦', world: 'book', atmos: ['dawn'], effect: 'none', moment: 'seal', stickers: []},
  love:    {name: 'Love letter', blurb: 'Blush paper, hearts and a rose seal', paper: 'blush', border: 'hearts', font: 'flowing', tfont: 'script', ink: '#7a2233', env: 'blush', seal: 'rose', mark: '♥', world: 'lofi', atmos: ['rose'], effect: 'petals', moment: 'ribbon', stickers: ['heart', 'rose', 'withlove', 'openme', 'bow', 'xoxo']},
  seaside: {name: 'Seaside postcard', blurb: 'Sky-blue card with airmail stripes', paper: 'sky', border: 'airmail', font: 'hand', tfont: 'display', ink: '#2f4a7a', env: 'white', seal: 'navy', mark: '✳', world: 'seaside', atmos: ['morning'], effect: 'sparkles', moment: 'seal', stickers: ['shell', 'starfish', 'lighthouse', 'sailboat', 'wishyou', 'wave']}
};
const LOOK_BY_OCCASION = {'Birthday': 'kraft', 'Anniversary': 'love', 'Just because': 'garden', 'Thank you': 'candle', 'I’m sorry': 'minimal', 'Missing you': 'atlas', 'Goodbye': 'post', 'Congratulations': 'kraft'};
const LOOK_LEGACY_FONT = {Georgia: 'classic', serif: 'classic', cursive: 'hand', 'sans-serif': 'modern'};

/* Everything about the letter's look, with sensible fallbacks for older letters. */
function lookOf(d) {
  d = d || {};
  const t = LOOK_THEMES[d.look] || null, pick = (v, list, def) => (v && list[v] !== undefined ? v : def);
  const font = pick(d.font, LOOK_FONTS, LOOK_LEGACY_FONT[d.font] || t?.font || 'classic');
  const paper = pick(d.paper, LOOK_PAPERS, t?.paper || 'cream');
  const ink = /^#[0-9a-f]{6}$/i.test(d.ink || '') ? d.ink : (t?.ink || (LOOK_PAPERS[paper].dark ? '#f1e2bd' : '#2e231b'));
  return {theme: d.look || '', paper, border: pick(d.border, LOOK_BORDERS, t?.border || 'none'), font, tfont: pick(d.titleFont, LOOK_FONTS, t?.tfont || (d.look ? font : 'soft')),
    ink, env: pick(d.envelope, LOOK_ENVS, t?.env || 'kraft'), seal: pick(d.sealColor, LOOK_SEALS, t?.seal || 'wine'), mark: lookMark(d, t)};
}
function lookMark(d, t) { const m = String(d.sealMark || t?.mark || '✳'); if (m === 'A') return (String(d.from || '').trim()[0] || '✳').toUpperCase(); return LOOK_MARKS.includes(m) ? m : '✳'; }
const lookFontCSS = k => (LOOK_FONTS[k] || LOOK_FONTS.classic).css;

/* Old font names still work everywhere. */
jrFont = function (f) { return lookFontCSS(LOOK_FONTS[f] ? f : LOOK_LEGACY_FONT[f] || 'classic'); };

/* ---------- Borders ---------- */
function lookBorder(k) {
  const corner = (svg, cls = '') => ['tl', 'tr', 'bl', 'br'].map(p => `<span class="lk-c ${p} ${cls}">${svg}</span>`).join('');
  const svg = (vb, body) => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;
  let inner = '';
  if (k === 'gilt') inner = corner(svg('0 0 60 60', '<path d="M4 56V18C4 10 10 4 18 4H56" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 50V22C10 15 15 10 22 10H50" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="14" cy="14" r="3.2" fill="currentColor"/><path d="M20 20c6-6 14-4 16 2c-6-2-12 0-16 6c-2-4-2-6 0-8z" fill="currentColor" opacity=".8"/>'));
  else if (k === 'deco') inner = corner(svg('0 0 60 60', '<path d="M2 58V2H58M8 58V8H58M14 58V14H58" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M14 14L30 30" stroke="currentColor" stroke-width="1.2"/><rect x="27" y="27" width="7" height="7" transform="rotate(45 30.5 30.5)" fill="currentColor"/>'));
  else if (k === 'botanical') inner = corner(svg('0 0 90 90', `<path d="M6 84C14 50 34 22 84 8" fill="none" stroke="#6b8f5a" stroke-width="2"/>${[[16, 62, -40], [24, 46, 30], [34, 34, -20], [46, 24, 50], [60, 16, 0]].map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="4" transform="rotate(${r} ${x} ${y})" fill="${i % 2 ? '#8db577' : '#7fa46a'}"/>`).join('')}<circle cx="74" cy="11" r="5" fill="#e88aa0"/><circle cx="74" cy="11" r="2" fill="#f7d46b"/><circle cx="12" cy="76" r="4" fill="#b49ad8"/>`), 'bot');
  else if (k === 'hearts') inner = corner(svg('0 0 60 60', `<path d="M14 26C6 20 4 16 4 12C4 8 7 5 10 5C12 5 13.5 6 14 8C14.5 6 16 5 18 5C21 5 24 8 24 12C24 16 22 20 14 26Z" fill="#e06c8c"/><path d="M34 14C30 11 29 9 29 7C29 5 30.5 4 32 4C33 4 33.6 4.6 34 5.4C34.4 4.6 35 4 36 4C37.5 4 39 5 39 7C39 9 38 11 34 14Z" fill="#f2a4b8"/><path d="M10 44C6 41 5 39 5 37C5 35 6.5 34 8 34C9 34 9.6 34.6 10 35.4C10.4 34.6 11 34 12 34C13.5 34 15 35 15 37C15 39 14 41 10 44Z" fill="#f2a4b8"/>`));
  else if (k === 'atlas') inner = corner(svg('0 0 90 90', `<circle cx="0" cy="0" r="62" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="0" cy="0" r="74" fill="none" stroke="currentColor" stroke-width=".7" stroke-dasharray="2 4"/>${Array.from({length: 10}, (_, i) => { const a = i / 9 * Math.PI / 2; return `<path d="M${(Math.cos(a) * 62).toFixed(1)} ${(Math.sin(a) * 62).toFixed(1)}L${(Math.cos(a) * 68).toFixed(1)} ${(Math.sin(a) * 68).toFixed(1)}" stroke="currentColor" stroke-width="1"/>`; }).join('')}<path d="${stkStar(22, 22, 6, 2.4)}" fill="currentColor"/>`));
  else if (k === 'postal') inner = `<span class="lk-pm">${svg('0 0 150 100', `<circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="50" y="47" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="currentColor" letter-spacing="1">BY HAND</text><text x="50" y="61" text-anchor="middle" font-family="Georgia,serif" font-size="9" fill="currentColor">✳ DEARLOOM ✳</text>${[0, 1, 2, 3, 4].map(i => `<path d="M92 ${34 + i * 8}C104 ${30 + i * 8} 118 ${38 + i * 8} 146 ${34 + i * 8}" fill="none" stroke="currentColor" stroke-width="2.4"/>`).join('')}`)}</span>`;
  else if (k === 'washi') inner = `<span class="lk-tape l">${stkSVG('tapepink')}</span><span class="lk-tape r">${stkSVG('tapemint')}</span>`;
  return `<i class="lk-b lk-b-${k}" aria-hidden="true">${inner}</i>`;
}

/* ---------- Decorations placed by hand on a page ---------- */
const LK_FRAMES = {polaroid: 'Polaroid', plain: 'White border', round: 'Rounded', circle: 'Circle', tape: 'Taped', none: 'No frame'};
function lookPageDeco(d, pos) {
  const N = d.scenes?.length || 0, list = pos < 0 ? d.openingDeco : pos >= N ? d.endingDeco : d.scenes[pos]?.deco;
  return Array.isArray(list) ? list.filter(x => x && typeof x === 'object') : [];
}
const lookNum = (v, a, b, def) => { const n = Number(v); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : def; };
function lookDecoItem(x, edit, i) {
  const w = lookNum(x.w, 3, 90, 20), st = `left:${lookNum(x.x, -10, 110, 50)}%;top:${lookNum(x.y, -10, 110, 50)}%;width:${w}%;--r:${lookNum(x.r, -180, 180, 0)}deg`;
  let body = '';
  if (x.t === 'stk' && STK[x.art]) body = `<span class="lk-art" style="aspect-ratio:${STK[x.art].ratio}">${stkSVG(x.art)}</span>`;
  else if (x.t === 'img' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(x.src || '')) {
    const fr = LK_FRAMES[x.frame] ? x.frame : x.frame === 'none' ? 'none' : 'polaroid', car = fr === 'circle' ? 1 : lookNum(x.car, .3, 4, 0) || lookNum(x.ar, .3, 4, 0);
    const z = lookNum(x.z, 1, 4, 1), ox = lookNum(x.ox, -50, 50, 0), oy = lookNum(x.oy, -50, 50, 0);
    const img = `<img src="${esc(x.src)}" alt="" draggable="false" ${car ? `style="transform:scale(${z}) translate(${ox}%,${oy}%)"` : ''}>`;
    body = `<span class="lk-photo f-${fr} ${fr === 'none' ? '' : 'framed'}">${car ? `<span class="lk-crop" style="aspect-ratio:${car}">${img}</span>` : img}${fr === 'tape' ? `<i class="lk-ptape">${stkSVG('tapekraft')}</i>` : ''}</span>`;
  }
  else if (x.t === 'doodle' && /^[MLQCZ0-9.,\s-]+$/.test(x.path || '') && x.vw > 0 && x.vh > 0) body = `<span class="lk-art" style="aspect-ratio:${x.vw / x.vh}"><svg viewBox="0 0 ${x.vw} ${x.vh}" aria-hidden="true"><path d="${x.path}" fill="none" stroke="${safeColor(x.color || '#2e231b')}" stroke-width="${lookNum(x.size, 1, 30, 4)}" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  else if (x.t === 'note' && x.text) body = `<span class="lk-note" style="font-family:${lookFontCSS(x.font || 'hand')};color:${safeColor(x.color || '#2e231b')}">${esc(String(x.text).slice(0, 300))}</span>`;
  else if (x.t === 'emoji' && x.text) body = `<span class="lk-emoji">${esc(String(x.text).slice(0, 8))}</span>`;
  if (!body) return '';
  return `<div class="lk-di ${edit ? 'ed' : ''}" ${edit ? `data-i="${i}" tabindex="0"` : ''} style="${st}">${body}${edit ? '<b class="lk-h rs" data-h="rs" aria-hidden="true"></b><b class="lk-h rt" data-h="rt" aria-hidden="true">⟳</b><button type="button" class="lk-h del" data-h="del" aria-label="Remove">×</button>' : ''}</div>`;
}
function lookDecoLayer(d, pos) {
  const L = lookPageDeco(d, pos); if (!L.length) return '';
  return `<div class="lk-deco" aria-hidden="true">${L.map(x => lookDecoItem(x)).join('')}</div>`;
}

/* Stickers sprinkled across the pages: bigger than before, and never clipped. */
stkDecor = function (d, pos) {
  if (d.sprinkle === 'none') return [];
  const L = (d.decor || []).filter(k => STK[k]); if (!L.length) return [];
  const k = pos + 2, many = d.sprinkle === 'lots', out = [], used = new Set();
  const slots = [[k % 2 ? {x: 78, top: -5, w: 21, rot: 9} : {x: -3, top: -5, w: 20, rot: -8}], [k % 2 ? {x: -4, bottom: -4, w: 19, rot: -10} : {x: 80, bottom: -4, w: 19, rot: 8}], [{x: k % 2 ? 84 : -5, top: 42, w: 15, rot: k % 2 ? 6 : -6}]];
  const n = Math.min(L.length, many ? 3 : 2);
  for (let j = 0; j < n; j++) {
    const id = L[(k * n + j) % L.length]; if (used.has(id)) continue; used.add(id);
    if (STK[id].tape) out.push({art: id, x: 35, top: j ? null : -3, bottom: j ? -3 : null, w: 30, rot: k % 2 ? -3 : 4});
    else out.push({art: id, ...slots[j][0]});
  }
  return out;
};

/* ---------- Dress a rendered page (book or journey) ---------- */
function lookDress(sheet, paper, d, pos) {
  if (!sheet || !paper || paper.classList.contains('is-canvas')) return;
  const L = lookOf(d), P = LOOK_PAPERS[L.paper], F = LOOK_FONTS[L.font];
  sheet.style.setProperty('--paper', P.c); sheet.style.setProperty('--ink', L.ink);
  sheet.style.setProperty('--font', F.css); sheet.style.setProperty('--hfont', lookFontCSS(L.tfont));
  paper.classList.add('lk-on', 'lk-p-' + L.paper, 'lk-f-' + L.font, 'lk-t-' + L.tfont);
  paper.classList.toggle('lk-dark', !!P.dark); paper.classList.toggle('is-hand', !!F.hand); paper.classList.toggle('lk-big', !!F.big);
  if (!paper.querySelector(':scope > .lk-b')) paper.insertAdjacentHTML('afterbegin', lookBorder(L.border));
  if (!paper.querySelector(':scope > .lk-deco')) paper.insertAdjacentHTML('beforeend', lookDecoLayer(d, pos));
}
function lookEnvelope(root, d) {
  if (!root) return;
  const L = lookOf(d), E = LOOK_ENVS[L.env], S = LOOK_SEALS[L.seal];
  root.style.setProperty('--env1', E.c[0]); root.style.setProperty('--env2', E.c[1]); root.style.setProperty('--env3', E.c[2]);
  root.style.setProperty('--seal1', S[0]); root.style.setProperty('--seal2', S[1]); root.style.setProperty('--seal3', S[2]);
  root.classList.add('lk-env'); root.classList.toggle('lk-env-air', !!E.air); root.classList.toggle('lk-env-dark', !!E.dark);
  root.querySelectorAll('.jr-seal .h, .bk-seal .h').forEach(h => { h.textContent = L.mark; });
}

/* Hook the two readers. */
{
  const b0 = bkShow; bkShow = function (pos) {
    b0.apply(this, arguments);
    const pg = [...document.querySelectorAll('.bk-page:not(.gone)')].pop();
    lookDress(pg, pg?.querySelector('.bk-paper'), viewData, BK.pos);
  };
  const a0 = bkArrival; bkArrival = function () { a0.apply(this, arguments); lookEnvelope(document.querySelector('#bk'), viewData); };
  const j0 = jrPaint; jrPaint = function (pos) {
    j0.apply(this, arguments);
    const sh = document.querySelector('#jr-stage .jr-sheet');
    lookDress(sh, sh?.querySelector('.jr-paper'), viewData, JR.pos);
    if (JR.pos === -2) lookEnvelope(document.querySelector('#jr'), viewData);
  };
}

/* More paragraphs on the final page, each with its own style. */
const LK_PARA = {normal: 'Normal', big: 'Big', quote: 'Quote', small: 'Small', ps: 'P.S.'};
function lkEndingMore(d, c) {
  const L = Array.isArray(d?.endingMore) ? d.endingMore : [];
  return L.filter(p => p && String(p.text || '').trim()).map(p => {
    const st = LK_PARA[p.style] ? p.style : 'normal';
    return `<div class="jr-body lk-more lk-more-${st}">${String(p.text).slice(0, 6000).split(/\n{2,}/).map(par => `<p>${jrInk(par.replace(/\n/g, ' '), c)}</p>`).join('')}</div>`;
  }).join('');
}
