/* ==================================================================
   Dearloom (v16.4) · Paper sounds: softer, warmer, fewer
   Made live in the browser (no audio files). Thick, quiet paper: low soft
   swishes with a little body, almost no crackle, and a touch of room so
   they sound like they happen somewhere rather than in your ear.
   In a letter, only four moments make a sound:
     wax     the seal giving way (a soft pop, then the flap and the slide)
     slide   the letter coming out of its envelope (other openings)
     unfold  each page opening, timed to the paper's own animation
     turn    moving to the next chapter, timed to the page leaving
   At the desk, only sealing and sending: a wax press, then a warm bell.
   Readers mute them with the letter's sound button; writers turn them off
   per letter (Feel → Mood) or at the desk (⋯ → Desk sounds).
   ================================================================== */
const PS = {ctx: null, out: null, verb: null, noise: null, last: {}};
const PS_GAIN = 2.6;
function psCtx() {
  if (!PS.ctx) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { PS.ctx = new C(); } catch (e) { return null; }
    const c = PS.ctx;
    /* Warm the whole bus: roll off the top so nothing is sharp. */
    const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 4200; warm.Q.value = .5;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .01;
    PS.out = c.createGain(); PS.out.gain.value = PS_GAIN;
    PS.out.connect(warm).connect(comp).connect(c.destination);
    /* A small soft room (generated, 1.4 s) for the bell and a hint on paper. */
    const len = Math.floor(c.sampleRate * 1.4), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * .5; }
    const cv = c.createConvolver(); cv.buffer = ir; PS.verb = c.createGain(); PS.verb.gain.value = .22;
    PS.verb.connect(cv).connect(warm);
    /* Two seconds of soft (brown-ish) noise, made once and reused. */
    const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, br = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = .997 * b0 + w * .029; b1 = .985 * b1 + w * .032; b2 = .95 * b2 + w * .048; br = (br + .02 * w) / 1.02; d[i] = (b0 + b1 + b2) * .7 + br * 2.2 + w * .05; }
    PS.noise = buf;
  }
  if (PS.ctx.state === 'suspended') PS.ctx.resume().catch(() => {});
  return PS.ctx;
}
const psR = (a, b) => a + Math.random() * (b - a);
/* One filtered breath of noise. */
function psGrain(t, {dur = .05, freq = 1200, q = .7, gain = .3, type = 'bandpass', attack = .01, sweep = 0, hp = 120, verb = .5}) {
  const c = PS.ctx, src = c.createBufferSource(); src.buffer = PS.noise;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * sweep), t + dur);
  const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp;
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0006, t + dur);
  src.connect(f).connect(h).connect(g); g.connect(PS.out);
  if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s).connect(PS.verb); }
  src.start(t, psR(0, 1.5), dur + .05);
}
/* A soft sine tone: a thud's body, or one partial of a bell. */
function psTone(t, {freq = 200, to = 0, dur = .2, gain = .3, attack = .004, verb = 0}) {
  const c = PS.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(PS.out); if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s).connect(PS.verb); }
  o.start(t); o.stop(t + dur + .05);
}
/* A few quiet fibres: the only texture left, and very little of it. */
function psFibres(t, n, spread, level) { for (let i = 0; i < n; i++) psGrain(t + Math.random() * spread, {dur: psR(.03, .07), freq: psR(1300, 2300), q: psR(.6, 1.1), gain: psR(.5, 1) * level, attack: .006, hp: 400, verb: .3}); }
const PS_SOUNDS = {
  wax: (t, v) => { /* the seal gives way: a soft, rounded pop */
    psGrain(t, {dur: .09, freq: 900, type: 'lowpass', q: .8, gain: .28 * v, attack: .002, hp: 80});
    psTone(t, {freq: 150, to: 90, dur: .12, gain: .2 * v});
  },
  flap: (t, v) => { psGrain(t, {dur: .42, freq: 480, sweep: 2.4, q: .6, gain: .34 * v, attack: .16}); },
  slide: (t, v) => { psGrain(t, {dur: .85, freq: 320, sweep: 2.8, q: .55, gain: .38 * v, attack: .3}); psFibres(t + .2, 3, .5, .1 * v); },
  unfold: (t, v) => { /* one soft breath across both folds, then the paper settling */
    psGrain(t, {dur: 1.0, freq: 420, sweep: 2.6, q: .55, gain: .4 * v, attack: .28});
    psFibres(t + .12, 4, .75, .12 * v);
    psTone(t + .9, {freq: 170, to: 120, dur: .14, gain: .12 * v});
  },
  turn: (t, v) => { psGrain(t + .06, {dur: .82, freq: 360, sweep: 3.6, q: .55, gain: .4 * v, attack: .48}); psFibres(t + .4, 3, .35, .1 * v); },
  press: (t, v) => { /* a wax seal pressed down onto paper */
    psTone(t, {freq: 95, to: 55, dur: .3, gain: .3 * v});
    psGrain(t, {dur: .22, freq: 260, type: 'lowpass', q: .7, gain: .3 * v, attack: .004, hp: 40, verb: .2});
    psGrain(t + .03, {dur: .16, freq: 700, q: .9, gain: .14 * v, attack: .02, hp: 200});
  },
  bell: (t, v) => { /* one warm bell note (C5) with soft partials and a little room */
    [[1, 1, 2.8], [2, .32, 1.7], [2.76, .16, 1.1], [4.07, .07, .7], [.5, .12, 2.2]].forEach(([m, g, d]) => psTone(t, {freq: 523.25 * m, dur: d, gain: .2 * g * v, attack: .006, verb: .9}));
  }
};
function psOn(where) {
  if (where === 'desk') { try { return localStorage.getItem('unfoldDeskSound') !== 'off'; } catch (e) { return true; } }
  const d = typeof viewData !== 'undefined' && viewData ? viewData : null;
  if (d && d.paperSound === 'off') return false;
  if (PS.muted || (typeof musicMuted !== 'undefined' && musicMuted) || (typeof AMB !== 'undefined' && AMB.muted)) return false;
  return true;
}
function psAt(delay, fn) { const c = psCtx(); if (!c) return; try { fn(c.currentTime + .01 + Math.max(0, delay)); } catch (e) {} }
function psPlay(kind, delay = 0, where) {
  if (!psOn(where) || !PS_SOUNDS[kind]) return;
  const now = performance.now(), key = kind + Math.round(delay * 10); if (now - (PS.last[key] || 0) < 120) return; PS.last[key] = now;
  psAt(delay, t => PS_SOUNDS[kind](t, where === 'desk' ? .7 : .85));
}
/* Older calls (and "Hear them") still work. */
function paperSound(kind, opts = {}) { const map = {seal: 'wax', note: 'flap', pick: null, tap: null, finale: 'unfold'}; const k = kind in map ? map[kind] : kind; if (k) psPlay(k, 0, opts.where); }

