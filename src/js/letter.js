/* ################################################################
   book.js
   ################################################################ */
window.dlCalm = window.dlCalm || (() => { try { return localStorage.getItem('unfoldCalm') === '1'; } catch (e) { return false; } });
/* ==================================================================
   Dearloom (v12) · The candlelit book reader
   An interactive opening chosen by the sender (wax seal, birthday
   candles, ribbon, firework or lantern), the letter's own effect and
   atmosphere, pages that turn differently each time it's opened, and
   a big finale. The landscape journey stays available as an option
   (Letter tab → Reader style).
   ================================================================== */

const BK = {active: false, pos: -2, busy: false, revealDone: true, timers: [], history: [], seen: new Set(), trans: 'turn', opened: false};
const BK_TRANS = ['turn', 'slide', 'fade', 'fold', 'rise'];
const bkReduced = () => (typeof dlCalm === 'function' && dlCalm());
const bkN = () => viewData?.scenes?.length || 0;
function bkLater(fn, ms) { const t = setTimeout(fn, bkReduced() ? 0 : ms); BK.timers.push(t); return t; }
function bkClear() { BK.timers.forEach(clearTimeout); BK.timers = []; }
const bkStyleOf = d => d?.readerStyle === 'journey' ? 'journey' : 'book';
const bkEffect = () => MOOD_EFFECTS[viewData.effect] ? viewData.effect : moodSuggest(viewData.occasion, viewData.tone).effect;
const bkMoment = () => MOOD_MOMENTS[viewData.moment] ? viewData.moment : moodSuggest(viewData.occasion, viewData.tone).moment;
const bkAtmos = () => { const a = moodList(viewData.atmos).filter(k => MOOD_ATMOS[k]); return a.length ? a : moodSuggest(viewData.occasion, viewData.tone).atmos; };

/* ---------- Entry points (the journey reader stays reachable) ---------- */
const bkJrPreview = preview, bkJrRender = renderView;
preview = function (d, ident = null, pin = '') {
  if (bkStyleOf(d) === 'journey') { BK.active = false; return bkJrPreview(d, ident, pin); }
  stopMusic(); musicMuted = false; bkClear();
  viewData = structuredClone(d); if (!Array.isArray(viewData.scenes)) viewData.scenes = [];
  viewId = ident; viewPin = pin; viewIndex = -1; JR.mode = 'book';
  Object.assign(BK, {active: true, pos: -2, busy: false, history: [], seen: new Set(), revealDone: true, opened: false, musicStarted: false, trans: BK_TRANS[Math.floor(Math.random() * BK_TRANS.length)]});
  bkShell(); bkArrival();
};
renderView = function () {
  if (!BK.active) return bkJrRender();
  if (!document.querySelector('#bk')) bkShell();
  const pos = viewIndex < 0 ? -1 : Math.min(viewIndex, bkN());
  if (!BK.opened) { BK.opened = true; startMusic(); bkFxAmbient(bkEffect(), .35); }
  bkShow(pos, 1, true);
};
const bkBaseExit = jrExit;
jrExit = function () { bkClear(); BK.active = false; bkFxStop(); bkMicStop(); document.body.classList.remove('book-mode'); bkBaseExit(); };

/* ---------- The room: atmosphere and chrome ---------- */
function bkLum(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255); return .2126 * r + .7152 * g + .0722 * b; }
function bkBg(atm) {
  const c = atm.map(k => MOOD_ATMOS[k].c), f = c[0], l = c[c.length - 1];
  return `radial-gradient(1100px 760px at 18% 12%,${f[2]}40,transparent 62%),radial-gradient(1000px 700px at 88% 92%,${l[1]}66,transparent 60%),${c.length > 1 ? `radial-gradient(900px 600px at 80% 10%,${c[1][1]}55,transparent 60%),` : ''}linear-gradient(160deg,${f[0]},${l[0]} 70%,${l[1]})`;
}
function bkShell() {
  document.body.classList.add('reader-mode', 'book-mode');
  const atm = bkAtmos(), light = bkLum(MOOD_ATMOS[atm[0]].c[0]) > .45;
  app.innerHTML = `<i class="journey" hidden></i><div id="bk" class="bk ${light ? 'bk-light' : ''} ${atm.includes('sepia') ? 'atm-sepia-on' : ''}" style="--bk-bg:${bkBg(atm)}">
    <div class="bk-bg"></div>${atm.map(k => `<div class="bk-atm bk-atm-${k}" aria-hidden="true"></div>`).join('')}
    <canvas class="bk-fx" aria-hidden="true"></canvas>
    <header class="bk-top"><div class="bk-top-l"></div><div class="bk-label" aria-live="polite"></div><div class="bk-top-r"></div></header>
    <main class="bk-stage" id="bk-stage"></main><nav class="bk-nav" hidden aria-label="Pages"></nav><p id="notice" class="bk-notice" role="status" aria-live="polite"></p></div>`;
  bkFxStart(); bkTop();
}
function bkTop() {
  const d = viewData, N = bkN(), p = BK.pos, l = document.querySelector('.bk-top-l'); if (!l) return;
  l.innerHTML = readerRoute ? '<span class="bk-brand">Dearloom</span>' : '<button class="bk-btn ghost small" onclick="leaveReader()">← Exit preview</button>';
  document.querySelector('.bk-label').textContent = p === -2 ? 'Special delivery' : p === -1 ? (d.title || 'A letter') : p >= N ? 'The final letter' : `Chapter ${ROMAN[p] || p + 1} of ${ROMAN[N - 1] || N}`;
  document.querySelector('.bk-top-r').innerHTML = d.music && BK.opened ? `<button class="bk-btn ghost small music-toggle" onclick="toggleMusic()" aria-label="${musicMuted ? 'Unmute' : 'Mute'} background music" aria-pressed="${musicMuted}">${musicMuted ? '🔇' : '♫'}</button>` : '';
}

/* ---------- Effects: one particle engine for every mood ---------- */
const FX_MAX = matchMedia('(pointer: coarse)').matches ? 110 : 180;
const FX = {cv: null, g: null, W: 0, H: 0, parts: [], amb: null, level: 0, last: 0, raf: 0};
const FX_COL = {confetti: ['#f2c14e', '#e2506a', '#6aa9e0', '#7fc28a', '#f4a3b4', '#fff1c9'], balloons: ['#e64d5f', '#f2c14e', '#6aa9e0', '#f4a3b4', '#7fc28a'], petals: ['#f4a3b4', '#e7778f', '#ffd3dc'], leaves: ['#c9772f', '#d9a441', '#9a4a2a', '#b8622a'], fireworks: ['#f7d77e', '#f4a3b4', '#9ad0f5', '#b6dba3', '#ffffff']};
function bkFxStart() {
  FX.cv = document.querySelector('.bk-fx'); if (!FX.cv) return; FX.g = FX.cv.getContext('2d'); FX.parts = []; FX.amb = null; FX.level = 0;
  bkFxSize(); cancelAnimationFrame(FX.raf); FX.last = performance.now(); FX.raf = requestAnimationFrame(bkFxLoop);
}
function bkFxStop() { cancelAnimationFrame(FX.raf); FX.parts = []; FX.amb = null; }
function bkFxSize() { if (!FX.cv) return; const dpr = Math.min(matchMedia('(pointer: coarse)').matches ? 1 : 1.5, devicePixelRatio || 1); FX.W = innerWidth; FX.H = innerHeight; FX.cv.width = FX.W * dpr; FX.cv.height = FX.H * dpr; FX.g.setTransform(dpr, 0, 0, dpr, 0, 0); }
function bkFxAmbient(type, level) { FX.amb = type === 'none' ? null : type; FX.level = level; }
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
function fxSpawn(type, o = {}) {
  const W = FX.W, H = FX.H, top = o.y ?? -20;
  switch (type) {
    case 'confetti': return {t: type, x: o.x ?? R(0, W), y: o.y ?? -20, vx: o.vx ?? R(-1, 1), vy: o.vy ?? R(1.2, 2.6), rot: R(0, 6), vr: R(-.2, .2), w: R(5, 9), h: R(8, 14), c: pick(FX_COL.confetti), ph: R(0, 6), life: 600};
    case 'balloons': return {t: type, x: o.x ?? R(20, W - 20), y: o.y ?? H + 60, vx: 0, vy: R(-1.6, -.9) * (o.fast ? 2 : 1), r: R(16, 26), c: pick(FX_COL.balloons), ph: R(0, 6), life: 900};
    case 'petals': case 'leaves': return {t: type, x: o.x ?? R(-20, W), y: o.y ?? -20, vx: o.vx ?? R(.2, 1.1), vy: o.vy ?? R(.7, 1.6), rot: R(0, 6), vr: R(-.04, .04), s: R(5, 10), c: pick(FX_COL[type]), ph: R(0, 6), life: 900};
    case 'sparkles': return {t: type, x: o.x ?? R(0, W), y: o.y ?? R(0, H), vx: o.vx ?? 0, vy: o.vy ?? 0, s: R(3, 9), age: 0, max: R(50, 110), life: 110};
    case 'fireflies': return {t: type, x: o.x ?? R(0, W), y: o.y ?? R(H * .25, H), a: R(0, 6), ph: R(0, 6), age: 0, life: R(500, 900)};
    case 'lanterns': return {t: type, x: o.x ?? R(20, W - 20), y: o.y ?? H + 40, vy: R(-.9, -.4) * (o.fast ? 2 : 1), s: R(8, 18) * (o.big ? 1.6 : 1), ph: R(0, 6), life: 1400};
    case 'fireworks': return {t: 'rocket', x: o.x ?? R(W * .15, W * .85), y: H + 10, vy: R(-11, -8), ty: o.ty ?? R(H * .12, H * .45), c: pick(FX_COL.fireworks), big: !!o.big, life: 300};
    case 'spark': return {t: 'spark', x: o.x, y: o.y, vx: o.vx, vy: o.vy, c: o.c, age: 0, life: o.life || R(50, 90), s: o.s || R(1.4, 2.6)};
  }
}
function fxBurstAt(x, y, c, n = 46, speed = 5) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + R(-.05, .05), v = R(speed * .5, speed); FX.parts.push(fxSpawn('spark', {x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: Math.random() < .2 ? '#fff' : c})); } }
function bkFxBurst(type, o = {}) {
  if (!FX.cv || bkReduced() || type === 'none') return;
  const W = FX.W, H = FX.H, big = o.big;
  if (type === 'confetti') for (let i = 0; i < (big ? 220 : 120); i++) { const fromSide = big && i % 2; FX.parts.push(fxSpawn('confetti', fromSide ? {x: i % 4 === 1 ? -10 : W + 10, y: R(H * .3, H * .7), vx: (i % 4 === 1 ? 1 : -1) * R(3, 8), vy: R(-7, -2)} : {x: o.x ?? R(0, W), y: (o.y ?? -20) + R(-40, 0), vx: R(-2.5, 2.5), vy: R(1, 4)})); }
  else if (type === 'balloons') for (let i = 0; i < (big ? 26 : 14); i++) FX.parts.push(fxSpawn('balloons', {y: H + R(20, 260), fast: true}));
  else if (type === 'petals' || type === 'leaves') for (let i = 0; i < (big ? 120 : 60); i++) FX.parts.push(fxSpawn(type, {y: R(-H * .6, -10), vx: R(.4, 2), vy: R(1, 2.4)}));
  else if (type === 'sparkles') for (let i = 0; i < (big ? 90 : 50); i++) FX.parts.push(fxSpawn('sparkles', {x: (o.x ?? W / 2) + R(-W * .45, W * .45), y: (o.y ?? H * .4) + R(-H * .35, H * .35)}));
  else if (type === 'fireflies') for (let i = 0; i < (big ? 70 : 40); i++) FX.parts.push(fxSpawn('fireflies', {}));
  else if (type === 'lanterns') for (let i = 0; i < (big ? 30 : 16); i++) FX.parts.push(fxSpawn('lanterns', {y: H + R(20, 300), fast: true}));
  else if (type === 'fireworks') for (let i = 0; i < (big ? 7 : 4); i++) bkLater(() => FX.parts.push(fxSpawn('fireworks', {big})), i * R(180, 380));
}
const FX_GLOW = {};
function fxGlow(key, r, inner, outer) {
  if (FX_GLOW[key]) return FX_GLOW[key];
  const c = document.createElement('canvas'), d = Math.ceil(r * 2); c.width = c.height = d; const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, d, d); return (FX_GLOW[key] = c);
}
function bkFxLoop(now) {
  if (!FX.cv || !FX.cv.isConnected) return;
  FX.raf = requestAnimationFrame(bkFxLoop);
  /* Rest when nothing is happening or the tab is hidden: no repainting an empty screen 60 times a second. */
  if (document.hidden) { FX.last = now; return; }
  if (!FX.parts.length && !FX.amb) { if (!FX.clean) { FX.g.clearRect(0, 0, FX.W, FX.H); FX.clean = true; } FX.last = now; return; }
  FX.clean = false;
  const dt = Math.min(3, (now - FX.last) / 16.67), g = FX.g, W = FX.W, H = FX.H, t = now / 1000; FX.last = now;
  if (FX.amb && !bkReduced()) {
    const rate = {confetti: .25, balloons: .03, petals: .35, leaves: .3, sparkles: .5, fireflies: .12, lanterns: .04, fireworks: .012}[FX.amb] * FX.level;
    if (Math.random() < rate * dt && FX.parts.length < FX_MAX) FX.parts.push(fxSpawn(FX.amb, FX.amb === 'sparkles' ? {} : FX.amb === 'fireworks' ? {} : {}));
  }
  g.clearRect(0, 0, W, H);
  for (let i = FX.parts.length - 1; i >= 0; i--) {
    const p = FX.parts[i]; p.life -= dt; if (p.life <= 0 || p.y > H + 80 || p.y < -400) { FX.parts.splice(i, 1); continue; }
    if (p.t === 'confetti') { p.vy = Math.min(p.vy + .06 * dt, 3.2); p.vx *= Math.pow(.99, dt); p.x += (p.vx + Math.sin(t * 2 + p.ph) * .4) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(t * 6 + p.ph), 1); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    else if (p.t === 'balloons') { p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * .5 * dt; g.strokeStyle = 'rgba(240,230,210,.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y + p.r * 1.2); g.quadraticCurveTo(p.x - 8, p.y + p.r * 1.2 + 30, p.x + 2, p.y + p.r * 1.2 + 60); g.stroke(); g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 1.2, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(p.x - p.r * .35, p.y - p.r * .45, p.r * .2, p.r * .35, .4, 0, 6.283); g.fill(); }
    else if (p.t === 'petals' || p.t === 'leaves') { p.x += (p.vx + Math.sin(t * 1.4 + p.ph) * .8) * dt; p.y += p.vy * dt; p.rot += p.vr * dt + Math.sin(t + p.ph) * .01; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.c; g.beginPath(); if (p.t === 'petals') { g.moveTo(0, -p.s); g.quadraticCurveTo(p.s, 0, 0, p.s); g.quadraticCurveTo(-p.s * .6, 0, 0, -p.s); } else { g.ellipse(0, 0, p.s * 1.2, p.s * .5, 0, 0, 6.283); } g.fill(); g.restore(); }
    else if (p.t === 'sparkles') { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.sin(Math.min(1, p.age / p.max) * Math.PI), s = p.s * k; if (p.age > p.max) { p.life = 0; continue; } g.fillStyle = `rgba(255,226,150,${k})`; g.beginPath(); g.moveTo(p.x, p.y - s * 2); g.quadraticCurveTo(p.x, p.y, p.x + s * 2, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + s * 2); g.quadraticCurveTo(p.x, p.y, p.x - s * 2, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - s * 2); g.fill(); }
    else if (p.t === 'fireflies') { p.age += dt; p.a += R(-.12, .12) * dt; p.x += Math.cos(p.a) * .45 * dt; p.y += Math.sin(p.a) * .3 * dt; const glow = (.25 + .75 * Math.max(0, Math.sin(t * 2 + p.ph))) * Math.min(1, p.age / 40, p.life / 40); g.globalAlpha = Math.max(0, Math.min(1, glow)); g.drawImage(fxGlow('ff', 10, 'rgba(255,232,150,1)', 'rgba(255,210,120,0)'), p.x - 10, p.y - 10); g.globalAlpha = 1; }
    else if (p.t === 'lanterns') { p.y += p.vy * dt; p.x += Math.sin(t * .6 + p.ph) * .3 * dt; const fl = .8 + .2 * Math.sin(t * 8 + p.ph), s = p.s; g.globalAlpha = .35 * fl; g.drawImage(fxGlow('ln', 30, 'rgba(255,190,100,1)', 'rgba(255,170,80,0)'), p.x - s * 3, p.y - s * 3, s * 6, s * 6); g.globalAlpha = 1; g.fillStyle = '#f59a3c'; g.beginPath(); g.moveTo(p.x - s * .7, p.y - s); g.lineTo(p.x + s * .7, p.y - s); g.lineTo(p.x + s * .9, p.y + s * .8); g.quadraticCurveTo(p.x, p.y + s * 1.15, p.x - s * .9, p.y + s * .8); g.closePath(); g.fill(); g.fillStyle = `rgba(255,214,130,${fl})`; g.beginPath(); g.moveTo(p.x - s * .45, p.y - s * .8); g.lineTo(p.x + s * .45, p.y - s * .8); g.lineTo(p.x + s * .55, p.y + s * .65); g.quadraticCurveTo(p.x, p.y + s * .9, p.x - s * .55, p.y + s * .65); g.closePath(); g.fill(); }
    else if (p.t === 'rocket') { p.y += p.vy * dt; p.vy *= Math.pow(.985, dt); g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(p.x, p.y, 2, 0, 6.283); g.fill(); if (Math.random() < .6) FX.parts.push(fxSpawn('spark', {x: p.x, y: p.y + 4, vx: R(-.3, .3), vy: R(.5, 1.5), c: '#ffcf7a', life: 25, s: 1.2})); if (p.y <= p.ty || p.vy > -1.5) { fxBurstAt(p.x, p.y, p.c, p.big ? 90 : 60, p.big ? 7 : 5); p.life = 0; } }
    else if (p.t === 'spark') { p.age += dt; p.vy += .05 * dt; p.vx *= Math.pow(.985, dt); p.vy *= Math.pow(.985, dt); p.x += p.vx * dt; p.y += p.vy * dt; const a = Math.max(0, 1 - p.age / p.life); g.globalAlpha = a; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, 6.283); g.fill(); g.globalAlpha = 1; if (p.age >= p.life) p.life = 0; }
  }
}
addEventListener('resize', () => { if (BK.active) bkFxSize(); });

