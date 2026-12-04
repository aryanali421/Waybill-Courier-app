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
      <text x="160" y="196" text-anchor="middle" font-family="'Pinyon Script',cursive" font-size="40" fill="#e8c57d">Letters</text>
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