/* ---------- In the letter ----------
   Each sound starts from the animation it belongs to, so it lands exactly
   when the paper moves on screen, on fast phones and slow ones alike. */
const PS_T = {unfold: .5, flap: .38, slide: 1.1}; /* jr-unfold: folds open from 28% to 84% of 1.75 s; jrOpen: flap 380 ms, rise 1100 ms */
const PS_EXITS = new Set(['jr-out-f', 'jr-out-b', 'wd-place', 'wd-rise', 'wd-drift', 'wd-fade', 'wd-slip']);
{ const o0 = jrOpen; jrOpen = function () { const was = JR.pos === -2 && !JR.busy; const r = o0.apply(this, arguments);
  if (was) { psPlay('wax'); if (!dlCalm()) { psPlay('flap', PS_T.flap); psPlay('slide', PS_T.slide); } } return r; }; }
{ const b0 = bkOpened; bkOpened = function () { const first = !BK.opened; const r = b0.apply(this, arguments); if (first) psPlay('slide', dlCalm() ? 0 : .85); return r; }; }
document.addEventListener('animationstart', e => {
  const n = e.animationName, el = e.target;
  if (!el.closest?.('#jr') || el.closest('.dk,.dk-pv,.mk-real')) return;
  if (n === 'jr-unfold' && el.classList?.contains('jr-paper')) psPlay('unfold', PS_T.unfold);
  else if (PS_EXITS.has(n) && el.classList?.contains('jr-scene')) psPlay('turn');
}, true);
{ const p0 = jrPaint; jrPaint = function (pos) { const r = p0.apply(this, arguments); if (pos >= -1 && dlCalm()) psPlay('flap'); return r; }; }