/* ---------- The five openings ---------- */
function bkArrival() {
  BK.pos = -2; bkTop(); document.querySelector('.bk-nav').hidden = true; document.querySelector('#bk')?.classList.add('fx-front');
  const d = viewData, N = bkN(), m = bkMoment(), mins = Math.max(1, Math.round((typeof jrWordCount === 'function' ? jrWordCount(d) : 200) / 170 + (N + 2) * .3));
  const hint = {seal: 'Tap the seal to open', candles: 'Make a wish, then blow out the candles', ribbon: 'Pull the bow to untie the ribbon', firework: 'Tap the fuse to light it', lantern: 'Press and hold to light the lantern'}[m];
  document.querySelector('#bk-stage').innerHTML = `<section class="bk-arrive bk-m-${m}">
    <p class="bk-kick">Special delivery${d.from ? ' · from ' + esc(d.from) : ''}</p>
    <h1 class="bk-for">${d.to ? 'For ' + esc(d.to) : 'For you'}</h1>
    <div class="bk-moment">${bkMomentArt(m)}</div>
    <p class="bk-hint" id="bk-hint">${hint}</p>
    ${m === 'candles' ? '<button class="bk-btn ghost small bk-mic" onclick="bkMic()">Or blow into your microphone</button>' : ''}
    <p class="bk-meta">${N} chapter${N === 1 ? '' : 's'} · about ${mins} min${d.music ? ' · best with sound' : ''}</p></section>`;
  if (m === 'ribbon') bkRibbonBind(); if (m === 'lantern') bkLanternBind(); if (m === 'firework') bkFuseBind();
  bkFxAmbient(m === 'lantern' || m === 'firework' ? 'fireflies' : null, .25);
}
function bkMomentArt(m) {
  if (m === 'seal') return `<div class="bk-env"><div class="bk-env-back"></div><div class="bk-env-letter"><span>${esc(viewData.title || 'A letter for you')}</span></div><div class="bk-env-front"></div><div class="bk-env-flap"></div><button class="bk-seal" onclick="bkSealBreak(this)" aria-label="Break the seal and open your letter"><span class="h l">✳</span><span class="h r">✳</span></button></div>`;
  if (m === 'candles') return `<svg class="bk-cake" viewBox="0 0 320 300" role="group" aria-label="A birthday cake with three lit candles">
      <ellipse cx="160" cy="276" rx="140" ry="16" fill="#000" opacity=".3"/><ellipse cx="160" cy="266" rx="122" ry="14" fill="#efe3cf"/>
      <rect x="62" y="186" width="196" height="78" rx="10" fill="#f7d7e0"/><rect x="62" y="220" width="196" height="8" fill="#e89bb0"/>
      <path d="M62 198C62 190 68 186 76 186H244C252 186 258 190 258 198V206C250 206 250 218 242 218S234 204 226 204S218 220 210 220S202 204 194 204S186 216 178 216S170 204 162 204S154 220 146 220S138 204 130 204S122 216 114 216S106 204 98 204S90 218 82 218S64 212 62 206Z" fill="#fffaf2"/>
      <rect x="92" y="132" width="136" height="58" rx="8" fill="#f2c3cf"/><path d="M92 142C92 136 96 132 102 132H218C224 132 228 136 228 142V148C222 148 222 158 216 158S210 146 204 146S198 160 192 160S186 146 180 146S174 156 168 156S162 146 156 146S150 160 144 160S138 146 132 146S126 156 120 156S112 152 92 148Z" fill="#fffaf2"/>
      ${[120, 160, 200].map((x, i) => `<g class="bk-candle" data-i="${i}" tabindex="0" role="button" aria-label="Blow out candle ${i + 1}" onclick="bkBlow(${i})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bkBlow(${i})}">
        <rect x="${x - 5}" y="88" width="10" height="46" rx="2" fill="${['#8ec5e8', '#f4a3b4', '#b6dba3'][i]}"/><path d="M${x - 5} 96l10 -4M${x - 5} 108l10 -4M${x - 5} 120l10 -4" stroke="#fff" stroke-width="2" opacity=".7"/>
        <path d="M${x} 88V80" stroke="#3a2a1c" stroke-width="2"/>
        <g class="bk-flame"><circle cx="${x}" cy="64" r="22" fill="#ffcf7a" opacity=".35" class="halo"/><path d="M${x} 46C${x + 8} 56 ${x + 9} 68 ${x} 78C${x - 9} 68 ${x - 8} 56 ${x} 46Z" fill="#ffc35c"/><path d="M${x} 58C${x + 3.5} 63 ${x + 4} 70 ${x} 75C${x - 4} 70 ${x - 3.5} 63 ${x} 58Z" fill="#fff8e0"/></g>
        <g class="bk-smoke"><path d="M${x} 78C${x - 6} 66 ${x + 6} 56 ${x} 44C${x - 6} 34 ${x + 4} 26 ${x} 16" stroke="#e9e1d4" stroke-width="3" fill="none" stroke-linecap="round"/></g>
        <rect x="${x - 22}" y="36" width="44" height="100" fill="transparent"/></g>`).join('')}
    </svg>`;
  if (m === 'ribbon') return `<div class="bk-gift"><svg viewBox="0 0 320 300" aria-hidden="true">
      <ellipse cx="160" cy="276" rx="130" ry="14" fill="#000" opacity=".3"/>
      <rect x="40" y="96" width="240" height="172" rx="8" fill="#34503a"/><rect x="52" y="108" width="216" height="148" rx="4" fill="none" stroke="#d4a95a" stroke-width="1.3" opacity=".8"/>
      <text x="160" y="196" text-anchor="middle" font-family="'Pinyon Script',Georgia,serif" font-size="40" fill="#e8c57d">Letters</text>
      <rect x="40" y="264" width="240" height="10" rx="2" fill="#e9dbbd"/>
      <g class="bk-band v"><rect x="148" y="96" width="24" height="178" fill="#9b3445"/></g>
      <g class="bk-band h"><rect x="40" y="170" width="240" height="22" fill="#8e2f3c"/></g></svg>
      <button class="bk-bow" aria-label="Untie the ribbon"><svg viewBox="0 0 120 90" aria-hidden="true"><g class="loop l"><path d="M60 40C44 14 10 8 8 28C6 48 40 54 60 46Z" fill="#b2485a"/><path d="M58 40C46 24 24 20 18 28" fill="none" stroke="#7a2233" stroke-width="2.5"/></g><g class="loop r"><path d="M60 40C76 14 110 8 112 28C114 48 80 54 60 46Z" fill="#b2485a"/><path d="M62 40C74 24 96 20 102 28" fill="none" stroke="#7a2233" stroke-width="2.5"/></g><g class="tails"><path d="M56 48L44 86L54 80L58 88L60 50Z" fill="#9b3445"/><path d="M64 48L76 86L66 80L62 88L60 50Z" fill="#8e2f3c"/></g><rect x="50" y="34" width="20" height="18" rx="6" fill="#8e2f3c"/></svg></button></div>`;
  if (m === 'firework') return `<div class="bk-fw"><svg viewBox="0 0 320 300" aria-hidden="true">
      <ellipse cx="170" cy="282" rx="80" ry="10" fill="#000" opacity=".3"/>
      <path id="bk-fuse" class="bk-fuse" d="M168 262C150 272 120 274 104 262C88 250 96 232 112 236C128 240 124 262 100 268C78 274 58 262 52 246" fill="none" stroke="#8a6a3a" stroke-width="3.5" stroke-linecap="round"/>
      <path class="bk-fuse-burn" d="M52 246C58 262 78 274 100 268C124 262 128 240 112 236C96 232 88 250 104 262C120 274 150 272 168 262" fill="none" stroke="#2a1d14" stroke-width="4" stroke-linecap="round"/>
      <g class="bk-rocket"><rect x="163" y="150" width="4" height="120" fill="#c9a26a"/><rect x="152" y="120" width="26" height="80" rx="4" fill="#b2485a"/><path d="M152 136h26M152 160h26M152 184h26" stroke="#f2e6cd" stroke-width="4"/><path d="M152 122L165 92L178 122Z" fill="#d4a95a"/><path d="M152 196L140 214H152ZM178 196L190 214H178Z" fill="#8e2f3c"/></g>
      <circle class="bk-spark" r="5" cx="52" cy="246" fill="#ffd37a"/></svg>
      <button class="bk-fuse-btn" onclick="bkLight()" aria-label="Light the fuse"></button></div>`;
  return `<button class="bk-lantern" aria-label="Press and hold to light the lantern"><svg viewBox="0 0 200 260" aria-hidden="true">
      <circle class="glow" cx="100" cy="130" r="110" fill="url(#bkLg)"/>
      <defs><radialGradient id="bkLg"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>
      <path d="M62 70H138L150 196Q100 214 50 196Z" class="paper"/><path d="M74 78H126L134 190Q100 204 66 190Z" class="inner"/>
      <path d="M62 70H138M56 130H144M50 196Q100 214 150 196" stroke="#b45a22" stroke-width="2" fill="none" opacity=".5"/>
      <rect x="58" y="60" width="84" height="12" rx="3" fill="#7a3a14"/><path d="M100 196V230" stroke="#7a3a14" stroke-width="2"/><circle cx="100" cy="234" r="4" fill="#7a3a14"/></svg>
      <svg class="bk-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,220,160,.2)" stroke-width="4"/><circle class="fill" cx="50" cy="50" r="46" fill="none" stroke="#ffd37a" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 50 50)"/></svg></button>`;
}
function bkStartMusicOnce() { if (!BK.musicStarted) { BK.musicStarted = true; startMusic(); } }
function bkOpened(at) {
  if (BK.opened) return; BK.opened = true; BK.busy = true; bkStartMusicOnce(); bkTop();
  const fx = bkEffect(), r = at || {x: innerWidth / 2, y: innerHeight * .4};
  bkFxBurst(fx, {x: r.x, y: r.y, big: false});
  bkFxAmbient(fx, .35);
  bkLater(() => document.querySelector('.bk-arrive')?.classList.add('leaving'), 900);
  bkLater(() => { BK.busy = false; bkShow(-1, 1, true); }, 1700);
}
/* seal */
function bkSealBreak(btn) {
  if (BK.opened) return; bkStartMusicOnce();
  const r = btn.getBoundingClientRect(); btn.classList.add('broken'); btn.disabled = true;
  fxBurstAt(r.left + r.width / 2, r.top + r.height / 2, '#ffe3b0', 40, 4);
  const env = btn.closest('.bk-env'); bkLater(() => env.classList.add('open'), 350); bkLater(() => env.classList.add('rise'), 1000);
  bkLater(() => bkOpened({x: r.left + r.width / 2, y: r.top}), 1500);
}
/* candles */
function bkBlow(i) {
  const c = document.querySelector(`.bk-candle[data-i="${i}"]`); if (!c || c.classList.contains('out')) return;
  bkStartMusicOnce(); c.classList.add('out'); c.setAttribute('aria-label', `Candle ${i + 1} is out`);
  const left = document.querySelectorAll('.bk-candle:not(.out)').length;
  const h = document.querySelector('#bk-hint'); if (h) h.textContent = left ? `${left} more…` : 'Happy birthday!';
  if (!left) { bkMicStop(); const cake = document.querySelector('.bk-cake').getBoundingClientRect(); bkLater(() => bkOpened({x: cake.left + cake.width / 2, y: cake.top + cake.height * .2}), 700); }
}
const MIC = {stream: null, ctx: null, raf: 0};
/* Blow detection. The browser's noise suppression treats blowing as noise and removes it, so it is switched off.
   The trigger level adapts to the room (and the microphone) from the first half-second of listening. */
async function bkMic() {
  bkStartMusicOnce();
  const b = document.querySelector('.bk-mic'), hint = document.querySelector('#bk-hint');
  const fail = msg => { if (b) b.remove(); if (hint) hint.textContent = msg; };
  if (MIC.ctx) return;
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return fail('The microphone only works on a secure (https) link. Tap the flames instead.');
  const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return fail('This browser can’t listen. Tap the flames instead.');
  const ctx = new Ctx(); MIC.ctx = ctx; ctx.resume?.();
  if (b) { b.textContent = 'Allow the microphone…'; b.disabled = true; }
  try {
    MIC.stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
  } catch (e) { MIC.ctx = null; ctx.close?.(); return fail(e && e.name === 'NotAllowedError' ? 'Microphone not allowed. Tap the flames instead.' : 'No microphone found. Tap the flames instead.'); }
  if (MIC.ctx !== ctx) { MIC.stream?.getTracks().forEach(t => t.stop()); MIC.stream = null; return; }
  try { await ctx.resume?.(); } catch (e) {}
  const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .2;
  ctx.createMediaStreamSource(MIC.stream).connect(an);
  const buf = new Float32Array(an.fftSize), cake = document.querySelector('.bk-cake');
  let frames = 0, base = 0, thr = .06, hot = 0, cool = 0;
  if (b) b.textContent = 'Listening… now blow!';
  if (hint) hint.textContent = 'Blow towards your microphone';
  const loop = () => {
    if (MIC.ctx !== ctx) return;
    an.getFloatTimeDomainData(buf); let s = 0; for (let k = 0; k < buf.length; k++) s += buf[k] * buf[k]; const rms = Math.sqrt(s / buf.length);
    frames++;
    if (frames <= 24) { base += rms / 24; if (frames === 24) { base = Math.min(base, .05); thr = Math.max(.035, base * 3.5); } }
    else {
      const level = Math.max(0, Math.min(1, (rms - base) / Math.max(.001, thr - base)));
      cake?.style.setProperty('--blow', level.toFixed(2));
      if (rms > thr) hot++; else hot = Math.max(0, hot - 1);
      if (cool > 0) cool--;
      if (hot >= 4 && !cool) { const next = document.querySelector('.bk-candle:not(.out)'); if (next) bkBlow(+next.dataset.i); cool = 20; hot = 2; }
    }
    MIC.raf = requestAnimationFrame(loop);
  };
  loop();
}
function bkMicStop() { cancelAnimationFrame(MIC.raf); MIC.stream?.getTracks().forEach(t => t.stop()); MIC.ctx?.close?.(); MIC.stream = null; MIC.ctx = null; document.querySelector('.bk-cake')?.style.setProperty('--blow', 0); }
/* ribbon */
function bkRibbonBind() {
  const bow = document.querySelector('.bk-bow'), gift = document.querySelector('.bk-gift'); if (!bow) return;
  let sx = 0, sy = 0, moved = 0, down = false;
  const set = p => gift.style.setProperty('--pull', p);
  bow.addEventListener('pointerdown', e => { down = true; moved = 0; sx = e.clientX; sy = e.clientY; bow.setPointerCapture(e.pointerId); bkStartMusicOnce(); });
  bow.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; moved = Math.hypot(dx, dy); bow.style.translate = `${dx * .5}px ${dy * .5}px`; set(Math.min(1, moved / 150)); });
  const end = () => { if (!down) return; down = false; if (moved < 8 || moved > 90) bkUntie(); else { bow.style.translate = ''; set(0); } };
  bow.addEventListener('pointerup', end); bow.addEventListener('pointercancel', end);
  bow.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bkUntie(); } });
}
function bkUntie() {
  const gift = document.querySelector('.bk-gift'); if (!gift || gift.classList.contains('untied')) return;
  bkStartMusicOnce(); gift.classList.add('untied'); const r = gift.getBoundingClientRect();
  bkLater(() => bkOpened({x: r.left + r.width / 2, y: r.top + r.height * .3}), 1100);
}
/* firework */
function bkFuseBind() { const s = document.querySelector('.bk-fw svg'); s?.addEventListener('click', bkLight); }
function bkLight() {
  const fw = document.querySelector('.bk-fw'); if (!fw || fw.classList.contains('lit')) return;
  bkStartMusicOnce(); fw.classList.add('lit');
  const path = fw.querySelector('#bk-fuse'), spark = fw.querySelector('.bk-spark'), burn = fw.querySelector('.bk-fuse-burn'), L = path.getTotalLength(), t0 = performance.now(), dur = bkReduced() ? 1 : 1500;
  burn.style.strokeDasharray = L; burn.style.strokeDashoffset = L;
  const step = now => { const k = Math.min(1, (now - t0) / dur), pt = path.getPointAtLength(L * (1 - k)); spark.setAttribute('cx', pt.x); spark.setAttribute('cy', pt.y); burn.style.strokeDashoffset = L * (1 - k);
    const r = spark.getBoundingClientRect(); if (Math.random() < .7) FX.parts.push(fxSpawn('spark', {x: r.left + r.width / 2, y: r.top + r.height / 2, vx: R(-1.5, 1.5), vy: R(-2, .5), c: '#ffd37a', life: 22, s: 1.3}));
    if (k < 1) requestAnimationFrame(step); else { spark.style.opacity = 0; fw.classList.add('launch'); const rr = fw.querySelector('.bk-rocket').getBoundingClientRect(); for (let i = 0; i < 30; i++) bkLater(() => FX.parts.push(fxSpawn('spark', {x: rr.left + rr.width / 2, y: rr.bottom - (i / 30) * innerHeight * .6, vx: R(-.6, .6), vy: R(.5, 2), c: '#ffcf7a', life: 30})), i * 25);
      bkLater(() => { fxBurstAt(innerWidth / 2, innerHeight * .26, '#f7d77e', 110, 8); bkFxBurst('fireworks', {big: true}); bkOpened({x: innerWidth / 2, y: innerHeight * .26}); }, 850); } };
  requestAnimationFrame(step);
}
/* lantern */
function bkLanternBind() {
  const b = document.querySelector('.bk-lantern'); if (!b) return;
  let v = 0, holding = false, raf = 0, last = performance.now();
  const ring = b.querySelector('.bk-ring .fill');
  const tick = now => { const dt = (now - last) / 1000; last = now; v = Math.max(0, Math.min(1, v + (holding ? dt / 1.4 : -dt / .8))); b.style.setProperty('--lit', v); ring.style.strokeDashoffset = 100 - v * 100;
    if (v >= 1) { b.classList.add('lit', 'rise'); holding = false; const r = b.getBoundingClientRect(); bkFxBurst('lanterns', {big: false}); bkLater(() => bkOpened({x: r.left + r.width / 2, y: r.top}), 1400); return; }
    if (holding || v > 0) raf = requestAnimationFrame(tick); };
  const on = e => { e.preventDefault(); if (b.classList.contains('lit')) return; bkStartMusicOnce(); holding = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
  const off = () => { holding = false; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) on(e); }); b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') off(); });
  b.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- Pages ---------- */
