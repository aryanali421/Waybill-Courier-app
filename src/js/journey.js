window.dlCalm = window.dlCalm || (() => { try { return localStorage.getItem('unfoldCalm') === '1'; } catch (e) { return false; } });
/* ==================================================================
   Dearloom (v10) · The Journey
   One continuous world the reader travels through: night when the
   envelope arrives, sunrise when the seal breaks, a full day across
   the chapters, and dusk for the final letter.
   Loaded after app.js and replaces the V9 reader.
   ================================================================== */

const JR = {pos: -2, opened: false, busy: false, revealDone: true, timers: [], history: [], seen: new Set(), world: null, fx: null, fxMode: 'fireflies', nightTarget: 1};
const jrReduced = () => (typeof dlCalm === 'function' && dlCalm());
const jrN = () => viewData?.scenes?.length || 0;
function jrLater(fn, ms) { const t = setTimeout(fn, jrReduced() ? 0 : ms); JR.timers.push(t); return t; }
function jrClear() { JR.timers.forEach(clearTimeout); JR.timers = []; }

const JR_DISPLAY = "'Fraunces',Georgia,serif";
const JR_HAND = "'Caveat','Segoe Script','Bradley Hand',cursive";
function jrFont(f) { return f === 'cursive' ? JR_HAND : f === 'sans-serif' ? "system-ui,-apple-system,'Segoe UI',sans-serif" : JR_DISPLAY; }