/* ---------- Sound that actually starts on phones ----------
   Phones only let sound begin from a tap, and only when the finger lifts.
   Openings like the candles and the ribbon start the letter after their
   animation, which is too late, so the song never began. Now the first tap
   anywhere in the letter starts the song, and every tap wakes any sound
   the phone paused. A song that couldn't start tries again on the next tap,
   unless the reader muted it on purpose. */
const MU = {userMuted: false, tries: 0};
{ const t0 = toggleMusic; toggleMusic = function () { const r = t0.apply(this, arguments); MU.userMuted = !!musicMuted; return r; }; }
{ const pv0 = preview; preview = function () { MU.userMuted = false; MU.tries = 0; return pv0.apply(this, arguments); }; }
function dlWake(e) {
  for (const c of [typeof audioCtx !== 'undefined' && audioCtx, typeof AMB !== 'undefined' && AMB.ctx, PS.ctx]) if (c && c.state === 'suspended') c.resume().catch(() => {});
  if (!document.querySelector('#jr') || !viewData?.music || MU.userMuted || MU.tries > 3) return;
  if (e?.target?.closest?.('.music-toggle,.amb-btn,.ps-btn,.jr-top a,[onclick*="jrExit"],[onclick*="home("]')) return;
  if (typeof musicActive === 'function' && !musicActive()) {
    MU.tries++; musicMuted = false; startMusic(); try { updateMusicButton(); } catch (x) {}
    setTimeout(() => { if (musicActive()) MU.tries = 0; if (typeof ambDuck === 'function') ambDuck(); }, 400);
  }
}
['touchend', 'click', 'keydown', 'pointerup'].forEach(ev => addEventListener(ev, dlWake, {capture: true, passive: true}));
{ const s0 = startMusic; startMusic = function () { const r = s0.apply(this, arguments); setTimeout(() => { if (typeof ambDuck === 'function') ambDuck(); }, 300); return r; }; }

/* ---------- At the desk: sealing and sending only ----------
   Once it's really on its way: the wax press, then the bell. */
if (typeof dkSeal === 'function') { const z0 = dkSeal; dkSeal = async function (btn) {
  const before = DK.screen;
  const r = await z0.apply(this, arguments);
  if (before !== 'sent' && DK.screen === 'sent') { psPlay('press', 0, 'desk'); psPlay('bell', .45, 'desk'); }
  return r;
}; }

/* Every letter gets one way to go quiet. Music and ambient buttons already
   mute paper too; a letter with neither gets its own small sound switch. */
{ const t0 = jrTop; jrTop = function (pos) {
  t0.apply(this, arguments);
  const r = document.querySelector('.jr-top-r'); if (!r || pos < -1 || viewData?.paperSound === 'off') return;
  if (r.querySelector('.music-toggle,.amb-btn,.ps-btn')) return;
  r.insertAdjacentHTML('beforeend', `<button class="jr-btn ghost small ps-btn" onclick="PS.muted=!PS.muted;this.textContent=PS.muted?'🔇':'🔊';this.setAttribute('aria-pressed',PS.muted)" aria-label="Paper sounds" aria-pressed="${!!PS.muted}">${PS.muted ? '🔇' : '🔊'}</button>`);
}; }