function bkInner(pos, c) {
  const d = viewData, N = bkN(), p = jrPageOf(pos), s = pos >= 0 && pos < N ? d.scenes[pos] : null;
  if (p && Array.isArray(p.items)) return {html: jrCanvas(p, c), paper: safeColor(p.paper || '#fffaf0'), canvas: true};
  let h;
  if (pos === -1) h = `<p class="jr-kicker rv" style="--i:0">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h1 class="jr-title">${jrInk(d.title || 'A letter for you', c)}</h1>${jrFlourish(c)}<div class="jr-body">${rtOr(d.introHtml, d.intro, c)}</div>`;
  else if (pos >= N) h = `<p class="jr-kicker rv" style="--i:0">The final letter</p><h1 class="jr-title">${jrInk('One last thing…', c)}</h1><div class="jr-body">${rtOr(d.endingHtml, d.ending, c)}</div>${lkEndingMore(d, c)}${sigBlock(d, c, 'bk')}${jrFlourish(c)}`;
  else {
    const L = s.layout || 'text', kick = `<p class="jr-kicker rv" style="--i:0">Chapter ${ROMAN[pos] || pos + 1}</p>`;
    if (L === 'quote') h = `${kick}${s.title ? `<p class="jr-quote-title rv" style="--i:1">${esc(s.title)}</p>` : ''}<blockquote class="jr-quote">${rtOr(s.bodyHtml, s.body, c)}</blockquote>`;
    else if (L === 'collage') { const ph = [s.kind === 'image' ? s.media : '', ...(s.photos || [])].filter(x => /^data:image\//.test(x || '')).slice(0, 4); h = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${ph.length ? `<div class="jr-collage n${ph.length}">${ph.map(x => `<figure class="jr-polaroid rv" style="--i:${c.i += 3}"><img src="${esc(x)}" alt="A memory"></figure>`).join('')}</div>` : ''}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`; }
    else h = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${jrMedia(s, c).replace('jr-polaroid', L === 'photo' ? 'jr-polaroid big' : 'jr-polaroid')}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`;
  }
  if (typeof stkDecor === 'function') h += stkDecor(d, pos).map(x => `<div class="jr-decor rv jr-stamp" style="left:${x.x}%;${x.top != null ? 'top:' + x.top + '%' : 'bottom:' + x.bottom + '%'};width:${x.w}%;aspect-ratio:${STK[x.art].ratio};rotate:${x.rot}deg;--i:${c.i += 3}">${stkSVG(x.art)}</div>`).join('');
  return {html: h, paper: '#fbf3e2', canvas: false};
}
function bkShow(pos, dir, first) {
  bkClear();
  const d = viewData, N = bkN(); pos = Math.max(-1, Math.min(pos, N));
  BK.pos = pos; viewIndex = pos < 0 ? -1 : pos; BK.seen.add(pos); BK.revealDone = false; bkTop();
  const stage = document.querySelector('#bk-stage');
  const c = {i: 1}, inner = bkInner(pos, c), ink = /^#[0-9a-f]{6}$/i.test(d.ink || '') ? d.ink : '#2e231b', font = jrFont(d.font);
  const step = Math.round(Math.min(55, Math.max(14, 2600 / Math.max(1, c.i))));
  const folio = pos === -1 ? '' : pos >= N ? '♥' : (ROMAN[pos] || pos + 1);
  const page = `<article class="bk-page jr-sheet in" style="--ink:${ink};--font:${font};--step:${step}ms;--paper:${inner.paper}"><div class="bk-paper ${inner.canvas ? 'is-canvas' : ''} ${d.font === 'cursive' ? 'is-hand' : ''}">${inner.html}${folio ? `<footer class="bk-folio">— ${folio} —</footer>` : ''}</div></article>`;
  let book = stage.querySelector('.bk-book');
  if (!book) { stage.innerHTML = `<div class="bk-scene"><div class="bk-book"><span class="bk-ribbon" aria-hidden="true"></span></div><div class="bk-extras"></div></div>`; book = stage.querySelector('.bk-book'); }
  stage.querySelector('.bk-scene').classList.remove('ready');
  const old = book.querySelector('.bk-page:not(.gone)'), tmp = document.createElement('div'); tmp.innerHTML = page; const neu = tmp.firstElementChild;
  const t = bkReduced() || first || !old ? 'none' : BK.trans, back = dir < 0;
  stage.scrollTo({top: 0, behavior: 'smooth'}); bkLater(() => { if (BK.pos !== bkN()) document.querySelector('#bk')?.classList.remove('fx-front'); }, first ? 1600 : 0);
  if (old) { old.classList.add('gone'); old.style.position = 'absolute'; old.style.top = '0'; old.style.left = '0'; old.style.width = '100%'; }
  book.appendChild(neu);
  if (t !== 'none') {
    const onTop = t === 'turn' && back ? neu : old;
    onTop.style.zIndex = 3; (onTop === neu ? old : neu).style.zIndex = 1;
    old.classList.add(`out-${t}${back ? '-back' : ''}`); neu.classList.add(`in-${t}${back ? '-back' : ''}`);
    bkLater(() => old.remove(), 950);
  } else if (old) old.remove();
  if (first && !old) neu.classList.add('in-first');
  bkExtras(pos);
  bkNav(pos);
  neu.addEventListener('click', e => { if (!BK.revealDone && !e.target.closest('button,a,audio,video,textarea')) bkFinish(); });
  if (bkReduced()) return bkFinish();
  bkLater(() => neu.classList.add('reveal'), t === 'none' ? 450 : 750);
  bkLater(bkFinish, (t === 'none' ? 450 : 750) + c.i * step + 900);
}
function bkFinish() {
  if (BK.revealDone) return; BK.revealDone = true;
  const pg = document.querySelector('.bk-page:not(.gone)'); pg?.classList.add('reveal', 'done');
  document.querySelector('.bk-scene')?.classList.add('ready');
  if (BK.pos === bkN()) {
    document.querySelector('.bk-nav')?.classList.add('away'); const root = document.querySelector('#bk'); root?.classList.add('fx-front'); bkLater(() => root?.classList.remove('fx-front'), 5000);
    const fx = bkEffect(); if (!bkReduced()) { bkFxBurst(fx, {big: true}); bkLater(() => bkFxBurst(fx, {big: true}), 1400); if (fx !== 'sparkles') bkLater(() => bkFxBurst('sparkles', {big: true}), 700); bkFxAmbient(fx, .7); }
  }
}
function bkExtras(pos) {
  const d = viewData, N = bkN(), s = pos >= 0 && pos < N ? d.scenes[pos] : null, ex = document.querySelector('.bk-extras'); if (!ex) return;
  let h = '';
  if (s?.secret) h += `<div class="jr-secret bk-secret"><button class="jr-note" aria-expanded="false" onclick="const o=this.parentElement.classList.toggle('open');this.setAttribute('aria-expanded',o)"><span class="jr-hand">a little secret</span> ✉</button><div class="jr-note-open"><p class="jr-hand">${esc(s.secret)}</p></div></div>`;
  const ch = String(s?.choices || '').split(',').map(Number).filter(n => n >= 1 && n <= N && n !== pos + 1);
  if (ch.length) h += `<div class="bk-paths">${ch.map(n => `<button class="bk-btn" onclick="bkGo(${n - 1})">${esc(d.scenes[n - 1].title || 'Chapter ' + n)} ↗</button>`).join('')}</div>`;
  if (pos === -1) h += `<button class="bk-btn primary big" onclick="bkNext()">Turn the page <span aria-hidden="true">→</span></button>`;
  if (pos >= N) h += `<div class="bk-end"><button class="bk-btn" onclick="bkGo(N_PREV())">← Previous page</button><button class="bk-btn" onclick="jrReplay()">↻ Read it again</button><button class="bk-btn" onclick="safeKeep()">⤓ Keep this letter</button>${!readerRoute ? '<button class="bk-btn" onclick="leaveReader()">Back to editing</button>' : ''}</div>`;
  ex.innerHTML = h;
}
const N_PREV = () => bkN() - 1;
function bkNav(pos) {
  const nav = document.querySelector('.bk-nav'), N = bkN(); if (!nav) return;
  nav.classList.remove('away');
  if (pos < 0) { nav.hidden = true; return; }
  nav.hidden = false;
  const dots = Array.from({length: N + 1}, (_, k) => `<button class="bk-knot ${k === pos ? 'here' : ''} ${BK.seen.has(k) ? 'seen' : ''} ${k === N ? 'end' : ''}" ${k !== pos && (BK.seen.has(k) || k === pos + 1) ? `onclick="bkGo(${k})"` : 'disabled'} aria-label="${k === N ? 'The final letter' : 'Chapter ' + (k + 1)}"${k === pos ? ' aria-current="page"' : ''}>${k === N ? '♥' : ''}</button>`).join('<i></i>');
  nav.innerHTML = `<button class="bk-btn ghost round" onclick="bkBack()" aria-label="Previous page">←</button><div class="bk-thread">${dots}</div>${pos < N ? `<button class="bk-btn primary" onclick="bkNext()">${pos === N - 1 ? 'The final letter' : 'Turn the page'} <span aria-hidden="true">→</span></button>` : ''}`;
}
function bkGo(n, push = true) { if (BK.busy || BK.pos === -2 || n === BK.pos || n < -1 || n > bkN()) return; if (push) BK.history.push(BK.pos); const dir = n > BK.pos ? 1 : -1; BK.busy = true; bkShow(n, dir); bkLater(() => { BK.busy = false; }, 700); }
function bkNext() { if (BK.busy) return; if (BK.pos === -2) return; if (!BK.revealDone) return bkFinish(); if (BK.pos < bkN()) bkGo(BK.pos + 1); }
function bkBack() { if (BK.busy || BK.pos <= -1) return; let n = BK.history.pop(); if (n === undefined || n >= BK.pos) n = BK.pos - 1; bkGo(Math.max(-1, n), false); }
goReader = n => BK.active ? bkGo(n) : jrGo(n);
backReader = () => BK.active ? bkBack() : jrBack();

/* ---------- Keys and swipes ---------- */
addEventListener('keydown', e => {
  if (!BK.active || !document.querySelector('#bk') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); bkNext(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); bkBack(); }
});
let bkTouch = null;
addEventListener('touchstart', e => { if (BK.active) bkTouch = [e.touches[0].clientX, e.touches[0].clientY]; }, {passive: true});
addEventListener('touchend', e => {
  if (!bkTouch || !BK.active || BK.pos < -1 || e.target.closest?.('textarea,input,.bk-moment')) return;
  const dx = e.changedTouches[0].clientX - bkTouch[0], dy = e.changedTouches[0].clientY - bkTouch[1]; bkTouch = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? bkNext() : bkBack();
}, {passive: true});

;
/* ################################################################
   safe.js
   ################################################################ */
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

;
/* ################################################################
   theme.js
   ################################################################ */
/* ==================================================================
   Dearloom (v12) · Theme switch and the new home page
   ================================================================== */

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('unfoldTheme', t); } catch (e) {}
  const b = document.querySelector('.theme-toggle');
  if (b) { b.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode'); b.setAttribute('aria-pressed', t === 'light'); }
}
function toggleTheme() { setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'); }
setTheme(document.documentElement.dataset.theme || 'dark');

/* The still life: a leather book tied with a wax-sealed ribbon, a letter
   tucked inside, a pressed sprig of lavender and a candle. */
function libArt() {
  const seal = typeof stkWave === 'function' ? stkWave(0, 0, 25, 2.2, 11) : 'M-25 0a25 25 0 1 0 50 0a25 25 0 1 0 -50 0';
  const lav = Array.from({length: 9}, (_, i) => { const y = -i * 9, s = i % 2 ? 1 : -1; return `<ellipse cx="${s * 4}" cy="${y - 4}" rx="3.4" ry="5.6" transform="rotate(${s * 28} ${s * 4} ${y - 4})"/>`; }).join('');
  return `<svg viewBox="10 100 540 370" role="img" aria-label="A leather-bound letter tied with a ribbon and wax seal, beside a lit candle">
  <defs>
    <radialGradient id="lgHalo"><stop offset="0" stop-color="rgb(255,214,150)" stop-opacity=".55"/><stop offset=".35" stop-color="rgb(255,180,100)" stop-opacity=".16"/><stop offset="1" stop-color="rgb(255,170,90)" stop-opacity="0"/></radialGradient>
    <linearGradient id="lgCover" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#46644b"/><stop offset=".55" stop-color="#34503a"/><stop offset="1" stop-color="#223727"/></linearGradient>
    <linearGradient id="lgCandle" x1="0" x2="1"><stop offset="0" stop-color="#f6ead2"/><stop offset=".6" stop-color="#e9d6b3"/><stop offset="1" stop-color="#c9b089"/></linearGradient>
    <linearGradient id="lgBrass" x1="0" x2="1"><stop offset="0" stop-color="#8a6526"/><stop offset=".45" stop-color="#e3be6e"/><stop offset="1" stop-color="#7a581f"/></linearGradient>
    <linearGradient id="lgFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a3c"/><stop offset=".5" stop-color="#ffd37a"/><stop offset="1" stop-color="#fff6d8"/></linearGradient>
    <radialGradient id="lgSeal" cx=".35" cy=".3"><stop offset="0" stop-color="#c0566a"/><stop offset=".55" stop-color="#8c2d3e"/><stop offset="1" stop-color="#5e1a26"/></radialGradient>
    <linearGradient id="lgRibbon" x1="0" x2="1"><stop offset="0" stop-color="#6e1f2d"/><stop offset=".5" stop-color="#9b3445"/><stop offset="1" stop-color="#6e1f2d"/></linearGradient>
  </defs>
  <circle class="halo" cx="92" cy="128" r="230" fill="url(#lgHalo)"/>
  <ellipse class="lib-shadow" cx="300" cy="418" rx="230" ry="26"/>
  <g class="book" transform="rotate(-7 310 300)">
    <rect x="150" y="372" width="318" height="20" rx="3" fill="#e9dbbd"/>
    <path d="M152 378H466M152 384H466" stroke="#c9b48e" stroke-width="1"/>
    <rect x="356" y="150" width="128" height="74" rx="3" fill="#f4e9d2" transform="rotate(9 420 187)"/>
    <path d="M358 152L420 196L482 152" fill="none" stroke="#d8c3a0" stroke-width="2" transform="rotate(9 420 187)"/>
    <rect x="140" y="186" width="330" height="192" rx="9" fill="url(#lgCover)"/>
    <rect x="140" y="186" width="26" height="192" rx="6" fill="#1d3023" opacity=".75"/>
    <rect x="178" y="202" width="276" height="160" rx="4" fill="none" stroke="#d4a95a" stroke-width="1.4" opacity=".9"/>
    <rect x="186" y="210" width="260" height="144" rx="3" fill="none" stroke="#d4a95a" stroke-width=".7" opacity=".55"/>
    ${[[178, 202, 1, 1], [454, 202, -1, 1], [178, 362, 1, -1], [454, 362, -1, -1]].map(([x, y, a, b]) => `<path d="M${x} ${y + b * 22}Q${x} ${y} ${x + a * 22} ${y}" fill="none" stroke="#d4a95a" stroke-width="1.4"/><circle cx="${x + a * 9}" cy="${y + b * 9}" r="2.4" fill="#d4a95a"/>`).join('')}
    <text x="268" y="292" text-anchor="middle" font-family="'Pinyon Script',Georgia,serif" font-size="50" fill="#e8c57d">Letters</text>
    <text x="268" y="322" text-anchor="middle" font-family="'EB Garamond',Georgia,serif" font-size="13" letter-spacing="5" fill="#d4a95a" opacity=".85">FOR YOU</text>
    <rect x="352" y="182" width="24" height="200" fill="url(#lgRibbon)"/>
    <path d="M352 382L340 446L356 436L364 452L370 382Z" fill="#7f2534"/>
    <path d="M376 382L392 440L377 434L372 450L366 382Z" fill="#932f40"/>
    <g transform="translate(364 270)"><path d="${seal}" fill="url(#lgSeal)"/><circle r="17" fill="none" stroke="#6b1d2a" stroke-width="2"/><text y="8" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#f1cdb2">✳</text><ellipse cx="-9" cy="-10" rx="7" ry="4" fill="#fff" opacity=".18" transform="rotate(-30 -9 -10)"/></g>
    <g transform="translate(212 360) rotate(-24)">
      <path d="M0 0C2 -30 4 -60 6 -96" stroke="#8b9a6b" stroke-width="2" fill="none"/>
      <path d="M2 -20C-12 -26 -20 -38 -20 -48C-8 -42 0 -32 2 -20Z" fill="#7f9370"/>
      <g fill="#9d86b5" transform="translate(5 -46)">${lav}</g>
    </g>
  </g>
  <g class="candle">
    <ellipse cx="92" cy="404" rx="62" ry="15" fill="url(#lgBrass)"/>
    <ellipse cx="92" cy="400" rx="50" ry="10" fill="#5e451a" opacity=".55"/>
    <rect x="80" y="380" width="24" height="18" fill="url(#lgBrass)"/>
    <rect x="66" y="198" width="52" height="188" rx="5" fill="url(#lgCandle)"/>
    <path d="M66 206C66 198 72 194 80 196C84 214 88 222 92 196C100 194 112 194 118 204V214C114 222 112 236 108 230C104 222 104 206 98 204C94 212 90 210 86 206C80 220 76 240 72 232C69 224 68 214 66 214Z" fill="#fbf2df"/>
    <path d="M92 198V182" stroke="#3a2a1c" stroke-width="2.4" stroke-linecap="round"/>
    <path class="flame" d="M92 128C102 146 110 160 104 174C100 184 84 184 80 174C74 160 82 146 92 128Z" fill="url(#lgFlame)"/>
    <path class="flame-core" d="M92 152C97 162 99 170 96 176C94 180 90 180 88 176C85 170 87 162 92 152Z" fill="#fffdf2"/>
  </g>
</svg>`;
}

home = function () {
  jrExit();
  const has = draft && (draft.scenes?.some(s => s.body) || draft.title !== blank().title);
  const motes = Array.from({length: 14}, (_, i) => `<i style="left:${4 + (i * 53) % 44}%;animation-duration:${7 + (i * 37) % 7}s;animation-delay:${-(i * 1.7)}s"></i>`).join('');
  app.innerHTML = `<div class="lib-home">
  <section class="lib-hero">
    <div class="lib-copy">
      <p class="lib-kicker">A keepsake letter, bound by hand</p>
      <h1 class="lib-title">Some words deserve <em>to be kept.</em></h1>
      <p class="lib-sub">Answer a few gentle questions and Dearloom binds your memories into a letter they open by candlelight, page by page, with your song playing softly in the background.</p>
      <div class="lib-cta"><button class="primary" onclick="askStart()">Begin a letter</button><button class="ghost" onclick="jrPreviewFrom(demo,home)">Open an example</button></div>
      ${has ? `<p class="lib-note">You have a letter in progress. <button onclick="studio()">Continue “${esc(draft.title)}”</button></p>` : '<p class="lib-note">Free to write. No account needed until you send.</p>'}
    </div>
    <div class="lib-art"><div class="lib-light"></div><div class="lib-motes" aria-hidden="true">${motes}</div>${libArt()}</div>
  </section>
  <section class="lib-section lib-reveal">
    <p class="lib-kicker">How it’s made</p>
    <h2 class="lib-h2">Three quiet steps, <em>no blank page.</em></h2>
    <p class="lib-lead">You don’t need to be a writer. Dearloom asks the right questions, then shapes your answers into something that feels like it took weeks.</p>
    <div class="lib-steps">
      ${[['I', 'Answer a few questions', 'Who it’s for, how it began, the small things only you two know. Skip anything you like.'], ['II', 'Make it yours', 'Add photos, pressed-flower stickers and your own song, starting at exactly the right moment.'], ['III', 'Seal it and send it', 'It arrives in their inbox like real post, today or on the date you choose.']].map(([n, t, p]) => `<article class="lib-card"><span class="pin" aria-hidden="true"></span><b>${n}</b><h3>${t}</h3><p>${p}</p></article>`).join('')}
    </div>
  </section>
  <section class="lib-section lib-gift lib-reveal">
    <div>
      <p class="lib-kicker">What they receive</p>
      <h2 class="lib-h2">An heirloom, <em>not a link.</em></h2>
      <ul class="lib-list">
        <li>A wax-sealed opening that’s a little different every time</li>
        <li>A letter that unfolds and writes itself, chapter by chapter</li>
        <li>Your song, starting exactly where you choose</li>
        <li>A hidden note they can choose to unfold</li>
      </ul>
    </div>
    <div class="lib-mail" aria-label="Example of the email they receive"><small>Special delivery · from you</small><h4>For someone special</h4><div class="seal" aria-hidden="true">✳</div><p>Someone has sealed a little journey for you. Find a quiet moment and break the seal.</p><span class="btn">Break the seal →</span></div>
  </section>
  <section class="lib-quote lib-reveal">
    <p>Some things are too important for a text message.</p>
    <div class="lib-cta"><button class="primary" onclick="askStart()">Begin a letter</button></div>
  </section></div>`;
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), {threshold: .15}) : null;
  document.querySelectorAll('.lib-reveal').forEach(el => io ? io.observe(el) : el.classList.add('seen'));
  scrollTo(0, 0);
};

/* Start-up moved to start.js, which loads last. */

;
/* ################################################################
   sign.js
   ################################################################ */
/* ==================================================================
   Dearloom (v13) · A proper signature
   Draw it however it comes out: Dearloom straightens the baseline,
   smooths the shake out of every stroke, and gives it the thick-and-
   thin of a real nib (fast strokes thin out, slow ones swell, ends
   taper). In the reader it writes itself in gold.
   Stored as {vw, vh, s: [{o: outline path, c: centre line, w: width}]}.
   ================================================================== */

const SIG = {n: 0, strokes: [], target: 'draft', tidy: true, live: null};
const SIG_PATH = /^[MLAZ0-9.,\s-]*$/;
function sigOk(sig) { return !!(sig && Array.isArray(sig.s) && sig.s.length && Number(sig.vw) > 0 && Number(sig.vh) > 0 && sig.s.every(x => SIG_PATH.test(x.o || '') && SIG_PATH.test(x.c || ''))); }

/* ---------- Rendering ---------- */
function sigSVG(sig, color = '#2e231b', o = {}) {
  if (!sigOk(sig)) return '';
  const id = 'sg' + (++SIG.n) + Math.random().toString(36).slice(2, 6);
  let defs = '', fill = safeColor(color), mask = '';
  if (o.gold) { defs += `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2=".35"><stop offset="0" stop-color="#6e4510"/><stop offset=".33" stop-color="#b8862f"/><stop offset=".5" stop-color="#ecc56e"/><stop offset=".68" stop-color="#a87624"/><stop offset="1" stop-color="#6e4510"/></linearGradient>`; fill = `url(#${id}g)`; }
  if (o.animate) {
    const total = sig.s.reduce((t, x) => t + (x.n || 20), 0); let at = n0(o.delay, .6);
    defs += `<mask id="${id}m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${+sig.vw + 40}" height="${+sig.vh + 40}">${sig.s.map(x => { const dur = Math.max(.12, 2.4 * (x.n || 20) / total); const m = `<path class="sig-m" d="${x.c}" pathLength="1" fill="none" stroke="#fff" stroke-width="${(n0(x.w, 4) * 2.6).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" style="--d:${dur.toFixed(2)}s;--dl:${at.toFixed(2)}s"/>`; at += dur * .92; return m; }).join('')}</mask>`;
    mask = ` mask="url(#${id}m)"`;
  }
  return `<svg class="sig-svg" viewBox="0 0 ${+sig.vw} ${+sig.vh}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Signature">${defs ? `<defs>${defs}</defs>` : ''}<g fill="${fill}"${mask}>${sig.s.map(x => `<path d="${x.o}"/>`).join('')}</g></svg>`;
}
/* The finale block both readers use. */
function sigBlock(d, c, kind) {
  const name = d.from ? `<span class="sig-name">${esc(d.from)}</span>` : '';
  if (!sigOk(d.signature)) return d.from ? (kind === 'bk' ? `<p class="bk-sign rv" style="--i:${c.i += 3}"><span>— ${esc(d.from)}</span></p>` : `<p class="jr-sign jr-hand rv" style="--i:${c.i += 3}">— ${esc(d.from)}</p>`) : '';
  const delay = .5 + (c.i + 3) * .09;
  return `<div class="sig-final sig-${kind} rv" style="--i:${c.i += 3}"><div class="sig-ink">${sigSVG(d.signature, d.ink || '#2e231b', {gold: kind === 'bk', animate: true, delay})}</div>${name}</div>`;
}

/* ---------- Making it beautiful ---------- */
function sigBuild(strokes, tidy, H, box) {
  let S = strokes.filter(s => s.length).map(s => s.map(p => ({...p})));
  if (!S.length) return null;
  const all = S.flat();
  /* 1 · Straighten a sloping baseline (only small slopes, and not all the way). */
  if (tidy && all.length > 8) {
    const mx = all.reduce((t, p) => t + p.x, 0) / all.length, my = all.reduce((t, p) => t + p.y, 0) / all.length;
    const sxx = all.reduce((t, p) => t + (p.x - mx) ** 2, 0), sxy = all.reduce((t, p) => t + (p.x - mx) * (p.y - my), 0);
    const ang = sxx ? Math.atan(sxy / sxx) : 0;
    if (Math.abs(ang) < .38 && Math.abs(ang) > .015) { const a = -ang * .85, ca = Math.cos(a), sa = Math.sin(a); S = S.map(s => s.map(p => ({...p, x: mx + (p.x - mx) * ca - (p.y - my) * sa, y: my + (p.x - mx) * sa + (p.y - my) * ca}))); }
  }
  const base = H * (tidy ? .024 : .02), step = Math.max(1.2, H * .011), vref = H / 110;
  const out = [];
  for (let raw of S) {
    /* A tap is a dot (the dot on an i). */
    const len = raw.slice(1).reduce((t, p, i) => t + Math.hypot(p.x - raw[i].x, p.y - raw[i].y), 0);
    if (raw.length < 3 || len < H * .02) { const p = raw[0], r = base * .62; out.push({pts: [p], w: [r * 2], dot: true}); continue; }
    /* 2 · Even spacing, so speed is measurable and curves are even. */
    let pts = [raw[0]], carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1], b = raw[i], dd = Math.hypot(b.x - a.x, b.y - a.y); if (!dd) continue;
      let t = (step - carry) / dd;
      while (t <= 1) { pts.push({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t: a.t + (b.t - a.t) * t, p: a.p + (b.p - a.p) * t}); t += step / dd; }
      carry = (carry + dd) % step;
    }
    pts.push(raw[raw.length - 1]);
    /* 3 · Take the shake out. */
    const passes = tidy ? 7 : 1;
    for (let k = 0; k < passes; k++) pts = pts.map((p, i) => i === 0 || i === pts.length - 1 ? p : {...p, x: (pts[i - 1].x + 2 * p.x + pts[i + 1].x) / 4, y: (pts[i - 1].y + 2 * p.y + pts[i + 1].y) / 4});
    /* 4 · Thick and thin: slow is heavy, fast is light; a pen's pressure counts too. */
    let w = [], prev = base;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], dt = Math.max(1, (b.t - a.t)), v = Math.hypot(b.x - a.x, b.y - a.y) / dt;
      let k = tidy ? Math.min(1.2, Math.max(.32, 1.22 - v / vref * .55)) : 1;
      if (pts[i].pen) k *= .45 + pts[i].p * .9;
      const target = base * k; prev = prev + (target - prev) * (tidy ? .22 : 1); w.push(prev);
    }
    /* 5 · Taper the ends like a lifted nib. */
    if (tidy) { const n = pts.length, a = Math.min(7, n / 4), b = Math.min(12, n / 3); w = w.map((x, i) => x * Math.min(1, .25 + .75 * Math.min(1, i / a), .12 + .88 * Math.min(1, (n - 1 - i) / b))); }
    out.push({pts, w});
  }
  /* 6 · Trim to the ink and centre it. */
  const pad = base * 1.6, xs = out.flatMap(s => s.pts.map(p => p.x)), ys = out.flatMap(s => s.pts.map(p => p.y));
  const x0 = box ? 0 : Math.min(...xs) - pad, y0 = box ? 0 : Math.min(...ys) - pad, vw = box ? box.w : Math.max(...xs) - x0 + pad, vh = box ? box.h : Math.max(...ys) - y0 + pad;
  const f = v => (Math.round(v * 10) / 10).toString();
  const s = out.map(st => {
    const P = st.pts.map(p => ({x: p.x - x0, y: p.y - y0}));
    if (st.dot) { const r = st.w[0] / 2, p = P[0]; return {o: `M${f(p.x - r)} ${f(p.y)}A${f(r)} ${f(r)} 0 1 0 ${f(p.x + r)} ${f(p.y)}A${f(r)} ${f(r)} 0 1 0 ${f(p.x - r)} ${f(p.y)}Z`, c: `M${f(p.x)} ${f(p.y)}L${f(p.x + .1)} ${f(p.y)}`, w: f(r * 2), n: 2}; }
    const L = [], R = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let nx = -(b.y - a.y), ny = b.x - a.x; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m;
      const h = st.w[i] / 2; L.push([P[i].x + nx * h, P[i].y + ny * h]); R.push([P[i].x - nx * h, P[i].y - ny * h]);
    }
    const rEnd = Math.max(.3, st.w[st.w.length - 1] / 2), rStart = Math.max(.3, st.w[0] / 2);
    const o = `M${L.map(p => f(p[0]) + ' ' + f(p[1])).join('L')}A${f(rEnd)} ${f(rEnd)} 0 0 1 ${f(R[R.length - 1][0])} ${f(R[R.length - 1][1])}L${R.reverse().map(p => f(p[0]) + ' ' + f(p[1])).join('L')}A${f(rStart)} ${f(rStart)} 0 0 1 ${f(L[0][0])} ${f(L[0][1])}Z`;
    return {o, c: 'M' + P.map(p => f(p.x) + ' ' + f(p.y)).join('L'), w: f(Math.max(...st.w)), n: P.length};
  });
  return {vw: +f(vw), vh: +f(vh), s};
}