/* ---------- Light: palettes along the day ---------- */
const JR_PAL = {
  night:   {sky1:'#0b1230', sky2:'#2a2d57', far:'#262d52', mid:'#1a2042', near:'#0c1026', glow:'#f7e6bf', night:1},
  dawn:    {sky1:'#34406f', sky2:'#f1a98f', far:'#7d6f93', mid:'#4f4d72', near:'#24223a', glow:'#ffd9a8', night:.3},
  morning: {sky1:'#7fb4e0', sky2:'#fbe4c8', far:'#a7b6c8', mid:'#7a9884', near:'#38503f', glow:'#fff3d6', night:0},
  golden:  {sky1:'#e7b677', sky2:'#fbe3bd', far:'#c79e7d', mid:'#97775a', near:'#47372b', glow:'#fff0c8', night:0},
  sunset:  {sky1:'#4e3566', sky2:'#f2926a', far:'#9a5b78', mid:'#633a55', near:'#2b1829', glow:'#ffc48a', night:.22},
  dusk:    {sky1:'#120f2c', sky2:'#9b4f72', far:'#43325b', mid:'#2c2245', near:'#130c20', glow:'#ffd6a0', night:.85},
  rose:    {sky1:'#d98aa3', sky2:'#fbd9d6', far:'#c597a8', mid:'#a0697f', near:'#5a3245', glow:'#fff0f0', night:0},
  forest:  {sky1:'#8fb39a', sky2:'#e8efd8', far:'#93ad94', mid:'#58775c', near:'#24382a', glow:'#f6f3d0', night:.05},
  rain:    {sky1:'#5d6d7d', sky2:'#aebdc8', far:'#7d8c99', mid:'#56677a', near:'#27313d', glow:'#e8eef2', night:.2}
};
const JR_ATM = {parchment:'golden', golden:'golden', midnight:'night', rose:'rose', forest:'forest', rain:'rain'};
const JR_ARC = [['dawn',0], ['morning',.32], ['golden',.66], ['sunset',1]];
const jrHex = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16));
function jrMix(a, b, t) { const x = jrHex(a), y = jrHex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function jrBlend(A, B, t) { const o = {}; for (const k in A) o[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * t : jrMix(A[k], B[k], t); return o; }
function jrPageOf(pos) { const d = viewData, N = jrN(); return pos < 0 ? d.openingCanvas : pos >= N ? d.endingCanvas : d.scenes[pos]?.canvas; }
function jrPalette(pos) {
  const N = jrN(), p = jrPageOf(pos); let pal, mode;
  if (pos >= -1 && p?.atmosphere && JR_ATM[p.atmosphere]) {
    const k = JR_ATM[p.atmosphere]; pal = {...JR_PAL[k]}; mode = {night:'fireflies', rose:'petals', rain:'rain'}[k] || 'dust';
  } else if (pos === -2) { pal = {...JR_PAL.night}; mode = 'fireflies'; }
  else if (pos === -1) { pal = {...JR_PAL.dawn}; mode = 'dust'; }
  else if (pos >= N) { pal = {...JR_PAL.dusk}; mode = 'fireflies'; }
  else {
    const u = .18 + .82 * (N === 1 ? .5 : pos / (N - 1));
    let j = 0; while (j < JR_ARC.length - 2 && u > JR_ARC[j + 1][1]) j++;
    const [a, ua] = JR_ARC[j], [b, ub] = JR_ARC[j + 1];
    pal = jrBlend(JR_PAL[a], JR_PAL[b], Math.min(1, Math.max(0, (u - ua) / (ub - ua))));
    mode = u > .8 ? 'petals' : 'dust';
  }
  if (pos >= -1 && /^#[0-9a-f]{6}$/i.test(p?.tint || '')) pal.sky2 = p.tint;
  if (p?.particles === false) mode = 'none';
  return {pal, mode};
}

/* ---------- The world: procedural parallax landscape ---------- */
function jrSeed(s) { let h = 2166136261; for (const c of String(s || 'unfold')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function jrRng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const r1 = v => Math.round(v * 10) / 10;
function jrRidge(width, h, gap, lo, hi, rand) {
  const pts = [];
  for (let x = -gap; x < width + gap * 2; x += gap * (.65 + rand() * .7)) pts.push([x, h * (lo + rand() * (hi - lo))]);
  const mids = []; for (let i = 0; i < pts.length - 1; i++) mids.push([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]);
  let d = `M${r1(mids[0][0])} ${h + 2}L${r1(mids[0][0])} ${r1(mids[0][1])}`;
  for (let i = 1; i < mids.length; i++) d += `Q${r1(pts[i][0])} ${r1(pts[i][1])} ${r1(mids[i][0])} ${r1(mids[i][1])}`;
  d += `L${r1(mids[mids.length - 1][0])} ${h + 2}Z`;
  const yAt = x => {
    for (let i = 1; i < mids.length; i++) {
      const [x0, y0] = mids[i - 1], [x1, y1] = mids[i], [cx, cy] = pts[i];
      if (x >= x0 && x <= x1) {
        let lo = 0, hi = 1, t = .5;
        for (let k = 0; k < 14; k++) { t = (lo + hi) / 2; const xt = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1; if (xt < x) lo = t; else hi = t; }
        return (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      }
    }
    return h * hi;
  };
  return {d, yAt};
}
function jrPeaks(w, h, rand) {
  let d = `M0 ${h + 2}L0 ${r1(h * .6)}`, x = 0;
  while (x < w) { const sx = x + 50 + rand() * 90, sy = h * (.42 + rand() * .14), px = sx + 50 + rand() * 90, py = h * (.26 + rand() * .22), tx = px + 50 + rand() * 90, ty = py + h * (.08 + rand() * .1), vx = tx + 60 + rand() * 120, vy = h * (.55 + rand() * .2); d += `L${r1(sx)} ${r1(sy)}L${r1(px)} ${r1(py)}L${r1(tx)} ${r1(ty)}L${r1(vx)} ${r1(vy)}`; x = vx; }
  return d + `L${r1(x)} ${h + 2}Z`;
}
const jrPine = (x, y, s) => `<path d="M${r1(x)} ${r1(y - s)}L${r1(x + s * .3)} ${r1(y - s * .45)}H${r1(x + s * .15)}L${r1(x + s * .4)} ${r1(y - s * .06)}H${r1(x + s * .06)}V${r1(y + 3)}H${r1(x - s * .06)}V${r1(y - s * .06)}H${r1(x - s * .4)}L${r1(x - s * .15)} ${r1(y - s * .45)}H${r1(x - s * .3)}Z"/>`;
const jrRound = (x, y, s) => `<circle cx="${r1(x)}" cy="${r1(y - s * .62)}" r="${r1(s * .36)}"/><circle cx="${r1(x - s * .2)}" cy="${r1(y - s * .45)}" r="${r1(s * .24)}"/><circle cx="${r1(x + s * .21)}" cy="${r1(y - s * .47)}" r="${r1(s * .26)}"/><rect x="${r1(x - s * .045)}" y="${r1(y - s * .35)}" width="${r1(s * .09)}" height="${r1(s * .38)}"/>`;

function jrLayerArt(name, c, W, step, N, rand) {
  const {w, h} = c;
  if (name === 'far') return `<path class="haze" d="${jrRidge(w, h, 150, .02, .36, rand).d}"/><path d="${jrPeaks(w, h, rand)}"/>`;
  if (name === 'mid') {
    const r = jrRidge(w, h, 210, .3, .6, rand);
    let s = `<defs><radialGradient id="jrGlow"><stop offset="0" style="stop-color:var(--glow);stop-opacity:.95"/><stop offset=".35" style="stop-color:var(--glow);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient></defs><path d="${r.d}"/>`;
    let trail = ''; for (let x = 0; x < w; x += 12) trail += (x ? 'L' : 'M') + r1(x) + ' ' + r1(r.yAt(x) + h * .2 + Math.sin(x / 260) * h * .05);
    s += `<path class="trail" d="${trail}"/>`;
    for (let x = 10; x < w; x += 40 + rand() * 120) if (rand() < .55) { const sz = 16 + rand() * 26, y = r.yAt(x) + 3; s += rand() < .6 ? jrPine(x, y, sz) : jrRound(x, y, sz); }
    // A lantern for every stop on the journey; each one lights when you reach it.
    const off = Math.min(W * .34, 470);
    for (let st = 0; st <= N + 1; st++) {
      const x = W / 2 + st * step * c.f + off, y = r.yAt(x) + 2;
      s += `<g class="jr-lamp" data-s="${st}"><circle class="glow" fill="url(#jrGlow)" cx="${r1(x)}" cy="${r1(y - 41)}" r="34"/><rect class="post" x="${r1(x - 1.3)}" y="${r1(y - 36)}" width="2.6" height="38"/><rect class="bulb" x="${r1(x - 5)}" y="${r1(y - 47)}" width="10" height="12" rx="2.5"/><path class="post" d="M${r1(x - 7)} ${r1(y - 47)}h14l-7 -6z"/></g>`;
    }
    return s;
  }
  const r = jrRidge(w, h, 120, .35, .72, rand);
  let s = `<path d="${r.d}"/>`;
  for (let x = 0; x < w; x += 14 + rand() * 30) { const y = r.yAt(x) + 2, g = 6 + rand() * 12; s += `<path d="M${r1(x - 3)} ${r1(y)}l-2 ${r1(-g)}l4 ${r1(g * .7)}l2 ${r1(-g * 1.25)}l2 ${r1(g * 1.25)}l4 ${r1(-g * .8)}l-2 ${r1(g * .85)}z"/>`; }
  for (let x = 200 + rand() * 300; x < w; x += 500 + rand() * 700) { const y = r.yAt(x) + 6, sz = 70 + rand() * 80; s += rand() < .5 ? jrPine(x, y, sz) : jrRound(x, y, sz); }
  return s;
}
function jrBuildWorld() {
  const root = document.querySelector('#jr'); if (!root || !viewData) return;
  const W = innerWidth, H = innerHeight, N = jrN(), step = Math.max(W * .8, 520), rand = jrRng(jrSeed(viewData.title));
  const L = {far: {f: .16, h: Math.round(H * .5)}, mid: {f: .42, h: Math.round(H * .36)}, near: {f: 1, h: Math.round(H * .2)}};
  for (const [name, c] of Object.entries(L)) {
    c.w = Math.ceil(W + step * (N + 1) * c.f + 80);
    const el = root.querySelector('.jr-layer.' + name);
    el.style.width = c.w + 'px'; el.style.height = c.h + 'px';
    el.innerHTML = `<svg width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}" aria-hidden="true" focusable="false">${jrLayerArt(name, c, W, step, N, rand)}</svg>`;
  }
  JR.world = {W, H, step, L};
}
function jrSetWorld(pos, instant) {
  const root = document.querySelector('#jr'), w = JR.world; if (!root || !w) return;
  const N = jrN(), stage = pos < 0 ? 0 : Math.min(pos, N) + 1;
  root.classList.toggle('jr-instant', !!instant);
  const {pal, mode} = jrPalette(pos);
  for (const k of ['sky1', 'sky2', 'far', 'mid', 'near', 'glow']) root.style.setProperty('--' + k, pal[k]);
  root.style.setProperty('--night', pal.night.toFixed(3));
  JR.fxMode = mode; JR.nightTarget = pal.night;
  for (const [name, c] of Object.entries(w.L)) root.querySelector('.jr-layer.' + name).style.transform = `translate3d(${-Math.round(stage * w.step * c.f)}px,0,0)`;
  let ox, oy, moon = false;
  if (pos === -2) { ox = 76; oy = 17; moon = true; }
  else if (pos === -1) { ox = 17; oy = 57; }
  else if (pos >= N) { ox = 84; oy = 60; }
  else { const u = N === 1 ? .5 : pos / (N - 1); ox = 20 + 60 * u; oy = 46 - 32 * Math.sin(Math.PI * (.2 + .6 * u)); }
  if (pos >= 0 && pos < N && pal.night > .6) moon = true;
  const orb = root.querySelector('.jr-sun'); orb.style.left = ox + '%'; orb.style.top = oy + '%'; orb.classList.toggle('moon', moon);
  root.querySelectorAll('.jr-lamp').forEach(l => l.classList.toggle('lit', JR.seen.has(+l.dataset.s - 1)));
  if (instant) { void root.offsetWidth; requestAnimationFrame(() => root.classList.remove('jr-instant')); }
}
function jrPlane(dir) {
  const p = document.querySelector('.jr-plane'); if (!p || jrReduced() || !p.animate) return;
  const W = innerWidth, H = innerHeight;
  const path = [[-.1, .64, -14, .5, 0], [.26, .42, -9, .95, 1], [.62, .3, -5, 1, 1], [1.1, .12, -20, .6, 0]];
  const frames = path.map(([x, y, r, s, o], i) => {
    const X = dir > 0 ? x : 1 - x, R = dir > 0 ? r : -r, S = dir > 0 ? s : -s;
    return {transform: `translate(${X * W}px,${y * H}px) rotate(${R}deg) scale(${S},${s})`, opacity: o, offset: [0, .3, .62, 1][i]};
  });
  p.animate(frames, {duration: 2400, easing: 'cubic-bezier(.45,.05,.35,1)'});
}

/* ---------- Living light: stars, fireflies, dust, petals, rain ---------- */
function jrFxStart() {
  const sc = document.querySelector('.jr-stars'), fc = document.querySelector('.jr-fx'); if (!sc || !fc) return;
  JR.fx = {sc, fc, sx: sc.getContext('2d'), cx: fc.getContext('2d'), stars: [], motes: [], old: null, mode: null, fade: 1, night: JR.nightTarget, bursts: [], shoot: null, t0: performance.now(), last: performance.now()};
  jrFxSize(); requestAnimationFrame(jrFxLoop);
}
function jrFxSize() {
  const F = JR.fx; if (!F) return;
  const dpr = Math.min(matchMedia('(pointer: coarse)').matches ? 1 : 1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  for (const cv of [F.sc, F.fc]) { cv.width = W * dpr; cv.height = H * dpr; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  F.W = W; F.H = H;
  const r = jrRng(7); F.stars = Array.from({length: Math.round(W * H / 6500)}, () => ({x: r() * W, y: r() * H * .7, s: .35 + r() * 1.2, p: r() * 6.28, v: .6 + r() * 1.6}));
  F.motes = jrMotes(F.mode, W, H);
}
function jrMotes(mode, W, H) {
  const k = Math.min(1.6, Math.max(.5, W * H / 1.3e6)), R = Math.random, n = {dust: 46, fireflies: 32, petals: 26, rain: 160}[mode] || 0;
  return Array.from({length: Math.round(n * k)}, () => ({x: R() * W, y: mode === 'fireflies' ? H * (.35 + R() * .6) : R() * H, r: R(), a: R() * 6.28, v: R()}));
}
function jrDrawMotes(c, mode, m, alpha, t, dt, W, H, still) {
  if (!m.length || alpha <= 0) return; const mv = still ? 0 : dt;
  for (const p of m) {
    if (mode === 'dust') {
      p.y -= (.12 + p.v * .25) * mv; p.x += Math.sin(t * .4 + p.a) * .15 * mv; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
      c.globalAlpha = alpha * (.15 + .35 * p.r); c.fillStyle = '#fff3d8'; c.beginPath(); c.arc(p.x, p.y, .6 + p.r * 1.4, 0, 6.283); c.fill();
    } else if (mode === 'fireflies') {
      p.a += (Math.random() - .5) * .15 * mv; p.x += Math.cos(p.a) * .35 * mv; p.y += Math.sin(p.a) * .25 * mv;
      if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < H * .3) p.a = Math.PI / 2; if (p.y > H + 10) p.y = H * .35;
      const glow = (.3 + .7 * Math.max(0, Math.sin(t * (1 + p.v) + p.r * 9))) * alpha;
      c.globalAlpha = Math.max(0, Math.min(1, glow)); c.drawImage(fxGlow('jrff', 8, 'rgba(255,232,150,1)', 'rgba(255,210,120,0)'), p.x - 8, p.y - 8);
    } else if (mode === 'petals') {
      p.y += (.35 + p.v * .45) * mv; p.x += (.25 + Math.sin(t + p.a) * .45) * mv; p.a += .01 * mv;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.x > W + 10) p.x = -10;
      c.globalAlpha = alpha * .75; c.fillStyle = p.r > .5 ? '#ffd3dc' : '#ffe9ef'; c.beginPath(); c.ellipse(p.x, p.y, 3.6 + p.r * 2, 1.9 + p.r, p.a * 2, 0, 6.283); c.fill();
    } else if (mode === 'rain') {
      p.y += (9 + p.v * 5) * mv; p.x -= 1.6 * mv; if (p.y > H) { p.y = -20; p.x = Math.random() * W * 1.1; }
      c.globalAlpha = alpha * .3; c.strokeStyle = '#dfe8f0'; c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 2.5, p.y - 16 - p.r * 8); c.stroke();
    }
  }
  c.globalAlpha = 1;
}
function jrFxLoop(now) {
  const F = JR.fx; if (!F || !F.fc.isConnected) { if (JR.fx === F) JR.fx = null; return; }
  requestAnimationFrame(jrFxLoop);
  const dt = Math.min(3, (now - F.last) / 16.67); F.last = now;
  const t = (now - F.t0) / 1000, W = F.W, H = F.H, still = jrReduced();
  F.night += (JR.nightTarget - F.night) * Math.min(1, .02 * dt);
  if (JR.fxMode !== F.mode) { F.old = {mode: F.mode, motes: F.motes, alpha: F.fade}; F.mode = JR.fxMode; F.motes = jrMotes(F.mode, W, H); F.fade = 0; }
  F.fade = Math.min(1, F.fade + .012 * dt); if (F.old && (F.old.alpha -= .012 * dt) <= 0) F.old = null;
  const s = F.sx; F.odd = !F.odd;
  if (F.odd || still) {} else { s.clearRect(0, 0, W, H); }
  if (F.night > .03 && !F.odd) {
    s.fillStyle = '#fff8e6';
    for (const st of F.stars) { const tw = still ? .8 : .55 + .45 * Math.sin(t * st.v + st.p); s.globalAlpha = Math.max(0, F.night * tw * (1 - st.y / (H * .78))); s.beginPath(); s.arc(st.x, st.y, st.s, 0, 6.283); s.fill(); }
    if (!still && F.night > .55) {
      if (!F.shoot && Math.random() < .002 * dt) F.shoot = {x: W * (.15 + Math.random() * .6), y: H * (.04 + Math.random() * .2), life: 0};
      if (F.shoot) {
        const sh = F.shoot; sh.life += dt; const p = sh.life / 45, x = sh.x + p * W * .22, y = sh.y + p * H * .1;
        const g = s.createLinearGradient(x, y, x - 90, y - 40); g.addColorStop(0, `rgba(255,250,235,${F.night * (1 - p)})`); g.addColorStop(1, 'rgba(255,250,235,0)');
        s.globalAlpha = 1; s.strokeStyle = g; s.lineWidth = 1.4; s.beginPath(); s.moveTo(x, y); s.lineTo(x - 90, y - 40); s.stroke(); if (p >= 1) F.shoot = null;
      }
    }
  }
  s.globalAlpha = 1;
  const c = F.cx; c.clearRect(0, 0, W, H);
  if (F.old) jrDrawMotes(c, F.old.mode, F.old.motes, F.old.alpha, t, dt, W, H, still);
  jrDrawMotes(c, F.mode, F.motes, F.fade, t, dt, W, H, still);
  for (let i = F.bursts.length - 1; i >= 0; i--) {
    const b = F.bursts[i]; b.life -= dt; if (b.life <= 0) { F.bursts.splice(i, 1); continue; }
    b.vy += b.g * dt; b.vx *= Math.pow(.985, dt); b.x += b.vx * dt; b.y += b.vy * dt;
    c.globalAlpha = Math.min(1, b.life / 30); c.fillStyle = b.col; c.beginPath();
    if (b.petal) { b.rot += b.vr * dt; c.ellipse(b.x, b.y, b.r * 1.9, b.r, b.rot, 0, 6.283); } else c.arc(b.x, b.y, b.r, 0, 6.283);
    c.fill();
  }
  c.globalAlpha = 1;
}
function jrBurst(x, y, n, kind) {
  const F = JR.fx; if (!F || jrReduced()) return;
  const seal = kind === 'seal', cols = seal ? ['#ffe3b0', '#fff6e0', '#c4485a', '#f7c873'] : ['#ffd6a0', '#fff3dc', '#ffc2cf', '#f5b8c8'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = seal ? 1.5 + Math.random() * 4 : 1 + Math.random() * 3.2;
    F.bursts.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (seal ? 1.5 : 2.2), g: seal ? .06 : .025, r: 1 + Math.random() * 2.2, col: cols[i % cols.length], life: 50 + Math.random() * 70, petal: !seal && i % 2 === 0, rot: a, vr: (Math.random() - .5) * .2});
  }
}

/* ---------- Text that writes itself ---------- */
function jrInk(text, c) {
  return String(text ?? '').split(/(\s+)/).map(part => !part || /^\s+$/.test(part) ? esc(part) : `<span class="w" style="--i:${c.i++}">${esc(part)}</span>`).join('');
}
const jrFlourish = c => `<svg class="jr-flourish rv" style="--i:${c.i += 1}" viewBox="0 0 240 24" aria-hidden="true"><path d="M4 12C40 2 70 22 110 12S170 2 200 12S230 18 236 12"/><circle cx="120" cy="12" r="2.4"/></svg>`;
function jrMedia(s, c) {
  if (!s?.media || !/^data:(image|audio|video)\//.test(s.media)) return '';
  const i = c.i; c.i += 4;
  if (s.kind === 'image') return `<figure class="jr-polaroid rv" style="--i:${i}"><img src="${esc(s.media)}" alt="A memory"></figure>`;
  return `<div class="jr-mediabox rv" style="--i:${i}">${s.kind === 'audio' ? `<audio controls src="${esc(s.media)}"></audio>` : `<video controls playsinline src="${esc(s.media)}"></video>`}</div>`;
}
function jrCanvas(p, c) {
  const n = (v, f) => Number.isFinite(Number(v)) ? Number(v) : f, fontsOk = ['Georgia', 'serif', 'cursive', 'sans-serif', 'monospace'];
  const order = p.items.map((o, i) => [o, i]).sort((a, b) => n(a[0].y, 0) - n(b[0].y, 0));
  let out = '';
  for (const [o, i] of order) {
    if (o.type === 'text' && (!o.text || o.text === 'Click twice to write…')) continue;
    const st = `left:${n(o.x, 0)}%;top:${n(o.y, 0)}%;width:${n(o.w, 20)}%;height:${n(o.h, 20)}%;transform:rotate(${n(o.angle, 0)}deg);z-index:${i + 1};font-size:${n(o.size, 22) / 6.4}cqw;color:${safeColor(o.color)};font-family:${fontsOk.includes(o.font) ? o.font : 'Georgia'}`;
    if (o.type === 'image') { if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(o.src || '')) out += `<div class="jr-obj" style="${st}"><div class="rv jr-drop" style="--i:${c.i += 2}"><img src="${esc(o.src)}" alt="Scrapbook photo"></div></div>`; }
    else if (o.type === 'sticker') out += `<div class="jr-obj jr-sticker" style="${st}">${typeof STK !== 'undefined' && STK[o.art] ? `<span class="rv jr-stamp art" style="--i:${c.i += 1}">${stkSVG(o.art)}</span>` : `<span class="rv jr-stamp" style="--i:${c.i += 1}">${esc(o.text)}</span>`}</div>`;
    else out += `<div class="jr-obj jr-text" style="${st}">${jrInk(o.text, c)}</div>`;
  }
  return `<div class="jr-canvas" style="background-color:${safeColor(p.paper || '#fffaf0')}">${out}</div>`;
}
function jrWordCount(d) {
  const N = d.scenes.length; let t = [];
  const page = (canvas, fields) => { if (canvas?.items) t.push(...canvas.items.filter(o => o.type === 'text').map(o => o.text)); else t.push(...fields); };
  page(d.openingCanvas, [d.title, d.intro]); page(d.endingCanvas, [d.ending]);
  for (let i = 0; i < N; i++) page(d.scenes[i].canvas, [d.scenes[i].title, d.scenes[i].body]);
  return t.join(' ').split(/\s+/).filter(Boolean).length;
}

/* ---------- Shell, top bar and navigation ---------- */
function jrShell(force) {
  document.body.classList.add('reader-mode', 'journey-mode');
  if (!force && app.querySelector('#jr')) return;
  jrClear();
  const clouds = Array.from({length: 5}, (_, i) => `<span style="top:${5 + i * 8 + (i * 37) % 7}%;width:${200 + (i * 97) % 240}px;height:${36 + (i * 31) % 40}px;animation-duration:${120 + i * 40}s;animation-delay:${-i * 47}s"></span>`).join('');
  app.innerHTML = `<i class="journey" hidden></i><div id="jr">
    <div class="jr-sky"></div><canvas class="jr-stars" aria-hidden="true"></canvas>
    <div class="jr-sun" aria-hidden="true"><i></i></div><div class="jr-clouds" aria-hidden="true">${clouds}</div>
    <div class="jr-layer far"></div><div class="jr-layer mid"></div><div class="jr-layer near"></div>
    <canvas class="jr-fx" aria-hidden="true"></canvas>
    <svg class="jr-plane" viewBox="0 0 64 40" aria-hidden="true"><path d="M2 21 62 3 40 37 31 26Z" fill="#fffaf0"/><path d="M31 26 62 3 25 30Z" fill="#e4d3b8"/><path d="M31 26 29 36 36 31Z" fill="#cdb898"/></svg>
    <div class="jr-vignette"></div>
    <header class="jr-top"><div class="jr-top-l"></div><div class="jr-label" aria-live="polite"></div><div class="jr-top-r"></div></header>
    <main id="jr-stage"></main><nav class="jr-nav" hidden aria-label="Journey"></nav>
    <p id="notice" role="status"></p></div>`;
  jrBuildWorld(); jrFxStart();
}
function jrTop(pos) {
  const d = viewData, N = jrN(), l = document.querySelector('.jr-top-l'), c = document.querySelector('.jr-label'), r = document.querySelector('.jr-top-r'); if (!l) return;
  l.innerHTML = readerRoute ? '<span class="jr-brand">dearloom<b>✳</b></span>' : '<button class="jr-btn ghost small" onclick="leaveReader()">← Exit preview</button>';
  c.textContent = pos === -2 ? 'Special delivery' : pos === -1 ? (d.title || 'A letter') : pos >= N ? 'The final letter' : `Chapter ${pos + 1} of ${N}${d.scenes[pos].title ? ' · ' + d.scenes[pos].title : ''}`;
  r.innerHTML = d.music && pos >= -1 ? `<button class="jr-btn ghost small music-toggle" onclick="toggleMusic()" aria-label="${musicMuted ? 'Unmute' : 'Mute'} background music" aria-pressed="${musicMuted}">${musicMuted ? '🔇' : '♫'}</button>` : '';
}
function jrNav(pos) {
  const nav = document.querySelector('.jr-nav'); if (!nav) return;
  const N = jrN(); if (pos < 0) { nav.hidden = true; return; }
  nav.hidden = false;
  let dots = '';
  for (let k = 0; k <= N; k++) {
    const here = k === pos, seen = JR.seen.has(k), reach = !here && (seen || k === pos + 1);
    if (k) dots += `<i class="jr-seg ${seen ? 'done' : ''} ${here ? 'fresh' : ''}"></i>`;
    dots += `<button class="jr-dot ${k === N ? 'heart' : ''} ${here ? 'here' : ''} ${seen ? 'seen' : ''}" ${reach ? `onclick="jrGo(${k})"` : 'disabled'} aria-label="${k === N ? 'Final letter' : 'Chapter ' + (k + 1)}"${here ? ' aria-current="step"' : ''}>${k === N ? '♥' : ''}</button>`;
  }
  const label = pos === N - 1 ? 'The final letter' : 'Continue';
  nav.innerHTML = `<button class="jr-btn ghost round" onclick="jrBack()" aria-label="Previous">←</button><div class="jr-trail">${dots}</div>${pos >= N ? '' : `<button class="jr-btn primary" onclick="jrNext()">${label} <span aria-hidden="true">→</span></button>`}`;
}

/* ---------- Scenes ---------- */
function jrArrival() {
  const d = viewData, N = jrN(), to = d.to || '', mins = Math.max(1, Math.round(jrWordCount(d) / 170 + (N + 2) * .3));
  return `<section class="jr-arrival">
    <p class="jr-kick-out">Special delivery${d.from ? ' · from ' + esc(d.from) : ''}</p>
    <h1 class="jr-hand jr-for">${to ? 'For ' + esc(to) : 'For you'}</h1>
    <div class="jr-env-wrap"><div class="jr-env">
      <div class="jr-env-back"></div>
      <div class="jr-env-letter"><span class="jr-hand">${esc(d.title || 'A letter for you')}</span><i></i><i></i><i></i></div>
      <div class="jr-env-front"><span class="jr-env-to jr-hand">${esc(to || 'with love')}</span></div>
      <div class="jr-env-flap"></div>
      <button class="jr-seal" onclick="jrOpen()" aria-label="Break the seal and open your letter"><span class="h l">✳</span><span class="h r">✳</span></button>
    </div><div class="jr-env-shadow"></div></div>
    <p class="jr-hint">Tap the seal to open</p>
    <p class="jr-meta">${N} chapter${N === 1 ? '' : 's'} · about ${mins} min${d.music ? ' · best with sound' : ''}</p></section>`;
}
function jrReplyBox() {
  return `<form class="jr-reply" onsubmit="event.preventDefault();jrReply(this)"><p class="jr-hand jr-reply-h">Write back</p><textarea id="reply" required maxlength="10000" aria-label="Your reply" placeholder="Dear ${esc(viewData.from || 'you')}…"></textarea><button class="jr-btn primary">Seal &amp; send reply ✉</button></form>`;
}
function jrPaint(pos) {
  jrClear();
  const d = viewData, N = jrN(); pos = Math.max(-2, Math.min(pos, N));
  JR.pos = pos; viewIndex = pos < 0 ? -1 : pos;
  if (pos >= -1) { JR.opened = true; JR.seen.add(pos); }
  const stage = document.querySelector('#jr-stage'); stage.scrollTop = 0;
  jrTop(pos);
  JR.revealDone = pos === -2;
  jrNav(pos);
  if (pos === -2) { stage.innerHTML = jrArrival(); return; }

  const c = {i: 1}, p = jrPageOf(pos), s = pos >= 0 && pos < N ? d.scenes[pos] : null;
  const ink = /^#[0-9a-f]{6}$/i.test(d.ink || '') ? d.ink : '#3a2b26';
  let inner, paper = '#fffaf0', isCanvas = false;
  if (p && Array.isArray(p.items)) { inner = jrCanvas(p, c); paper = safeColor(p.paper || '#fffaf0'); isCanvas = true; }
  else if (pos === -1) inner = `<p class="jr-kicker rv" style="--i:0">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h1 class="jr-title">${jrInk(d.title || 'A letter for you', c)}</h1>${jrFlourish(c)}<div class="jr-body">${rtOr(d.introHtml, d.intro, c)}</div>`;
  else if (pos >= N) inner = `<p class="jr-kicker rv" style="--i:0">The final letter</p><h1 class="jr-title">${jrInk('One last thing…', c)}</h1><div class="jr-body">${rtOr(d.endingHtml, d.ending, c)}</div>${lkEndingMore(d, c)}${sigBlock(d, c, 'jr')}${jrFlourish(c)}`;
  else {
    const L = s.layout || 'text', kick = `<p class="jr-kicker rv" style="--i:0">Chapter ${String(pos + 1).padStart(2, '0')}</p>`;
    if (L === 'quote') inner = `${kick}${s.title ? `<p class="jr-quote-title rv" style="--i:1">${esc(s.title)}</p>` : ''}<blockquote class="jr-quote">${rtOr(s.bodyHtml, s.body, c)}</blockquote>`;
    else if (L === 'collage') {
      const ph = [s.kind === 'image' ? s.media : '', ...(s.photos || [])].filter(x => /^data:image\//.test(x || '')).slice(0, 4);
      inner = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${ph.length ? `<div class="jr-collage n${ph.length}">${ph.map((p, k) => `<figure class="jr-polaroid rv" style="--i:${c.i += 3}"><img src="${esc(p)}" alt="A memory"></figure>`).join('')}</div>` : ''}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`;
    } else inner = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${jrMedia(s, c).replace('jr-polaroid', L === 'photo' ? 'jr-polaroid big' : 'jr-polaroid')}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`;
  }

  if (!isCanvas && typeof stkDecor === 'function') inner += stkDecor(d, pos).map(s => `<div class="jr-decor rv jr-stamp jr-decor-${s.top != null && s.top > 10 ? 'm' : (s.x < 50 ? 'l' : 'r') + (s.top != null ? 't' : 'b')}" style="left:${s.x}%;${s.top != null ? 'top:' + s.top + '%' : 'bottom:' + s.bottom + '%'};width:${s.w}%;aspect-ratio:${STK[s.art].ratio};rotate:${s.rot}deg;--i:${c.i += 3}">${stkSVG(s.art)}</div>`).join('');
  let extras = '';
  if (s?.secret) extras += `<div class="jr-secret"><button class="jr-note" aria-expanded="false" onclick="const o=this.parentElement.classList.toggle('open');this.setAttribute('aria-expanded',o)"><span class="jr-hand">a little secret</span> ✉</button><div class="jr-note-open"><p class="jr-hand">${esc(s.secret)}</p></div></div>`;
  const ch = String(s?.choices || '').split(',').map(Number).filter(n => n >= 1 && n <= N && n !== pos + 1);
  if (ch.length) extras += `<div class="jr-paths"><p class="jr-kick-out">Choose your path</p>${ch.map(n => `<button class="jr-btn" onclick="jrGo(${n - 1})">${esc(d.scenes[n - 1].title || 'Chapter ' + n)} ↗</button>`).join('')}</div>`;
  if (pos === -1) extras += `<button class="jr-btn primary big" onclick="jrNext()">Begin the journey <span aria-hidden="true">→</span></button>`;
  if (pos >= N) extras += `<div class="jr-end-actions"><button class="jr-btn" onclick="jrBack()">← Previous chapter</button><button class="jr-btn" onclick="jrReplay()">↻ Read it again</button><button class="jr-btn" onclick="safeKeep()">⤓ Keep this letter</button>${!readerRoute ? '<button class="jr-btn" onclick="leaveReader()">Back to the studio</button>' : ''}</div>`;

  const step = Math.round(Math.min(60, Math.max(14, 2800 / Math.max(1, c.i))));
  stage.innerHTML = `<div class="jr-scene"><article class="jr-sheet" style="--paper:${paper};--ink:${ink};--font:${jrFont(d.font)};--step:${step}ms"><div class="jr-paper ${isCanvas ? 'is-canvas' : ''} ${d.font === 'cursive' ? 'is-hand' : ''}">${inner}</div><i class="jr-flap top"></i><i class="jr-flap bottom"></i></article><div class="jr-extras">${extras}</div></div>`;
  const sh = stage.querySelector('.jr-sheet');
  sh.addEventListener('click', e => { if (!JR.revealDone && !e.target.closest('button,a,audio,video,textarea')) jrFinishReveal(); });
  if (jrReduced()) { jrFinishReveal(); return; }
  requestAnimationFrame(() => sh.classList.add('in'));
  jrLater(() => sh.classList.add('reveal'), 1650);
  jrLater(jrFinishReveal, 1650 + c.i * step + 1000);
}
function jrFinishReveal() {
  if (JR.revealDone) return; JR.revealDone = true;
  const sc = document.querySelector('.jr-scene'); if (!sc) return;
  sc.querySelector('.jr-sheet')?.classList.add('in', 'reveal', 'done');
  sc.classList.add('ready');
  if (JR.pos === jrN()) document.querySelector('.jr-nav')?.classList.add('away');
  if (JR.pos === jrN() && !jrReduced()) {
    const r = sc.querySelector('.jr-sheet').getBoundingClientRect();
    jrBurst(innerWidth / 2, Math.max(90, r.top + 30), 80, 'love');
    JR.fxMode = 'petals';
  }
}

/* ---------- Moving through the journey ---------- */
function jrOpen() {
  if (JR.busy || JR.pos !== -2) return; JR.busy = true;
  const ar = document.querySelector('.jr-arrival'), env = ar?.querySelector('.jr-env'), seal = ar?.querySelector('.jr-seal');
  startMusic();
  if (seal) { const r = seal.getBoundingClientRect(); jrBurst(r.left + r.width / 2, r.top + r.height / 2, 50, 'seal'); seal.classList.add('broken'); seal.disabled = true; }
  ar?.classList.add('opening');
  jrLater(() => env?.classList.add('open'), 380);
  jrLater(() => env?.classList.add('rise'), 1100);
  jrLater(() => { ar?.classList.add('leaving'); JR.seen.add(-1); jrSetWorld(-1, false); }, 2100);
  jrLater(() => { JR.busy = false; jrPaint(-1); }, 2900);
}
function jrGo(n, push = true) {
  const N = jrN(); if (JR.busy || JR.pos === -2 || n < -1 || n > N || n === JR.pos) return;
  const dir = n > JR.pos ? 1 : -1; if (push) JR.history.push(JR.pos);
  JR.busy = true; jrClear();
  document.querySelector('.jr-scene')?.classList.add(dir > 0 ? 'out-fwd' : 'out-back');
  document.querySelector('.jr-nav')?.classList.add('moving');
  JR.seen.add(n); jrSetWorld(n, false); jrPlane(dir);
  JR.timers.push(setTimeout(() => { JR.busy = false; document.querySelector('.jr-nav')?.classList.remove('moving'); jrPaint(n); }, jrReduced() ? 0 : 950));
}
function jrNext() { if (JR.busy) return; if (JR.pos === -2) return jrOpen(); if (!JR.revealDone) return jrFinishReveal(); if (JR.pos < jrN()) jrGo(JR.pos + 1); }
function jrBack() { if (JR.busy || JR.pos <= -1) return; let n = JR.history.pop(); if (n === undefined || n >= JR.pos) n = JR.pos - 1; jrGo(Math.max(-1, n), false); }
function jrReplay() { preview(viewData, viewId, viewPin); }
async function jrReply(f) {
  const t = f.querySelector('textarea'), b = f.querySelector('button'); if (!t.value.trim()) return;
  b.disabled = true;
  try {
    await api('reply', {id: viewId, pin: viewPin, body: t.value});
    f.classList.add('sent'); jrPlane(1);
    jrLater(() => { f.outerHTML = '<p class="jr-reply-done jr-hand">Your reply is on its way ✉</p>'; }, 950);
  } catch (e) { b.disabled = false; notice(e.message); }
}

/* ---------- Replace the old reader entry points ---------- */
preview = function (d, ident = null, pin = '') {
  stopMusic(); musicMuted = false;
  viewData = structuredClone(d); if (!Array.isArray(viewData.scenes)) viewData.scenes = [];
  viewId = ident; viewPin = pin; viewIndex = -1;
  Object.assign(JR, {mode: 'read', pos: -2, opened: false, busy: false, history: [], seen: new Set(), revealDone: true});
  jrShell(true); renderView();
};
renderView = function () {
  if (!document.querySelector('#jr')) jrShell(true);
  const N = jrN(), pos = viewIndex < 0 ? (JR.opened ? -1 : -2) : Math.min(viewIndex, N);
  if (pos >= 0 && !JR.opened) { JR.opened = true; JR.seen.add(-1); startMusic(); }
  JR.busy = false; if (pos >= -1) JR.seen.add(pos);
  jrSetWorld(pos, true); jrPaint(pos);
};
goReader = n => jrGo(n);
backReader = jrBack;
openGrand = () => jrOpen();
leaveReader = function () { jrClear(); stopMusic(); document.body.classList.remove('reader-mode', 'journey-mode'); studio(); };
openLink = async function (ident, pin = '') {
  document.body.classList.add('reader-mode', 'journey-mode');
  try { preview(await api('open', {id: ident, pin}), ident, pin); }
  catch (e) {
    viewData = {...blank(), title: 'sealed'}; Object.assign(JR, {pos: -2, opened: false, seen: new Set()});
    jrShell(true); jrSetWorld(-2, true); jrTop(-2);
    const needs = /access code/i.test(e.message);
    document.querySelector('#jr-stage').innerHTML = `<section class="jr-lock"><div class="jr-lock-seal" aria-hidden="true">✳</div><h1 class="jr-hand">${needs ? 'This letter is sealed' : 'Not quite yet'}</h1><p>${esc(needs ? 'The sender added an access code. Enter it to break the seal.' : e.message)}</p>${needs ? `<form onsubmit="event.preventDefault();openLink(${esc(JSON.stringify(ident))},this.code.value)"><input name="code" type="password" autocomplete="off" placeholder="Access code" aria-label="Access code" required><button class="jr-btn primary">Unlock →</button></form>${pin ? '<p class="jr-lock-err">That code didn’t match. Try again.</p>' : ''}` : ''}</section>`;
  }
};

/* ---------- Seal & send, with a live preview of the real email ---------- */
delivery = function () {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  app.innerHTML = `<section class="jr-deliver"><div class="eyebrow">Seal &amp; send</div><h2>Send it on its way.</h2><div class="jr-deliver-grid"><div class="panel">
    ${field('from', 'Your name (signed on the envelope)')}
    <label>Recipient email (your own for a letter to your future self)</label><input id="recipient" type="email" placeholder="them@example.com">
    <label>Delivery date and time (${esc(tz)})</label><input id="due" type="datetime-local">
    <label>Repeat every N days (0 = once)</label><input id="repeat" type="number" min="0" value="0">
    ${field('pin', 'Optional access code')}
    <label>Optional expiry</label><input type="datetime-local" value="${esc(draft.expires)}" onchange="draft.expires=this.value;save()">
    <div class="actions"><button onclick="studio()">Back</button><button onclick="preview(draft)">Preview journey</button><button onclick="send('published')">Publish link only</button><button onclick="send('scheduled',true)">Send now</button><button class="primary" onclick="send('scheduled')">Schedule delivery</button></div>
    <p id="notice" class="notice"></p></div>
    <div class="jr-mail"><div class="eyebrow">What lands in their inbox</div>
      <div class="jr-inbox"><span class="jr-inbox-dot">✳</span><div><b id="mail-from">Dearloom</b><span id="mail-subject"></span><small id="mail-pre"></small></div></div>
      <iframe id="mail-frame" title="Email preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div></div></section>`;
  app.querySelector('.panel').addEventListener('input', () => { clearTimeout(JR.mt); JR.mt = setTimeout(jrMailPreview, 350); });
  jrMailPreview();
};
async function jrMailPreview() {
  const f = document.querySelector('#mail-frame'); if (!f) return;
  const lite = {title: draft.title, to: draft.to, from: draft.from, music: draft.music, intro: draft.intro, ending: draft.ending, occasion: draft.occasion, emailScene: draft.emailScene, email: draft.email, scenes: draft.scenes.map(s => ({title: s.title, body: s.body}))};
  try {
    const r = await api('emailpreview', {data: lite});
    f.onload = () => { try { f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; } catch (e) {} };
    /* Links in the preview open the letter preview in a new tab, never inside this little window. */
    f.srcdoc = r.html.replace(/<head>/i, '<head><base target="_blank">');
    document.querySelector('#mail-from').textContent = r.from;
    document.querySelector('#mail-subject').textContent = r.subject;
    document.querySelector('#mail-pre').textContent = r.preheader;
  } catch (e) { f.srcdoc = '<p style="font:14px system-ui;padding:20px">Preview unavailable: ' + esc(e.message) + '</p>'; }
}

/* ---------- Input: keys, swipes, resizing ---------- */
addEventListener('keydown', e => {
  if (!document.querySelector('#jr') || JR.mode !== 'read' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); jrNext(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); jrBack(); }
});
let jrTouch = null;
addEventListener('touchstart', e => { if (document.querySelector('#jr')) jrTouch = [e.touches[0].clientX, e.touches[0].clientY]; }, {passive: true});
addEventListener('touchend', e => {
  if (!jrTouch || !document.querySelector('#jr') || JR.mode !== 'read' || e.target.closest?.('textarea,input')) return;
  const dx = e.changedTouches[0].clientX - jrTouch[0], dy = e.changedTouches[0].clientY - jrTouch[1]; jrTouch = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && JR.pos >= -1) dx < 0 ? jrNext() : jrBack();
}, {passive: true});
addEventListener('resize', () => {
  clearTimeout(JR.rs);
  JR.rs = setTimeout(() => { if (!document.querySelector('#jr')) return; jrBuildWorld(); jrSetWorld(JR.pos, true); jrFxSize(); }, 200);
});

/* Startup lives at the end of ask.js. */
