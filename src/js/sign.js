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