/* ---------- The pad ---------- */
function sigCurrent() { return SIG.target === 'ask' ? AS.a.signature : draft.signature; }
function sigInk() { return SIG.target === 'ask' ? '#2e231b' : (draft.ink || '#2e231b'); }
function sigOpen(target = 'draft') {
  if (target === 'ask') askCollect();
  SIG.target = target; SIG.strokes = []; SIG.tidy = true;
  document.querySelector('.sig-modal')?.remove();
  const had = sigOk(sigCurrent());
  document.body.insertAdjacentHTML('beforeend', `<div class="sp-modal sig-modal" onclick="if(event.target===this)sigClose()"><div class="sp-box sig-box" role="dialog" aria-modal="true" aria-labelledby="sig-title"><div class="sp-head"><div><div class="eyebrow">Your signature</div><h3 id="sig-title">Sign your name</h3></div><button class="sp-x" onclick="sigClose()" aria-label="Close">✕</button></div>
    <p class="kp-lead">Draw it with your finger, mouse or pen, the way it comes out. Dearloom smooths it into ink with a proper nib.</p>
    <div class="sig-pad"><canvas aria-label="Signature pad. Draw your signature here."></canvas><div class="sig-result" aria-hidden="true"></div><span class="sig-line" aria-hidden="true"></span><span class="sig-x" aria-hidden="true">✕</span><p class="sig-empty">Sign here</p></div>
    <div class="sig-tools"><label class="sig-tidy"><input type="checkbox" checked onchange="SIG.tidy=this.checked;sigShow()"> Make it beautiful</label><span><button onclick="SIG.strokes.pop();sigShow()">↶ Undo stroke</button><button onclick="SIG.strokes=[];sigShow()">Clear</button></span></div>
    ${had ? `<div class="sig-had"><span>Your signature now:</span>${sigSVG(sigCurrent(), sigInk())}</div>` : ''}
    <div class="kp-actions">${had ? '<button onclick="sigUse(null)">Remove signature</button>' : ''}<button class="primary" id="sig-use" onclick="sigUse()" disabled>Use this signature</button></div>
  </div></div>`);
  /* Draw on the letter's own paper, so the ink is always readable and looks
     exactly as it will in the letter (pale ink on dark paper, for example). */
  const box = document.querySelector('.sig-box');
  if (box && target !== 'ask' && typeof lookOf === 'function' && typeof LOOK_PAPERS !== 'undefined') {
    const P = LOOK_PAPERS[lookOf(draft).paper];
    if (P) { box.style.setProperty('--sig-paper', P.c); box.classList.toggle('sig-darkpaper', !!P.dark); }
  }
  sigBind();
}
function sigClose() { document.querySelector('.sig-modal')?.remove(); }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.sig-modal')) sigClose(); });
function sigBind() {
  const pad = document.querySelector('.sig-pad'), cv = pad.querySelector('canvas'), g = cv.getContext('2d');
  /* Measured at the moment you touch it, never while the window is still sliding in. */
  const size = () => { const w = pad.clientWidth, h = pad.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); } g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  SIG.cv = cv; SIG.g = g; SIG.pad = pad; SIG.size = size;
  if (window.ResizeObserver) new ResizeObserver(() => { if (document.body.contains(pad)) { size(); if (SIG.strokes.length) sigShow(); } }).observe(pad);
  /* Pointer position in the pad's own (unscaled) pixels. */
  const pt = e => { const r = cv.getBoundingClientRect(), kx = pad.clientWidth / (r.width || 1), ky = pad.clientHeight / (r.height || 1); return {x: (e.clientX - r.left) * kx, y: (e.clientY - r.top) * ky, t: e.timeStamp, p: e.pressure || .5, pen: e.pointerType === 'pen'}; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); size(); cv.setPointerCapture(e.pointerId); const s = [pt(e)]; SIG.strokes.push(s); SIG.live = s;
    pad.classList.add('drawing'); pad.querySelector('.sig-result').innerHTML = '';
    sigRaw();
  });
  cv.addEventListener('pointermove', e => { if (!SIG.live) return; for (const ev of (e.getCoalescedEvents?.() || [e])) SIG.live.push(pt(ev)); sigRaw(); });
  const end = () => { if (!SIG.live) return; SIG.live = null; pad.classList.remove('drawing'); sigShow(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
/* While drawing: your raw strokes, faintly. After each stroke: the beautiful version. */
function sigRaw() {
  const {g, pad} = SIG; g.clearRect(0, 0, pad.clientWidth, pad.clientHeight);
  g.strokeStyle = sigInk(); g.globalAlpha = .55; g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round';
  for (const s of SIG.strokes) { g.beginPath(); s.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); if (s.length === 1) g.lineTo(s[0].x + .1, s[0].y); g.stroke(); }
  document.querySelector('.sig-empty').hidden = true;
}
function sigShow() {
  const pad = document.querySelector('.sig-pad'); if (!pad) return;
  const W = pad.clientWidth, H = pad.clientHeight; SIG.g.clearRect(0, 0, W, H);
  /* Show the tidied ink exactly where it was drawn; trim it only when saving. */
  const shown = sigBuild(SIG.strokes, SIG.tidy, H, {w: W, h: H}), out = sigBuild(SIG.strokes, SIG.tidy, H);
  SIG.out = out;
  pad.querySelector('.sig-result').innerHTML = shown ? sigSVG(shown, sigInk()).replace('preserveAspectRatio="xMidYMid meet"', 'preserveAspectRatio="none"') : '';
  pad.querySelector('.sig-empty').hidden = !!out;
  document.querySelector('#sig-use').disabled = !out;
}
function sigUse(remove) {
  const sig = remove === null ? null : SIG.out; if (remove !== null && !sig) return;
  if (SIG.target === 'ask') { if (sig) AS.a.signature = sig; else delete AS.a.signature; askSave(); sigClose(); askShow(AS.view ?? AS.step, 0); return; }
  checkpoint();
  if (SIG.target === 'free' && sig) { const p = page(), w = 36, h = w * sig.vh / sig.vw * 100 / ffH(p); ffAdd({type: 'signature', sig, color: draft.ink || '#2e231b', x: 56, y: Math.min(90, 70), w, h}); }
  if (sig) draft.signature = sig; else delete draft.signature;
  stSaved(); sigClose();
  if (SIG.target !== 'free') studio();
}

/* ---------- Where you sign ---------- */
/* The questions: "Sign it" gets a signature pad under your name. */
{ const pg = ASK_CORE.find(p => p.fields?.some(f => f.k === 'from')); if (pg && !pg.fields.some(f => f.type === 'sign')) pg.fields.splice(pg.fields.findIndex(f => f.k === 'from') + 1, 0, {type: 'sign'}); }
{ const f0 = askField; askField = function (f) {
  if (f.type !== 'sign') return f0(f);
  const s = AS.a.signature;
  return `<div class="sig-field">${sigOk(s) ? `<button type="button" class="sig-show" onclick="sigOpen('ask')" aria-label="Change your signature">${sigSVG(s, '#2e231b')}<small>Change</small></button>` : `<button type="button" class="sig-add" onclick="sigOpen('ask')">✍ Draw your signature <small>optional · we’ll make it look lovely</small></button>`}</div>`;
}; }
{ const c0 = askCompose; askCompose = function () { const d = c0(); if (sigOk(AS.a.signature)) d.signature = AS.a.signature; return d; }; }
/* The studio's last page. */
{ const s0 = studio; studio = function () {
  s0.apply(this, arguments);
  const sign = document.querySelector('.st-sheet .st-sign'); if (!sign || document.querySelector('.st-sigbox')) return;
  sign.querySelector('input')?.setAttribute('placeholder', 'Your name');
  sign.insertAdjacentHTML('beforebegin', `<div class="st-sigbox">${sigOk(draft.signature) ? `<button class="sig-show" onclick="sigOpen()" aria-label="Change your signature">${sigSVG(draft.signature, draft.ink)}<small>Change signature</small></button>` : `<button class="sig-add" onclick="sigOpen()">✍ Draw your signature</button>`}</div>`);
}; }

;
/* ################################################################
   keep.js
   ################################################################ */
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
    /* Fonts live on Dearloom: point the saved copy at them by full address. */
    html = html.replace(/url\(\/fonts\//g, `url(${location.origin}/fonts/`).replace(/<link rel="preload"[^>]*>/g, '');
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

;
/* ################################################################
   media.js
   ################################################################ */
/* ==================================================================
   Dearloom · Photos and songs travel separately
   A letter with photos used to be sent whole on every autosave (20 MB
   and more), which Cloudflare's free plan can't take, hence "retrying".
   Now each photo or song is uploaded once, in small pieces, and the
   letter only carries a short reference ("dlm:<fingerprint>:<pieces>").
   Readers swap the references back for the pictures when they open it.
   If the server doesn't know about pieces (the old Python backup),
   letters are simply sent whole as before.
   ================================================================== */
const MD = {have: new Set(), hashOf: new Map(), data: new Map(), off: false, PIECE: 450000};
try { (JSON.parse(localStorage.getItem('unfoldMedia') || '[]') || []).forEach(h => MD.have.add(h)); } catch (e) {}
const mdKeep = () => { try { localStorage.setItem('unfoldMedia', JSON.stringify([...MD.have].slice(-3000))); } catch (e) {} };
async function mdHash(s) {
  if (MD.hashOf.has(s)) return MD.hashOf.get(s);
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const h = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  MD.hashOf.set(s, h); MD.data.set(h, s); return h;
}
async function mdSend(url, body) {
  let last;
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain', Authorization: session?.token || ''}, body});
      if (r.ok) return;
      if (r.status === 404 || r.status === 405) { MD.off = true; throw Error('pieces not supported'); }
      if (r.status === 401) throw Error('Please sign in again.');
      last = Error('Upload failed (' + r.status + ')');
    } catch (e) { if (MD.off || /sign in/.test(e.message)) throw e; last = e; }
    await new Promise(r => setTimeout(r, 700 * (k + 1)));
  }
  throw last;
}
async function mdUpload(s) {
  const h = await mdHash(s), total = Math.ceil(s.length / MD.PIECE);
  if (MD.have.has(h)) return `dlm:${h}:${total}`;
  try { const r = await fetch('/api/media/' + h); if (r.ok) { const j = await r.json(); if (j.have >= total && j.total === total) { MD.have.add(h); mdKeep(); return `dlm:${h}:${total}`; } } } catch (e) {}
  if (MD.off) throw Error('pieces not supported');
  const jobs = Array.from({length: total}, (_, n) => n);
  const worker = async () => { while (jobs.length) { const n = jobs.shift(); await mdSend(`/api/media/${h}/${n}/${total}`, s.slice(n * MD.PIECE, (n + 1) * MD.PIECE)); } };
  await Promise.all([worker(), worker(), worker()]);
  MD.have.add(h); mdKeep();
  return `dlm:${h}:${total}`;
}
const mdBig = v => typeof v === 'string' && v.length > 20000 && /^data:(image|audio|video)\//.test(v);
/* A copy of the letter with every photo and song swapped for its reference. */
async function mdPack(d) {
  if (MD.off || !session) return d;
  const walk = async v => {
    if (mdBig(v)) return await mdUpload(v);
    if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await walk(x)); return o; }
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = await walk(v[k]); return o; }
    return v;
  };
  try { return await walk(d); } catch (e) { if (MD.off) return d; throw e; }
}
async function mdFetch(ref) {
  const [, h, total] = ref.split(':'); if (MD.data.has(h)) return MD.data.get(h);
  const get = async n => { for (let k = 0; k < 4; k++) { try { const r = await fetch(`/api/m/${h}/${n}`); if (r.ok) return r.text(); } catch (e) {} await new Promise(r => setTimeout(r, 600 * (k + 1))); } throw Error('A photo could not be loaded. Check your connection.'); };
  const parts = await Promise.all(Array.from({length: +total || 1}, (_, n) => get(n)));
  const s = parts.join(''); MD.data.set(h, s); MD.hashOf.set(s, h); MD.have.add(h); return s;
}
/* The letter as it was written, pictures and all. */
async function mdUnpack(d) {
  const refs = new Set(), find = v => { if (typeof v === 'string') { if (/^dlm:[a-f0-9]{64}:\d+$/.test(v)) refs.add(v); } else if (Array.isArray(v)) v.forEach(find); else if (v && typeof v === 'object') Object.values(v).forEach(find); };
  find(d); if (!refs.size) return d;
  const got = new Map(); await Promise.all([...refs].map(async r => { try { got.set(r, await mdFetch(r)); } catch (e) { got.set(r, ''); } }));
  const put = v => typeof v === 'string' ? (got.has(v) ? got.get(v) : v) : Array.isArray(v) ? v.map(put) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, put(x)])) : v;
  return put(d);
}
{
  const a0 = api;
  api = async function (path, data = {}) {
    if ((path === 'save' || path === 'savepoint') && data?.data && typeof data.data === 'object') data = {...data, data: await mdPack(data.data)};
    const r = await a0.call(this, path, data);
    if ((path === 'open' || path === 'version') && r && typeof r === 'object') return await mdUnpack(r);
    return r;
  };
}
/* Opening a saved letter from "My letters" brings its pictures back first. */
edit = async function (i) {
  const row = rows[i]; if (!row) return;
  notice?.('Opening your letter…');
  try { draft = await mdUnpack(JSON.parse(row.data)); } catch (e) { return notice(e.message); }
  id = row.id; draft._sid = row.id; idx = 0; save(); studio();
};

