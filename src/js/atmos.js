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