;
/* ################################################################
   looks.js
   ################################################################ */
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
  hand:       {name: 'Handwritten',   css: "'Caveat',Georgia,serif", hand: true},
  neat:       {name: 'Neat hand',     css: "'Patrick Hand',Georgia,serif", hand: true},
  flowing:    {name: 'Flowing',       css: "'Dancing Script',Georgia,serif", hand: true},
  script:     {name: 'Calligraphy',   css: "'Pinyon Script',Georgia,serif", hand: true, big: true},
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

;
/* ################################################################
   worlds.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 2) · Reading worlds
   The sender picks where the letter is read. "Book by candlelight" is
   the book reader; every other world travels through scenery, one stop
   per chapter, using the journey engine with its own light, land,
   weather and a frame around it.
   ================================================================== */

const WORLDS = {
  book:    {name: 'By candlelight', blurb: 'A letter unfolds along a candlelit mantelpiece, a candle lit for every chapter'},
  day:     {name: 'Journey through a day', blurb: 'The original: dawn to dusk over the hills, a lantern lit for every chapter'},
  seasons: {name: 'Seasons through a year', blurb: 'Spring blossom, summer light, autumn leaves, winter snow'},
  stars:   {name: 'Night sky atlas', blurb: 'A constellation draws itself, one star per chapter'},
  seaside: {name: 'Seaside walk', blurb: 'Along the shore from morning tide to sunset, gulls overhead'},
  lofi:    {name: 'Lo-fi Japan', blurb: 'A cosy window over a sleepy Japanese town, sakura, lanterns and soft rain'}
};
/* Worlds that were retired: old letters open in the nearest one. */
const WD_RETIRED = {train: 'day', cafe: 'lofi', cinema: 'book'};
const WD = {w: 'day'};
const worldOf = d => WORLDS[d?.world] ? d.world : WD_RETIRED[d?.world] || (d?.readerStyle === 'journey' ? 'day' : 'book');
/* Every world, candlelight included, reads as a letter that unfolds: no page turning. */

/* ---------- Light for each world ---------- */
const WD_PAL = {
  spring:  {sky1: '#9fc7e8', sky2: '#fde3ea', far: '#b8c9b0', mid: '#8fb78a', near: '#4f7a4a', glow: '#fff4e0', night: 0},
  summer:  {sky1: '#5ea4dc', sky2: '#fff0c4', far: '#93b0a0', mid: '#6c9a5c', near: '#30552e', glow: '#fff6d0', night: 0},
  autumn:  {sky1: '#cf8f60', sky2: '#fbe0b8', far: '#b98a6a', mid: '#a2643a', near: '#5a2f1c', glow: '#ffe2b0', night: 0},
  winter:  {sky1: '#8aa4c2', sky2: '#eef2f6', far: '#b9c6d6', mid: '#dfe7ef', near: '#f4f7fb', glow: '#fffaf0', night: .1},
  hearth:  {sky1: '#1d2444', sky2: '#c98a7a', far: '#4a5478', mid: '#b9c4d4', near: '#e8edf4', glow: '#ffd9a0', night: .75},
  star1:   {sky1: '#070b22', sky2: '#232a5a', far: '#151a3a', mid: '#0f1430', near: '#080b1c', glow: '#fff1c8', night: 1},
  star2:   {sky1: '#0a0820', sky2: '#3a2a5e', far: '#1a1638', mid: '#120f2a', near: '#09071a', glow: '#ffe6f0', night: 1},
  star3:   {sky1: '#04121e', sky2: '#1c4058', far: '#0f2232', mid: '#0a1826', near: '#050d16', glow: '#e6f6ff', night: 1},
  star4:   {sky1: '#140818', sky2: '#4e2448', far: '#22132c', mid: '#170c20', near: '#0c0612', glow: '#ffe0c8', night: 1},
  sdawn:   {sky1: '#5a6a9a', sky2: '#f6b99a', far: '#5a6f96', mid: '#c9a98a', near: '#8a6e58', glow: '#ffe0b8', night: .25},
  smorn:   {sky1: '#8cc4e8', sky2: '#fdf3dc', far: '#3f8cb8', mid: '#ead3a3', near: '#d6b27c', glow: '#fff6dc', night: 0},
  sgold:   {sky1: '#e8b880', sky2: '#fde6c0', far: '#4f86a4', mid: '#e0bf88', near: '#c49a62', glow: '#fff0c8', night: 0},
  ssun:    {sky1: '#5a3a6e', sky2: '#f59a72', far: '#6a4a78', mid: '#b4806a', near: '#6a4a40', glow: '#ffc48a', night: .2},
  sdusk:   {sky1: '#141a38', sky2: '#8a5a7a', far: '#2a3a5a', mid: '#5a4a5a', near: '#2a2230', glow: '#ffd6a0', night: .8},
  rain1:   {sky1: '#6b7a8a', sky2: '#b9c4cc', far: '#7d8a96', mid: '#56636f', near: '#2c3440', glow: '#ffe2b0', night: .15},
  rain2:   {sky1: '#4a5668', sky2: '#9aa2b0', far: '#5e6878', mid: '#3e4858', near: '#222a36', glow: '#ffd89a', night: .35},
  rain3:   {sky1: '#262c40', sky2: '#6e6476', far: '#3a4054', mid: '#262c3e', near: '#141924', glow: '#ffcf8a', night: .7},
  cdl1:    {sky1: '#120b07', sky2: '#3a2414', far: '#24160d', mid: '#3a2516', near: '#1a100a', glow: '#ffc874', night: .55},
  cdl2:    {sky1: '#150c08', sky2: '#4a2a18', far: '#28180e', mid: '#422a18', near: '#1c110a', glow: '#ffd08a', night: .5},
  cdl3:    {sky1: '#0e0806', sky2: '#2e1a10', far: '#1e120a', mid: '#341f12', near: '#150c07', glow: '#ffbd6a', night: .65},
  lofi1:   {sky1: '#3a2c66', sky2: '#f2a0b4', far: '#6a5a8e', mid: '#3e315f', near: '#221a3c', glow: '#ffd8e4', night: .35},
  lofi2:   {sky1: '#211a46', sky2: '#a2628e', far: '#46396e', mid: '#2c2450', near: '#17122e', glow: '#ffc2d4', night: .62},
  lofi3:   {sky1: '#120f2c', sky2: '#4e3670', far: '#2e2752', mid: '#1f1a3c', near: '#100c22', glow: '#ffb0c6', night: .85},
  film1:   {sky1: '#120c08', sky2: '#4a3524', far: '#2a1e14', mid: '#1e150e', near: '#120c08', glow: '#fff0d0', night: .3},
  film2:   {sky1: '#0e0a07', sky2: '#5a4030', far: '#2a1e14', mid: '#1e150e', near: '#120c08', glow: '#ffe6c0', night: .3}
};
const WD_NAMES = {
  stars: ['Vega', 'Altair', 'Deneb', 'Polaris', 'Sirius', 'Capella', 'Arcturus', 'Rigel', 'Spica', 'Antares', 'Aldebaran', 'Lyra', 'Orion', 'Cassiopeia', 'Andromeda'],
  seasons: ['Spring', 'Early summer', 'Summer', 'Late summer', 'Autumn', 'Late autumn', 'Winter']
};
function wdArc(stops, pos, N) {
  const u = N === 1 ? .5 : Math.max(0, Math.min(1, pos / (N - 1)));
  let j = 0; while (j < stops.length - 2 && u > stops[j + 1][1]) j++;
  const [a, ua] = stops[j], [b, ub] = stops[j + 1];
  return {pal: jrBlend(WD_PAL[a] || JR_PAL[a], WD_PAL[b] || JR_PAL[b], Math.min(1, Math.max(0, (u - ua) / (ub - ua)))), u};
}
const WD_ENGINE = {
  seasons: {pal(pos, N) {
    if (pos === -2) return {pal: {...JR_PAL.night}, mode: 'fireflies'};
    if (pos === -1) return {pal: {...jrBlend(JR_PAL.dawn, WD_PAL.spring, .55)}, mode: 'petals'};
    if (pos >= N) return {pal: {...WD_PAL.hearth}, mode: 'snow'};
    const {pal, u} = wdArc([['spring', 0], ['summer', .34], ['autumn', .67], ['winter', 1]], pos, N);
    return {pal, mode: u < .2 ? 'petals' : u < .5 ? 'dust' : u < .82 ? 'leaves' : 'snow'};
  }, label(pos, N) { const u = N === 1 ? .5 : pos / (N - 1); return u < .2 ? 'Spring' : u < .5 ? 'Summer' : u < .82 ? 'Autumn' : 'Winter'; }},
  stars: {pal(pos, N) {
    const k = ['star1', 'star2', 'star3', 'star4'];
    if (pos < 0) return {pal: {...WD_PAL.star1}, mode: 'twinkle'};
    if (pos >= N) return {pal: {...WD_PAL.star4, glow: '#ffd9e6'}, mode: 'twinkle'};
    return {pal: wdArc(k.map((x, i) => [x, i / (k.length - 1)]), pos, N).pal, mode: 'twinkle'};
  }, label: pos => WD_NAMES.stars[pos % WD_NAMES.stars.length]},
  seaside: {pal(pos, N) {
    if (pos === -2) return {pal: {...WD_PAL.sdusk, night: .95}, mode: 'fireflies'};
    if (pos === -1) return {pal: {...WD_PAL.sdawn}, mode: 'dust'};
    if (pos >= N) return {pal: {...WD_PAL.sdusk}, mode: 'fireflies'};
    return {pal: wdArc([['sdawn', 0], ['smorn', .3], ['sgold', .68], ['ssun', 1]], pos, N).pal, mode: 'gulls'};
  }},
  train: {pal: null, plane: false},
  book: {pal(pos, N) {
    if (pos < 0) return {pal: {...WD_PAL.cdl3}, mode: 'dust'};
    if (pos >= N) return {pal: {...WD_PAL.cdl2, glow: '#ffd89a'}, mode: 'fireflies'};
    return {pal: wdArc([['cdl1', 0], ['cdl2', .5], ['cdl3', 1]], pos, N).pal, mode: 'dust'};
  }, label: null, plane: false},
  cafe: {pal(pos, N) {
    if (pos < 0) return {pal: {...WD_PAL.rain3}, mode: 'rain'};
    if (pos >= N) return {pal: {...WD_PAL.rain3, night: .85}, mode: 'rain'};
    return {pal: wdArc([['rain1', 0], ['rain2', .5], ['rain3', 1]], pos, N).pal, mode: 'rain'};
  }, plane: false},
  lofi: {pal(pos, N) {
    if (pos < 0) return {pal: {...WD_PAL.lofi2}, mode: 'petals'};
    if (pos >= N) return {pal: {...WD_PAL.lofi3}, mode: 'rain'};
    const {pal, u} = wdArc([['lofi1', 0], ['lofi2', .55], ['lofi3', 1]], pos, N);
    return {pal, mode: u > .7 ? 'rain' : 'petals'};
  }, plane: false},
  cinema: {pal(pos) { return {pal: {...(pos % 2 ? WD_PAL.film2 : WD_PAL.film1)}, mode: 'dust'}; }, label: pos => 'Reel ' + (pos + 1), plane: false}
};

/* ---------- Scenery ---------- */
function wdLamps(r, c, W, step, N, cls = '') {
  const off = Math.min(W * .34, 470); let s = '';
  for (let st = 0; st <= N + 1; st++) {
    const x = W / 2 + st * step * c.f + off, y = r.yAt(x) + 2;
    s += `<g class="jr-lamp ${cls}" data-s="${st}"><circle class="glow" fill="url(#jrGlow)" cx="${r1(x)}" cy="${r1(y - 41)}" r="34"/><rect class="post" x="${r1(x - 1.3)}" y="${r1(y - 36)}" width="2.6" height="38"/><rect class="bulb" x="${r1(x - 5)}" y="${r1(y - 47)}" width="10" height="12" rx="2.5"/><path class="post" d="M${r1(x - 7)} ${r1(y - 47)}h14l-7 -6z"/></g>`;
  }
  return `<defs><radialGradient id="jrGlow"><stop offset="0" style="stop-color:var(--glow);stop-opacity:.95"/><stop offset=".35" style="stop-color:var(--glow);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient></defs>` + s;
}
const WD_ART = {
  seaside(name, c, W, step, N, rand) {
    const {w, h} = c;
    if (name === 'far') { const y = Math.round(h * .58); let s = `<rect class="sea" x="0" y="${y}" width="${w}" height="${h - y + 2}"/>`; for (let k = 0; k < 6; k++) { let d = ''; const yy = y + 8 + k * (h - y) / 7; for (let x = 0; x < w; x += 40) d += `M${x + (k * 17) % 40} ${r1(yy)}q10 -3 20 0`; s += `<path class="glint" d="${d}"/>`; } const lx = W * .9 + rand() * 300; s += `<g class="lighthouse"><path d="M${r1(lx - 9)} ${y}L${r1(lx - 6)} ${y - 70}H${r1(lx + 6)}L${r1(lx + 9)} ${y}Z"/><rect x="${r1(lx - 7)}" y="${y - 82}" width="14" height="12"/><circle class="beam" cx="${r1(lx)}" cy="${y - 76}" r="5"/></g>`; for (let x = 300; x < w; x += 700 + rand() * 600) s += `<path class="sail" d="M${r1(x)} ${y - 2}l14 -30v30zM${r1(x - 8)} ${y}h30l-4 5h-22z"/>`; return s; }
    if (name === 'mid') { const r = jrRidge(w, h, 260, .55, .78, rand); let s = `<path d="${r.d}"/>`; for (let x = 0; x < w; x += 30 + rand() * 40) if (rand() < .5) { const y = r.yAt(x); s += `<rect class="fence" x="${r1(x)}" y="${r1(y - 16)}" width="2.4" height="18"/>`; } return s + wdLamps(r, c, W, step, N); }
    const r = jrRidge(w, h, 200, .45, .7, rand); let s = `<path d="${r.d}"/>`;
    for (let x = 0; x < w; x += 18 + rand() * 50) { const y = r.yAt(x) + 2, g = 8 + rand() * 14; s += `<path class="grass" d="M${r1(x)} ${r1(y)}q-3 ${r1(-g * .6)} -7 ${r1(-g)}M${r1(x)} ${r1(y)}q1 ${r1(-g * .7)} 2 ${r1(-g * 1.1)}M${r1(x)} ${r1(y)}q4 ${r1(-g * .5)} 8 ${r1(-g * .8)}"/>`; }
    return s;
  },
  train(name, c, W, step, N, rand) {
    if (name !== 'mid') return null;
    const {w, h} = c, r = jrRidge(w, h, 240, .4, .62, rand); let s = `<path d="${r.d}"/>`, wire = '';
    for (let x = 40; x < w; x += 160) { const y = r.yAt(x); s += `<rect x="${r1(x)}" y="${r1(y - 60)}" width="3" height="62"/><rect x="${r1(x - 10)}" y="${r1(y - 56)}" width="23" height="2.5"/>`; wire += (x === 40 ? 'M' : 'L') + r1(x + 1.5) + ' ' + r1(y - 55) + (x + 160 < w ? `Q${r1(x + 81)} ${r1(y - 40)}` : ''); }
    for (let x = 10; x < w; x += 50 + rand() * 120) if (rand() < .5) { const sz = 16 + rand() * 24, y = r.yAt(x) + 3; s += rand() < .6 ? jrPine(x, y, sz) : jrRound(x, y, sz); }
    return s + wdLamps(r, c, W, step, N);
  },
  cafe(name, c, W, step, N, rand) {
    const {w, h} = c;
    if (name === 'far') { let s = ''; for (let x = 0; x < w;) { const bw = 40 + rand() * 90, bh = h * (.25 + rand() * .6); s += `<rect x="${r1(x)}" y="${r1(h - bh)}" width="${r1(bw)}" height="${r1(bh + 2)}"/>`; for (let wy = h - bh + 10; wy < h - 10; wy += 16) for (let wx = x + 6; wx < x + bw - 8; wx += 13) if (rand() < .35) s += `<rect class="win" x="${r1(wx)}" y="${r1(wy)}" width="6" height="8"/>`; x += bw + 4 + rand() * 10; } return s; }
    if (name === 'mid') { let s = '', top = h * .5; for (let x = 0; x < w;) { const bw = 70 + rand() * 120, bh = h * (.4 + rand() * .45); s += `<path d="M${r1(x)} ${h + 2}V${r1(h - bh)}${rand() < .5 ? `l${r1(bw / 2)} -18l${r1(bw / 2)} 18` : `h${r1(bw)}`}V${h + 2}Z"/>`; for (let wy = h - bh + 14; wy < h - 12; wy += 22) for (let wx = x + 10; wx < x + bw - 12; wx += 20) if (rand() < .45) s += `<rect class="win" x="${r1(wx)}" y="${r1(wy)}" width="9" height="12"/>`; x += bw + rand() * 6; } const r = {yAt: () => h - 4}; return s + wdLamps(r, c, W, step, N, 'street'); }
    return `<rect x="0" y="${r1(h * .55)}" width="${w}" height="${r1(h * .45 + 2)}"/>`;
  },
  stars(name, c, W, step, N, rand) {
    const {w, h} = c;
    if (name === 'far') return `<path d="${jrRidge(w, h, 200, .55, .8, rand).d}"/>`;
    if (name === 'mid') { const r = jrRidge(w, h, 260, .6, .82, rand); const ox = W * .55 + rand() * 200, oy = r.yAt(ox); return `<path d="${r.d}"/><g class="obs"><rect x="${r1(ox - 22)}" y="${r1(oy - 30)}" width="44" height="32"/><path d="M${r1(ox - 24)} ${r1(oy - 30)}a24 24 0 0 1 48 0z"/><rect class="slit" x="${r1(ox - 3)}" y="${r1(oy - 52)}" width="6" height="18"/></g>` + wdLamps(r, c, W, step, N); }
    return `<path d="${jrRidge(w, h, 150, .55, .8, rand).d}"/>`;
  },
  seasons(name, c, W, step, N, rand) {
    if (name !== 'mid') return null;
    const {w, h} = c, r = jrRidge(w, h, 210, .3, .6, rand); let s = `<path d="${r.d}"/>`;
    for (let x = 10; x < w; x += 46 + rand() * 110) if (rand() < .6) { const sz = 18 + rand() * 26, y = r.yAt(x) + 3; s += `<g class="tree"><rect x="${r1(x - 1.5)}" y="${r1(y - sz * .5)}" width="3" height="${r1(sz * .5)}"/><circle class="crown" cx="${r1(x)}" cy="${r1(y - sz * .62)}" r="${r1(sz * .34)}"/><circle class="crown" cx="${r1(x - sz * .2)}" cy="${r1(y - sz * .45)}" r="${r1(sz * .25)}"/><circle class="crown" cx="${r1(x + sz * .2)}" cy="${r1(y - sz * .47)}" r="${r1(sz * .26)}"/></g>`; }
    return s + wdLamps(r, c, W, step, N);
  },
  cinema() { return ''; },
  lofi(name, c, W, step, N, rand) {
    const {w, h} = c;
    if (name === 'far') {
      let s = '';
      for (let fx = W * .7 + rand() * 300; fx < w; fx += 1800 + rand() * 900) s += `<g class="fuji"><path d="M${r1(fx - 260)} ${h}L${r1(fx - 40)} ${r1(h * .2)}Q${r1(fx)} ${r1(h * .14)} ${r1(fx + 40)} ${r1(h * .2)}L${r1(fx + 260)} ${h}Z"/><path class="cap" d="M${r1(fx - 40)} ${r1(h * .2)}Q${r1(fx)} ${r1(h * .14)} ${r1(fx + 40)} ${r1(h * .2)}L${r1(fx + 72)} ${r1(h * .33)}l-22 -8l-18 12l-16 -12l-16 12l-18 -12l-22 8Z"/></g>`;
      for (let x = 0; x < w;) { const bw = 30 + rand() * 60, bh = h * (.12 + rand() * .3); s += `<rect class="city" x="${r1(x)}" y="${r1(h - bh)}" width="${r1(bw)}" height="${r1(bh + 2)}"/>`; for (let wy = h - bh + 8; wy < h - 6; wy += 12) for (let wx = x + 5; wx < x + bw - 6; wx += 10) if (rand() < .3) s += `<rect class="win" x="${r1(wx)}" y="${r1(wy)}" width="4" height="5"/>`; x += bw + 3 + rand() * 8; }
      return s;
    }
    if (name === 'mid') {
      let s = '', wire = '';
      const top = y => h - y;
      for (let x = 0; x < w;) { const bw = 120 + rand() * 120, bh = h * (.32 + rand() * .22), y = top(bh);
        s += `<g class="house"><rect x="${r1(x + 8)}" y="${r1(y)}" width="${r1(bw - 16)}" height="${r1(bh + 2)}"/><path class="roof" d="M${r1(x - 10)} ${r1(y + 4)}Q${r1(x + bw / 2)} ${r1(y - 20)} ${r1(x + bw + 10)} ${r1(y + 4)}L${r1(x + bw - 6)} ${r1(y - 12)}Q${r1(x + bw / 2)} ${r1(y - 34)} ${r1(x + 6)} ${r1(y - 12)}Z"/>${rand() < .7 ? `<rect class="win" x="${r1(x + bw * .3)}" y="${r1(y + bh * .3)}" width="${r1(bw * .22)}" height="${r1(bh * .22)}"/>` : ''}${rand() < .35 ? `<rect class="vend" x="${r1(x + bw - 34)}" y="${r1(h - 46)}" width="20" height="44" rx="2"/>` : ''}</g>`;
        x += bw + 10 + rand() * 40; }
      for (let x = 60; x < w; x += 220) { s += `<rect class="pole" x="${r1(x)}" y="${r1(h * .1)}" width="4" height="${r1(h * .9 + 2)}"/><rect class="pole" x="${r1(x - 14)}" y="${r1(h * .14)}" width="32" height="3"/>`; wire += `${x === 60 ? 'M' : ''}${r1(x + 2)} ${r1(h * .15)}${x + 220 < w ? `Q${r1(x + 112)} ${r1(h * .24)} ` : ''}`; }
      for (let x = 500 + rand() * 600; x < w; x += 1400 + rand() * 1200) s += `<g class="torii"><rect x="${r1(x)}" y="${r1(h * .3)}" width="8" height="${r1(h * .7 + 2)}"/><rect x="${r1(x + 70)}" y="${r1(h * .3)}" width="8" height="${r1(h * .7 + 2)}"/><path d="M${r1(x - 18)} ${r1(h * .28)}Q${r1(x + 39)} ${r1(h * .22)} ${r1(x + 96)} ${r1(h * .28)}l2 -9Q${r1(x + 39)} ${r1(h * .13)} ${r1(x - 20)} ${r1(h * .19)}Z"/><rect x="${r1(x - 6)}" y="${r1(h * .36)}" width="90" height="6"/></g>`;
      const off = Math.min(W * .34, 470);
      for (let st = 0; st <= N + 1; st++) { const x = W / 2 + st * step * c.f + off, y = h * .46;
        s += `<g class="jr-lamp chochin" data-s="${st}"><circle class="glow" fill="url(#jrGlow)" cx="${r1(x)}" cy="${r1(y)}" r="40"/><path class="post" d="M${r1(x)} ${r1(y - 30)}v10"/><rect class="bulb" x="${r1(x - 9)}" y="${r1(y - 20)}" width="18" height="26" rx="8"/><path class="band" d="M${r1(x - 7)} ${r1(y - 18)}h14M${r1(x - 7)} ${r1(y + 4)}h14"/></g>`; }
      return `<defs><radialGradient id="jrGlow"><stop offset="0" style="stop-color:var(--glow);stop-opacity:.9"/><stop offset=".35" style="stop-color:var(--glow);stop-opacity:.32"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient></defs>${s}<path class="wire" d="${wire}"/>`;
    }
    let s = `<rect x="0" y="${r1(h * .62)}" width="${w}" height="${r1(h * .38 + 2)}"/>`;
    for (let x = 80 + rand() * 200; x < w; x += 260 + rand() * 380) { const sz = 40 + rand() * 40, y = h * .64; s += `<g class="sakura"><path class="trunk" d="M${r1(x)} ${r1(y)}q-4 ${r1(-sz * .6)} 6 ${r1(-sz)}"/>${[0, 1, 2, 3, 4].map(k => `<circle class="bloom" cx="${r1(x + 6 + Math.cos(k * 1.3) * sz * .42)}" cy="${r1(y - sz - Math.sin(k * 1.3) * sz * .28)}" r="${r1(sz * (.26 + rand() * .12))}"/>`).join('')}</g>`; }
    return s;
  },
  book(name, c, W, step, N, rand) {
    const {w, h} = c;
    if (name === 'far') { let s = ''; for (let x = 0; x < w;) { const sw = 160 + rand() * 120, top = h * (.18 + rand() * .1); s += `<rect class="shelf" x="${r1(x)}" y="${r1(top)}" width="${r1(sw)}" height="${r1(h - top + 2)}"/>`; for (let row = 0; row < 3; row++) { const y0 = top + 14 + row * (h - top) / 3.2, bh = (h - top) / 3.2 - 18; let bx = x + 10; while (bx < x + sw - 14) { const bw = 7 + rand() * 9, hh = bh * (.7 + rand() * .3); s += `<rect class="spine s${Math.floor(rand() * 4)}" x="${r1(bx)}" y="${r1(y0 + bh - hh)}" width="${r1(bw)}" height="${r1(hh)}"/>`; bx += bw + 1.5; } } x += sw + 26; } return s; }
    if (name === 'mid') {
      const y = Math.round(h * .62); let s = `<rect class="mantel" x="0" y="${y}" width="${w}" height="${h - y + 2}"/><rect class="mantel-lip" x="0" y="${y - 6}" width="${w}" height="8"/>`;
      const off = Math.min(W * .34, 470);
      for (let st = 0; st <= N + 1; st++) { const x = W / 2 + st * step * c.f + off, ch = 34 + (st * 13) % 22;
        s += `<g class="jr-lamp candle" data-s="${st}"><circle class="glow" fill="url(#jrGlow)" cx="${r1(x)}" cy="${r1(y - ch - 14)}" r="46"/><rect class="wax" x="${r1(x - 6)}" y="${r1(y - ch)}" width="12" height="${ch}" rx="2"/><path class="post" d="M${r1(x)} ${r1(y - ch)}v-5"/><path class="bulb flame" d="M${r1(x)} ${r1(y - ch - 22)}c5 6 5 11 0 15c-5-4-5-9 0-15z"/></g>`; }
      for (let x = 120 + rand() * 200; x < w; x += 380 + rand() * 500) { const k = rand(); s += k < .4 ? `<g class="prop"><rect x="${r1(x)}" y="${y - 22}" width="40" height="22" rx="2"/><rect x="${r1(x + 4)}" y="${y - 30}" width="34" height="8" rx="2"/></g>` : k < .7 ? `<g class="prop"><path d="M${r1(x)} ${y}l6-30h16l6 30z"/><path class="sprig" d="M${r1(x + 14)} ${y - 30}c-8-18 2-30 10-36M${r1(x + 14)} ${y - 30}c6-14 16-20 20-22"/></g>` : `<g class="prop"><rect x="${r1(x)}" y="${y - 46}" width="34" height="46" rx="3"/><rect class="frame-in" x="${r1(x + 5)}" y="${y - 41}" width="24" height="30"/></g>`; }
      return `<defs><radialGradient id="jrGlow"><stop offset="0" style="stop-color:var(--glow);stop-opacity:.9"/><stop offset=".35" style="stop-color:var(--glow);stop-opacity:.32"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient></defs>` + s;
    }
    return `<rect x="0" y="${r1(h * .7)}" width="${w}" height="${r1(h * .3 + 2)}"/>`;
  }
};

/* ---------- Weather: snow, leaves, gulls and starlight ---------- */
function wdMotes(mode, W, H) {
  const k = Math.min(1.6, Math.max(.5, W * H / 1.3e6)), R = Math.random, n = {snow: 90, leaves: 28, gulls: 6, twinkle: 30}[mode];
  return Array.from({length: Math.round(n * k)}, () => ({x: R() * W, y: mode === 'gulls' ? H * (.08 + R() * .3) : R() * H, r: R(), a: R() * 6.28, v: R()}));
}
function wdDraw(c, mode, m, alpha, t, dt, W, H, still) {
  const mv = still ? 0 : dt;
  for (const p of m) {
    if (mode === 'snow') { p.y += (.5 + p.v * .9) * mv; p.x += Math.sin(t * .8 + p.a) * .4 * mv; if (p.y > H + 5) { p.y = -5; p.x = Math.random() * W; } c.globalAlpha = alpha * (.5 + .5 * p.r); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 1 + p.r * 2.2, 0, 6.283); c.fill(); }
    else if (mode === 'leaves') { p.y += (.6 + p.v * .7) * mv; p.x += (.3 + Math.sin(t * 1.2 + p.a) * .9) * mv; p.a += .02 * mv; if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.x > W + 10) p.x = -10; c.globalAlpha = alpha * .85; c.fillStyle = ['#d9773a', '#c9a13a', '#a9502a', '#e09a4a'][Math.floor(p.r * 4)]; c.save(); c.translate(p.x, p.y); c.rotate(p.a * 2); c.beginPath(); c.ellipse(0, 0, 6 + p.r * 3, 3 + p.r, 0, 0, 6.283); c.fill(); c.restore(); }
    else if (mode === 'gulls') { p.x += (.5 + p.v * .5) * mv; p.y += Math.sin(t * .7 + p.a) * .15 * mv; if (p.x > W + 30) { p.x = -30; p.y = H * (.08 + Math.random() * .3); } const f = Math.sin(t * (4 + p.v * 2) + p.a) * 4, s = 6 + p.r * 5; c.globalAlpha = alpha * .7; c.strokeStyle = 'rgba(40,40,50,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.x - s, p.y - f); c.quadraticCurveTo(p.x - s / 2, p.y - s / 2, p.x, p.y); c.quadraticCurveTo(p.x + s / 2, p.y - s / 2, p.x + s, p.y - f); c.stroke(); }
    else if (mode === 'twinkle') { const tw = still ? .6 : .5 + .5 * Math.sin(t * (1.5 + p.v * 2) + p.a); c.globalAlpha = alpha * tw; c.drawImage(fxGlow('tw', 8, 'rgba(255,246,220,1)', 'rgba(255,240,210,0)'), p.x - 4 - p.r * 3, p.y * .7 - 4 - p.r * 3, 8 + p.r * 6, 8 + p.r * 6); }
  }
  c.globalAlpha = 1;
}

/* ---------- Hook the journey engine ---------- */
{
  const pal0 = jrPalette, art0 = jrLayerArt, motes0 = jrMotes, draw0 = jrDrawMotes, shell0 = jrShell, set0 = jrSetWorld, top0 = jrTop, plane0 = jrPlane;
  jrPalette = function (pos) { const E = WD_ENGINE[WD.w]; if (!E?.pal || jrPageOf(pos)?.atmosphere) return pal0(pos); const out = E.pal(pos, jrN()); if (jrPageOf(pos)?.particles === false) out.mode = 'none'; return out; };
  jrLayerArt = function (name, c, W, step, N, rand) { const A = WD_ART[WD.w]; const s = A ? A(name, c, W, step, N, rand) : null; return s ?? art0(name, c, W, step, N, rand); };
  jrMotes = function (mode, W, H) { return ['snow', 'leaves', 'gulls', 'twinkle'].includes(mode) ? wdMotes(mode, W, H) : motes0(mode, W, H); };
  jrDrawMotes = function (c, mode, m, alpha, t, dt, W, H, still) { if (!m.length || alpha <= 0) return; if (['snow', 'leaves', 'gulls', 'twinkle'].includes(mode)) return wdDraw(c, mode, m, alpha, t, dt, W, H, still); return draw0(c, mode, m, alpha, t, dt, W, H, still); };
  jrShell = function (force) {
    const fresh = force || !app.querySelector('#jr');
    shell0.apply(this, arguments);
    const root = app.querySelector('#jr'); if (!root || !fresh) return;
    root.className = 'wd-' + WD.w;
    const over = wdOverlay(WD.w); if (over) root.querySelector('.jr-vignette').insertAdjacentHTML('beforebegin', over);
    if (WD.w === 'stars') wdConstellation();
  };
  jrSetWorld = function (pos, instant) {
    set0.apply(this, arguments);
    const root = document.querySelector('#jr'); if (!root) return;
    if (WD.w === 'stars') wdConstellation(pos);
    if (WD.w === 'cinema' && !instant && !jrReduced()) { root.classList.remove('wd-cut'); void root.offsetWidth; root.classList.add('wd-cut'); }
    if (WD.w === 'train') root.classList.toggle('wd-moving', !instant);
  };
  jrTop = function (pos) {
    top0.apply(this, arguments);
    const E = WD_ENGINE[WD.w], c = document.querySelector('.jr-label'), N = jrN();
    if (E?.label && c && pos >= 0 && pos < N) c.textContent = `${WD.w === 'cinema' ? '' : `Chapter ${pos + 1} of ${N} · `}${E.label(pos, N)}${viewData.scenes[pos]?.title ? ' · ' + viewData.scenes[pos].title : ''}`;
  };
  jrPlane = function (dir) {
    if (WD.w === 'stars') { const F = JR.fx; if (F && !jrReduced()) F.shoot = {x: F.W * (.2 + Math.random() * .5), y: F.H * (.05 + Math.random() * .15), life: 0}; return; }
    if (WD_ENGINE[WD.w]?.plane === false) return;
    return plane0.apply(this, arguments);
  };
  const p0 = preview;
  preview = function (d, ...rest) {
    if (d && typeof d === 'object') { WD.w = worldOf(d); d = {...d, readerStyle: 'journey'}; }
    return p0.call(this, d, ...rest);
  };
}
function wdOverlay(w) {
  if (w === 'train') return `<div class="wd-frame wd-train" aria-hidden="true"><i class="pane"></i><i class="curtain l"></i><i class="curtain r"></i><i class="sill"></i></div>`;
  if (w === 'cafe') return `<div class="wd-frame wd-cafe" aria-hidden="true"><i class="fog"></i><i class="drops"></i><i class="bar v"></i><i class="bar h"></i><svg class="cup" viewBox="0 0 120 90"><path d="M14 30h70v18c0 20-16 34-35 34S14 68 14 48Z" fill="#efe4d2"/><path d="M84 38c14 0 18 18 0 20" fill="none" stroke="#efe4d2" stroke-width="7"/><ellipse cx="49" cy="30" rx="35" ry="7" fill="#7a4a2a"/><path d="M38 20c-6-8 6-10 0-18M52 20c-6-8 6-10 0-18" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2.5" stroke-linecap="round" class="steam"/><ellipse cx="50" cy="84" rx="48" ry="5" fill="#d9ccb6"/></svg></div>`;
  if (w === 'cinema') return `<div class="wd-frame wd-cinema" aria-hidden="true"><i class="beam"></i><i class="strip l"></i><i class="strip r"></i><i class="grain"></i><i class="flick"></i></div>`;
  if (w === 'lofi') return `<div class="wd-frame wd-lofi" aria-hidden="true"><i class="pane"></i><i class="scan"></i><svg class="sill" viewBox="0 0 1200 90" preserveAspectRatio="none"><rect x="0" y="40" width="1200" height="50" fill="#2a1f3a"/><rect x="0" y="34" width="1200" height="10" fill="#3d2f52"/></svg><svg class="cat" viewBox="0 0 120 70"><path d="M10 62C8 40 26 26 52 28C66 29 78 34 84 42L88 26L96 38L104 24L106 46C112 54 110 64 102 66H18C12 66 10 64 10 62Z" fill="#14101f"/><path d="M10 60C-2 58 -2 44 8 42" fill="none" stroke="#14101f" stroke-width="6" stroke-linecap="round"/><path d="M92 48q3 -2 6 0M98 48q3 -2 6 0" stroke="#ffcf8a" stroke-width="1.6" fill="none"/></svg><svg class="plant" viewBox="0 0 80 110"><path d="M22 76h36l-5 30H27Z" fill="#c96a4a"/><path d="M40 76C38 54 24 44 12 40M40 76C42 50 56 38 70 32M40 76C40 52 40 36 38 18M40 74C30 62 20 60 8 62M40 74C52 64 64 62 76 66" stroke="#4f7a4a" stroke-width="5" fill="none" stroke-linecap="round"/></svg><svg class="mug" viewBox="0 0 60 60"><path d="M8 20h34v24c0 8-6 12-17 12S8 52 8 44Z" fill="#e8dcf2"/><path d="M42 26c10 0 10 14 0 14" fill="none" stroke="#e8dcf2" stroke-width="4"/><path class="steam" d="M18 14c-4-6 4-8 0-14M30 14c-4-6 4-8 0-14" stroke="rgba(255,255,255,.5)" stroke-width="2" fill="none"/></svg></div>`;
  if (w === 'book') return `<div class="wd-frame wd-candle" aria-hidden="true"><i class="warm"></i></div>`;
  if (w === 'stars') return `<div class="wd-frame wd-atlas" aria-hidden="true"><svg class="wd-const" preserveAspectRatio="none"></svg></div>`;
  if (w === 'seasons' || w === 'seaside' || w === 'day') return '';
  return '';
}
/* One star per chapter, joined into a constellation as they're read. */
function wdConstellation(pos) {
  const svg = document.querySelector('.wd-const'); if (!svg) return;
  const N = jrN(), W = innerWidth, H = innerHeight, rand = jrRng(jrSeed((viewData.title || '') + 'sky'));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!svg.dataset.n || +svg.dataset.n !== N || +svg.dataset.w !== W) {
    const pts = []; for (let k = 0; k <= N; k++) { const u = N ? k / N : .5; pts.push([W * (.1 + .8 * u) + (rand() - .5) * W * .06, H * (.1 + .16 * Math.sin(u * Math.PI * 1.3 + rand())) + rand() * H * .08]); }
    svg.dataset.n = N; svg.dataset.w = W;
    svg.innerHTML = pts.slice(1).map((p, k) => `<line class="ln" data-k="${k + 1}" x1="${pts[k][0].toFixed(1)}" y1="${pts[k][1].toFixed(1)}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}"/>`).join('') + pts.map((p, k) => `<g class="st" data-k="${k}"><circle class="halo" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="14"/><path d="${stkStar(p[0], p[1], k === N ? 9 : 6.5, k === N ? 3.4 : 2.4)}"/></g>`).join('');
  }
  if (pos === undefined) pos = JR.pos;
  svg.querySelectorAll('.st').forEach(s => { const k = +s.dataset.k; s.classList.toggle('lit', JR.seen.has(k === N ? N : k) || (k === N && pos >= N)); s.classList.toggle('here', k === pos); });
  svg.querySelectorAll('.ln').forEach(l => { const k = +l.dataset.k; l.classList.toggle('lit', JR.seen.has(k) && JR.seen.has(k - 1)); });
}
addEventListener('resize', () => { if (WD.w === 'stars' && document.querySelector('.wd-const')) wdConstellation(); });

;
/* ################################################################
   moments.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 2) · Everything plays in every world
   The opening moment (wax seal, birthday candles, ribbon, firework,
   lantern), the effect (confetti, balloons, petals, fireworks…), the
   atmosphere and the big finale now play in every reading world, not
   only in the book. The journey worlds borrow the book's own openings
   and particle engine, so they behave exactly the same.
   ================================================================== */
const MO = {amb: false};
const moJourney = () => !BK.active && !!document.querySelector('#jr');

/* The arrival: any moment, in any world. The seal uses the world's own envelope. */
function moArrival() {
  const stage = document.querySelector('#jr-stage'), m = bkMoment(); if (!stage || m === 'seal') return;
  const d = viewData, N = jrN(), mins = Math.max(1, Math.round(jrWordCount(d) / 170 + (N + 2) * .3));
  const hint = {candles: 'Make a wish, then blow out the candles', ribbon: 'Pull the bow to untie the ribbon', firework: 'Tap the fuse to light it', lantern: 'Press and hold to light the lantern'}[m];
  stage.innerHTML = `<section class="bk-arrive bk-m-${m} mo-arrive">
    <p class="bk-kick">Special delivery${d.from ? ' · from ' + esc(d.from) : ''}</p>
    <h1 class="bk-for">${d.to ? 'For ' + esc(d.to) : 'For you'}</h1>
    <div class="bk-moment">${bkMomentArt(m)}</div>
    <p class="bk-hint" id="bk-hint">${hint}</p>
    ${m === 'candles' ? '<button class="bk-btn ghost small bk-mic" onclick="bkMic()">Or blow into your microphone</button>' : ''}
    <p class="bk-meta">${N} chapter${N === 1 ? '' : 's'} · about ${mins} min${d.music ? ' · best with sound' : ''}</p></section>`;
  if (m === 'ribbon') bkRibbonBind(); if (m === 'lantern') bkLanternBind(); if (m === 'firework') bkFuseBind();
  lookEnvelope(document.querySelector('#jr'), viewData);
}
function moAmbient() { if (MO.amb) return; MO.amb = true; bkFxAmbient(bkEffect(), .35); }

{
  /* A particle layer and the atmosphere, added to every journey world. */
  const shell0 = jrShell;
  jrShell = function (force) {
    const fresh = force || !app.querySelector('#jr');
    shell0.apply(this, arguments);
    const root = app.querySelector('#jr'); if (!root || !fresh || BK.active) return;
    const atm = bkAtmos();
    root.querySelector('.jr-vignette').insertAdjacentHTML('beforebegin', atm.map(k => `<div class="bk-atm bk-atm-${k} mo-atm" aria-hidden="true"></div>`).join('') + '<canvas class="bk-fx mo-fx" aria-hidden="true"></canvas>');
    if (atm.includes('sepia')) root.classList.add('atm-sepia-on');
    bkFxStart();
  };
  /* Opening: when the moment is done, the world wakes up and the letter unfolds. */
  const op0 = bkOpened;
  bkOpened = function (at) {
    if (!moJourney()) return op0.apply(this, arguments);
    if (BK.opened) return; BK.opened = true; JR.busy = true; bkStartMusicOnce();
    const fx = bkEffect(), r = at || {x: innerWidth / 2, y: innerHeight * .4};
    bkFxBurst(fx, {x: r.x, y: r.y}); moAmbient();
    bkLater(() => document.querySelector('.bk-arrive')?.classList.add('leaving'), 900);
    bkLater(() => { JR.opened = true; JR.seen.add(-1); jrSetWorld(-1, false); }, 1100);
    bkLater(() => { JR.busy = false; jrPaint(-1); }, 1900);
  };
  /* The world's own envelope (the wax seal) gets the effect too. */
  const jo0 = jrOpen;
  jrOpen = function () {
    const was = JR.pos === -2 && !JR.busy; jo0.apply(this, arguments);
    if (!was) return; BK.opened = true; BK.musicStarted = true;
    const s = document.querySelector('.jr-seal')?.getBoundingClientRect();
    bkLater(() => { bkFxBurst(bkEffect(), s ? {x: s.left + s.width / 2, y: s.top} : {}); moAmbient(); }, 400);
  };
  const p0 = jrPaint;
  jrPaint = function (pos) {
    p0.apply(this, arguments);
    if (BK.active) return;
    const root = document.querySelector('#jr'), N = jrN();
    if (JR.pos === -2) { moArrival(); root?.classList.add('mo-front'); }
    else { moAmbient(); if (JR.pos >= N) root?.classList.add('mo-front'); else bkLater(() => { if (JR.pos < jrN()) document.querySelector('#jr')?.classList.remove('mo-front'); }, JR.pos === -1 ? 1600 : 0); }
  };
  /* The finale: a big burst of their effect on the last page. */
  const f0 = jrFinishReveal;
  jrFinishReveal = function () {
    const done = JR.revealDone; f0.apply(this, arguments);
    if (!done && JR.pos === jrN() && !BK.active) { bkFxBurst(bkEffect(), {big: true}); bkFxAmbient(bkEffect(), .55); }
  };
  /* Each new reading starts fresh. */
  const pv0 = preview;
  preview = function (d) {
    { bkClear(); bkFxStop(); Object.assign(BK, {active: false, opened: false, musicStarted: false, busy: false}); MO.amb = false; }
    return pv0.apply(this, arguments);
  };
  const r0 = jrReplay; jrReplay = function () { MO.amb = false; return r0.apply(this, arguments); };
}

/* "Less motion", for anyone who wants it: a quiet switch in the letter itself. */
if (typeof dlCalm !== 'function') window.dlCalm = () => { try { return localStorage.getItem('unfoldCalm') === '1'; } catch (e) { return false; } };
function moCalm() { const on = !dlCalm(); try { localStorage.setItem('unfoldCalm', on ? '1' : '0'); } catch (e) {} document.documentElement.classList.toggle('dl-calm', on); jrTop(JR.pos); }
{ const t0 = jrTop; jrTop = function (pos) { t0.apply(this, arguments); const r = document.querySelector('.jr-top-r'); if (r && !r.querySelector('.mo-calm')) r.insertAdjacentHTML('afterbegin', `<button class="jr-btn ghost small mo-calm" onclick="moCalm()" aria-pressed="${dlCalm()}" aria-label="${dlCalm() ? 'Turn animations back on' : 'Less motion'}" title="${dlCalm() ? 'Turn animations back on' : 'Less motion'}"><svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path d="M3 7c3-3 5 3 8 0s5 3 6 0M3 13c3-3 5 3 8 0s5 3 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>${dlCalm() ? 'Motion off' : 'Less motion'}</span></button>`); }; }

;
/* ################################################################
   atmos.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 3) · Atmosphere you can see and hear
   1. The atmosphere really recolours each world: sky, land and light
      lean towards Warm candlelight, Rose dusk, Golden hour and so on.
   2. Any chapter can have its own atmosphere (like the original v1).
   3. Ambient sound made live in the browser (no files): rain, a
      crackling fire, waves, night crickets or wind, chosen to match
      the world, or picked by the writer.
   ================================================================== */
const ATM_STRENGTH = {sky1: .5, sky2: .45, far: .3, mid: .26, near: .18, glow: .4};
function atmOf(pos) {
  const d = viewData || {}, N = jrN(), s = pos >= 0 && pos < N ? d.scenes[pos] : null;
  const own = s && MOOD_ATMOS[s.atmos] ? [s.atmos] : null;
  const L = own || moodList(d.atmos).filter(k => MOOD_ATMOS[k]);
  return L.length ? L : [];
}
{
  const p0 = jrPalette;
  jrPalette = function (pos) {
    const out = p0.apply(this, arguments), A = atmOf(pos); if (!A.length || !out?.pal) return out;
    const first = MOOD_ATMOS[A[0]].c, last = MOOD_ATMOS[A[A.length - 1]].c, pal = {...out.pal};
    const tgt = {sky1: first[0], sky2: last[2], far: first[1], mid: last[1], near: first[0], glow: last[2]};
    for (const k of Object.keys(ATM_STRENGTH)) if (/^#[0-9a-f]{6}$/i.test(pal[k] || '')) pal[k] = jrMix(pal[k], tgt[k], ATM_STRENGTH[k]);
    return {...out, pal};
  };
  /* A chapter's own atmosphere also changes the light overlays. */
  const s0 = jrSetWorld;
  jrSetWorld = function (pos) {
    s0.apply(this, arguments);
    const root = document.querySelector('#jr'); if (!root || BK.active) return;
    const A = atmOf(pos), key = A.join(','); if (root.dataset.atm === key) return; root.dataset.atm = key;
    root.querySelectorAll('.mo-atm').forEach(e => e.remove());
    root.querySelector('.jr-vignette')?.insertAdjacentHTML('beforebegin', A.map(k => `<div class="bk-atm bk-atm-${k} mo-atm" aria-hidden="true"></div>`).join(''));
    root.classList.toggle('atm-sepia-on', A.includes('sepia'));
  };
}

/* ---------- Ambient sound ---------- */
const AMB_TYPES = {rain: 'Soft rain', fire: 'Crackling fire', waves: 'Waves', night: 'Night crickets', wind: 'Gentle wind'};
const AMB_BY_WORLD = {book: 'fire', day: 'wind', seasons: 'wind', stars: 'night', seaside: 'waves', lofi: 'rain'};
const AMB = {ctx: null, out: null, nodes: [], timers: [], on: null, muted: false};
function ambChoice(d) { const a = d?.ambient || 'auto'; if (a === 'off') return null; return AMB_TYPES[a] ? a : AMB_BY_WORLD[worldOf(d)] || null; }
function ambNoise(ctx, kind = 'pink') {
  const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), x = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + .02 * w) / 1.02; x[i] = last * 3.5; }
    else { b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048; x[i] = (b0 + b1 + b2 + w * .1) * .55; } }
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s;
}
function ambStart(type, vol = .3) {
  ambStop(); if (!type) return;
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = AMB.ctx = new C(), out = AMB.out = ctx.createGain(); ctx.resume?.().catch(() => {}); out.gain.value = 0; out.connect(ctx.destination);
    out.gain.linearRampToValueAtTime(AMB.muted ? 0 : ambLevel(vol), ctx.currentTime + 2.5);
    const keep = (...n) => AMB.nodes.push(...n), every = (fn, a, b) => { const t = () => { fn(); AMB.timers.push(setTimeout(t, a + Math.random() * (b - a))); }; t(); };
    if (type === 'rain') { const n = ambNoise(ctx), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .5; const g = ctx.createGain(); g.gain.value = 1.5; n.connect(f).connect(g).connect(out); n.start(); keep(n, f, g);
      const h = ambNoise(ctx), hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 5000; const hg = ctx.createGain(); hg.gain.value = .25; h.connect(hf).connect(hg).connect(out); h.start(); keep(h, hf, hg); }
    else if (type === 'fire') { const n = ambNoise(ctx, 'brown'), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; const g = ctx.createGain(); g.gain.value = 1.3; n.connect(f).connect(g).connect(out); n.start(); keep(n, f, g);
      every(() => { if (!AMB.ctx) return; const t = ctx.currentTime, b = ctx.createBufferSource(), len = ctx.sampleRate * .03, buf = ctx.createBuffer(1, len, ctx.sampleRate), x = buf.getChannelData(0); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); b.buffer = buf; const bf = ctx.createBiquadFilter(); bf.type = 'highpass'; bf.frequency.value = 1500 + Math.random() * 2500; const bg = ctx.createGain(); bg.gain.value = .25 + Math.random() * .5; b.connect(bf).connect(bg).connect(out); b.start(t); }, 60, 520); }
    else if (type === 'waves') { const n = ambNoise(ctx), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = ctx.createGain(); g.gain.value = .45; n.connect(f).connect(g).connect(out); n.start(); keep(n, f, g);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .09; lg.gain.value = .75; lfo.connect(lg).connect(g.gain); lfo.start(); keep(lfo, lg);
      const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = .09; lg2.gain.value = 500; lfo2.connect(lg2).connect(f.frequency); lfo2.start(); keep(lfo2, lg2); }
    else if (type === 'wind') { const n = ambNoise(ctx), f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 1.2; const g = ctx.createGain(); g.gain.value = 1.6; n.connect(f).connect(g).connect(out); n.start(); keep(n, f, g);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .06; lg.gain.value = 300; lfo.connect(lg).connect(f.frequency); lfo.start(); keep(lfo, lg); }
    else if (type === 'night') { const n = ambNoise(ctx), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; const g = ctx.createGain(); g.gain.value = .12; n.connect(f).connect(g).connect(out); n.start(); keep(n, f, g);
      every(() => { if (!AMB.ctx) return; const t0 = ctx.currentTime, fr = 4200 + Math.random() * 600, pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.value = Math.random() * 1.6 - .8; pan.connect(out); }
        for (let k = 0; k < 3; k++) { const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = fr; og.gain.value = 0; const t = t0 + k * .09; og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.05, t + .01); og.gain.linearRampToValueAtTime(0, t + .05); o.connect(og).connect(pan || out); o.start(t); o.stop(t + .07); } }, 500, 1600); }
    AMB.on = type;
  } catch (e) { ambStop(); }
}
function ambStop() {
  AMB.timers.forEach(clearTimeout); AMB.timers = [];
  AMB.nodes.forEach(n => { try { n.stop?.(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); AMB.nodes = [];
  try { AMB.ctx?.close(); } catch (e) {} AMB.ctx = null; AMB.out = null; AMB.on = null;
}
/* Ambience sits well under the words and the song: about 40% of the slider
   value on its own, and a little lower again while a song is playing. */
function ambLevel(vol) { const v = Number(vol ?? .5) * .4; return typeof musicActive === 'function' && musicActive() ? v * .6 : v; }
function ambMute(m) { AMB.muted = m; if (AMB.out && AMB.ctx) AMB.out.gain.linearRampToValueAtTime(m ? 0 : ambLevel(viewData?.ambientVol ?? .5), AMB.ctx.currentTime + .4); }
function ambDuck() { if (AMB.out && AMB.ctx && !AMB.muted) { const t = AMB.ctx.currentTime; AMB.out.gain.cancelScheduledValues(t); AMB.out.gain.setValueAtTime(AMB.out.gain.value, t); AMB.out.gain.linearRampToValueAtTime(ambLevel(viewData?.ambientVol ?? .5), t + 1.2); } }
{
  const s0 = startMusic; startMusic = function () { const r = s0.apply(this, arguments); if (!AMB.on && viewData && document.querySelector('#jr')) ambStart(ambChoice(viewData), viewData.ambientVol ?? .5); return r; };
  const s1 = stopMusic; stopMusic = function () { ambStop(); return s1.apply(this, arguments); };
  const t0 = toggleMusic; toggleMusic = function () { const r = t0.apply(this, arguments); ambMute(!!musicMuted); return r; };
  /* A sound button even when there's no song, so the ambience can be muted. */
  const j0 = jrTop; jrTop = function (pos) { j0.apply(this, arguments); const r = document.querySelector('.jr-top-r'); if (r && !viewData?.music && ambChoice(viewData) && pos >= -1 && !r.querySelector('.amb-btn')) r.insertAdjacentHTML('beforeend', `<button class="jr-btn ghost small amb-btn" onclick="ambMute(!AMB.muted);this.textContent=AMB.muted?'🔇':'🔊';this.setAttribute('aria-pressed',AMB.muted)" aria-label="Sound" aria-pressed="${AMB.muted}">${AMB.muted ? '🔇' : '🔊'}</button>`); };
}

/* Phones can start sound paused; the next touch anywhere wakes it up. */
['pointerdown', 'touchend', 'keydown'].forEach(ev => addEventListener(ev, () => {
  for (const c of [typeof audioCtx !== 'undefined' ? audioCtx : null, AMB.ctx]) if (c && c.state === 'suspended') c.resume?.().catch(() => {});
}, {passive: true}));
;
/* ################################################################
   v18 · Real wax
   One generator draws every wax seal on the site: an uneven, hand-
   pressed rim with a couple of drips, a pressed-in ring where the stamp
   went in, a raised embossed emblem, soft gloss on the high points and a
   shadow beneath. Each seal gets its own shape from a seed, so no two
   letters look stamped by a machine. Gradients only (no live filters),
   so it stays light on phones.
   ################################################################ */
const DL_WAX = {cache: new Map()};
function dlRand(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; s = s || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function dlWaxPath(seed, R = 38.5, cx = 50, cy = 50) {
  const rnd = dlRand(seed), N = 40, pts = [];
  const drips = [0, 1, 2].map(() => ({a: rnd() * Math.PI * 2, w: .16 + rnd() * .2, h: .035 + rnd() * .075})).slice(0, 2 + (rnd() > .6 ? 1 : 0));
  const wob = [rnd() * 6, rnd() * 6, rnd() * 6];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    let r = R * (1 + .028 * Math.sin(a * 3 + wob[0]) + .02 * Math.sin(a * 5 + wob[1]) + .012 * Math.sin(a * 9 + wob[2]));
    for (const d of drips) { const da = Math.atan2(Math.sin(a - d.a), Math.cos(a - d.a)); r += R * d.h * Math.exp(-(da * da) / (2 * d.w * d.w * .25)); }
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  /* smooth closed curve through the points (Catmull-Rom → Bézier) */
  let p = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
    p += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return p + 'Z';
}
const dlEsc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
/* colors: [light, base, dark]; mark: a short emblem (✳, ♥, an initial…). */
function dlWaxSVG({colors = ['#c0566a', '#8c2d3e', '#5e1726'], mark = '', seed = 'dearloom', shadow = true, cls = ''} = {}) {
  const key = colors.join() + '|' + mark + '|' + seed + '|' + shadow + cls; if (DL_WAX.cache.has(key)) return DL_WAX.cache.get(key);
  const [l, b, d] = colors, id = 'w' + Math.abs([...key].reduce((h, c) => (h * 33 + c.charCodeAt(0)) | 0, 7)).toString(36);
  const rim = dlWaxPath(seed), rnd = dlRand(seed + 'x'), tilt = (rnd() * 24 - 12).toFixed(1);
  const serif = /^[A-Za-z]$/.test(mark), fs = serif ? 30 : 26;
  const svg = `<svg class="dl-wax ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs>
<radialGradient id="${id}b" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="${l}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>
<radialGradient id="${id}p" cx="58%" cy="62%" r="70%"><stop offset="0" stop-color="${b}"/><stop offset=".75" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>
<linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>
<linearGradient id="${id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<radialGradient id="${id}g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}s" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
${shadow ? `<ellipse cx="53" cy="57" rx="45" ry="43" fill="url(#${id}s)"/>` : ''}
<path d="${rim}" fill="url(#${id}b)"/>
<path d="${rim}" fill="none" stroke="url(#${id}e)" stroke-width="2.6"/>
<g transform="rotate(${tilt} 50 50)">
<circle cx="50" cy="50" r="27.5" fill="url(#${id}p)"/>
<circle cx="50" cy="50" r="27.5" fill="none" stroke="url(#${id}r)" stroke-width="3.2"/>
<circle cx="50" cy="50" r="23.6" fill="none" stroke="${d}" stroke-opacity=".35" stroke-width=".7" stroke-dasharray="1.2 2.1"/>
${mark ? `<g font-family="${serif ? "'Pinyon Script','Fraunces',Georgia,serif" : "'Fraunces',Georgia,serif"}" font-size="${fs}" text-anchor="middle" dominant-baseline="central">
<text x="50.8" y="51.8" fill="#000" fill-opacity=".5">${dlEsc(mark)}</text><text x="49.3" y="49.2" fill="#fff" fill-opacity=".45">${dlEsc(mark)}</text><text x="50" y="50.4" fill="${b}">${dlEsc(mark)}</text></g>` : ''}
</g>
<ellipse cx="36" cy="30" rx="11" ry="5.5" transform="rotate(-32 36 30)" fill="url(#${id}g)" opacity=".75"/>
<ellipse cx="70" cy="74" rx="5" ry="2.2" transform="rotate(-38 70 74)" fill="url(#${id}g)" opacity=".35"/>
</svg>`;
  DL_WAX.cache.set(key, svg); return svg;
}
/* The same wax as a CSS background (for small places like tabs and buttons). */
function dlWaxURL(opts) { return `url("data:image/svg+xml,${encodeURIComponent(dlWaxSVG({...opts, mark: ''}).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")`; }
/* The reader's seal: real wax in both halves, a crack along the break line. */
const DL_CRACK = '52,0 46,18 56,34 45,52 55,70 47,86 52,100';
{ const e0 = lookEnvelope; lookEnvelope = function (root, d) {
  e0.apply(this, arguments); if (!root) return;
  const L = lookOf(d), S = LOOK_SEALS[L.seal], seed = (d && (d._sid || d.title || d.to)) || 'seal';
  root.querySelectorAll('.jr-seal, .bk-seal').forEach(seal => {
    const svg = dlWaxSVG({colors: S, mark: L.mark, seed});
    seal.querySelectorAll('.h').forEach(h => { h.innerHTML = svg; });
    seal.classList.add('dl-real');
    if (!seal.querySelector('.dl-crack')) seal.insertAdjacentHTML('beforeend', `<svg class="dl-crack" viewBox="0 0 100 100" aria-hidden="true"><polyline points="${DL_CRACK}"/></svg>`);
  });
}; }
;
/* ################################################################
   v18 · Hands-on openings
   Ribbon: the bow follows your finger (no lag), the bands and loops
   strain as you pull, and past ~100px the knot slips loose. Let go early
   and it springs back; a quick tap still unties it. (Before, a 0.3s
   animation made the bow trail behind the finger, so pulls read as taps.)
   Seal: press and hold, and a crack runs across the wax as the seal sinks
   a little; it breaks when the crack completes or when you let go. A
   quick tap still opens it straight away.
   ################################################################ */
bkRibbonBind = function () {
  const bow = document.querySelector('.bk-bow'), gift = document.querySelector('.bk-gift'); if (!bow || bow.dataset.bound) return; bow.dataset.bound = 1;
  let sx = 0, sy = 0, t0 = 0, moved = 0, down = false, felt = false;
  const set = p => gift.style.setProperty('--pull', p.toFixed(3));
  bow.addEventListener('pointerdown', e => { if (gift.classList.contains('untied')) return; down = true; felt = false; moved = 0; sx = e.clientX; sy = e.clientY; t0 = performance.now(); bow.setPointerCapture(e.pointerId); bow.classList.add('dragging'); gift.classList.add('pulling'); bkStartMusicOnce(); });
  bow.addEventListener('pointermove', e => {
    if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; moved = Math.hypot(dx, dy);
    const k = 1 - Math.min(.45, moved / 600), lim = 150, f = Math.min(1, lim / Math.max(1, moved)) * k; /* a little resistance, more as you pull */
    bow.style.translate = `calc(-50% + ${(dx * f).toFixed(1)}px) calc(-50% + ${(dy * f).toFixed(1)}px)`;
    const p = Math.min(1, moved / 100); set(p);
    if (p >= 1 && !felt) { felt = true; try { navigator.vibrate?.(12); } catch (x) {} }
  });
  const end = cancelled => {
    if (!down) return; down = false; bow.classList.remove('dragging'); gift.classList.remove('pulling');
    const tap = moved < 10 && performance.now() - t0 < 320;
    if (!cancelled && (moved >= 100 || tap)) { bkUntie(); return; }
    bow.style.translate = ''; set(0);
  };
  bow.addEventListener('pointerup', () => end(false)); bow.addEventListener('pointercancel', () => end(true));
  bow.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bkUntie(); } });
};
/* Press and hold the reader's seal. */
document.addEventListener('pointerdown', e => {
  const seal = e.target.closest('.jr-seal.dl-real'); if (!seal || seal.disabled || seal.classList.contains('broken')) return;
  const t0 = performance.now(); seal.classList.add('pressing');
  const done = () => { clearTimeout(seal._hold); seal.classList.remove('pressing'); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', cancel, true); };
  const up = () => { done(); if (performance.now() - t0 > 40) jrOpen(); };
  const cancel = () => { done(); };
  seal._hold = setTimeout(() => { done(); try { navigator.vibrate?.(14); } catch (x) {} jrOpen(); }, 720);
  addEventListener('pointerup', up, true); addEventListener('pointercancel', cancel, true);
}, true);
;
/* ################################################################
   v18 · Urdu, right to left, and how the reader sees words appear
   Every paragraph decides its own direction from its first letter
   (dir="auto"), so English, Urdu (Nastaliq) and Roman Urdu can sit in
   the same letter. The font files already switch to Nastaliq for Urdu.
   The reader chooses how words arrive: written in ink, a soft fade,
   or all at once. It's remembered on their device.
   ################################################################ */
const DL_DIR_SEL = '.jr-paper :is(p,li,h1,h2,h3,blockquote,figcaption,.jr-title,.jr-text),.dk-rt :is(p,li,h1,h2,h3,blockquote,div),.dk-rt,.dk-pv :is(p,li,h1,h2,h3,blockquote),.dk-field input,.dk-field textarea,.lk-sign,.jr-sign';
function dlDirAll(root) { (root.querySelectorAll ? root : document).querySelectorAll(DL_DIR_SEL).forEach(e => { if (!e.hasAttribute('dir')) e.setAttribute('dir', 'auto'); }); }
{ let q = 0; new MutationObserver(() => { if (q) return; q = requestAnimationFrame(() => { q = 0; dlDirAll(document); }); }).observe(document.documentElement, {childList: true, subtree: true}); }
const DL_WORDS = [['ink', 'Ink', 'Words are written in, one by one'], ['fade', 'Fade', 'Each page fades in softly'], ['instant', 'Instant', 'Words appear all at once']];
function dlWords() { try { return localStorage.getItem('dlWords') || 'ink'; } catch (e) { return 'ink'; } }
function dlWordsApply() { document.documentElement.dataset.words = dlWords(); }
dlWordsApply();
function dlWordsNext() {
  const i = DL_WORDS.findIndex(w => w[0] === dlWords()), n = DL_WORDS[(i + 1) % DL_WORDS.length];
  try { localStorage.setItem('dlWords', n[0]); } catch (e) {} dlWordsApply();
  const b = document.querySelector('.dl-words'); if (b) { b.querySelector('span').textContent = 'Words: ' + n[1]; b.title = n[2]; b.setAttribute('aria-label', 'How words appear: ' + n[1] + '. ' + n[2] + '. Tap to change.'); }
  if (typeof notice === 'function') notice(n[2] + '.');
}
{ const t1 = jrTop; jrTop = function () { t1.apply(this, arguments); const r = document.querySelector('.jr-top-r'); if (r && !r.querySelector('.dl-words')) { const w = DL_WORDS.find(x => x[0] === dlWords()) || DL_WORDS[0];
  r.insertAdjacentHTML('afterbegin', `<button class="jr-btn ghost small dl-words" onclick="dlWordsNext()" title="${w[2]}" aria-label="How words appear: ${w[1]}. ${w[2]}. Tap to change."><b aria-hidden="true">Aa</b><span>Words: ${w[1]}</span></button>`); } }; }
