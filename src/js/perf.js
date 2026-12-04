/* ==================================================================
   Dearloom (v16.4) · Smooth on phones, same animations
   Found by profiling page turns on a slowed-down phone:
   1. The world's colours (sky, hills, glow, night) were animated CSS
      variables on the reader's root. For 2.6 s after every turn the browser
      restyled every element in the letter on every frame (~20,000
      restyles per turn). Now the scenery crossfades instead: a copy in
      the old colours sits on top and fades out while the real scenery
      takes the new colours underneath. Fading two layers is done by the
      graphics chip, with no restyling, and looks the same.
   2. The sun and moon moved by left/top, which forced a layout on every
      frame. They now glide by transform.
   ================================================================== */
const JR_PAL_VARS = ['--sky1', '--sky2', '--far', '--mid', '--near', '--glow', '--night'];
{ const s0 = jrSetWorld; jrSetWorld = function (pos, instant) {
  const root = document.querySelector('#jr');
  const fade = root && JR.world && !instant && !dlCalm() && root.querySelector('.jr-sky');
  let ghosts = [];
  if (fade) {
    root.querySelectorAll('.jr-ghost').forEach(g => g.remove());
    const cs = getComputedStyle(root), vars = JR_PAL_VARS.map(k => [k, cs.getPropertyValue(k)]);
    ghosts = [...root.querySelectorAll(':scope > .jr-sky, :scope > .jr-sun, :scope > .jr-layer')].map(el => {
      const g = el.cloneNode(true);
      g.classList.add('jr-ghost'); g.setAttribute('aria-hidden', 'true'); g.removeAttribute('id');
      g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      for (const [k, v] of vars) g.style.setProperty(k, v);
      el.after(g); return [el, g];
    });
    /* Let the browser see the copies in their old place before anything moves,
       so copy and scenery start moving in the very same frame. */
    ghosts.forEach(([, g]) => getComputedStyle(g).transform); void root.offsetWidth;
  }
  const r = s0.apply(this, arguments);
  jrSunPlace(root);
  if (ghosts.length) {
    for (const [el, g] of ghosts) { g.style.transform = el.style.transform; g.style.translate = el.style.translate; g.style.opacity = '0'; }
    clearTimeout(JR.ghostT); JR.ghostT = setTimeout(() => ghosts.forEach(([, g]) => g.remove()), 2900);
  }
  return r;
}; }
/* The sun keeps its left/top as numbers; CSS places it with translate (cheap). */
function jrSunPlace(root) {
  const orb = root?.querySelector(':scope > .jr-sun:not(.jr-ghost)'); if (!orb) return;
  const x = parseFloat(orb.style.left), y = parseFloat(orb.style.top); if (isNaN(x) || isNaN(y)) return;
  orb.style.translate = `${x}cqw ${y}cqh`;
}

/* ---------- The desk ----------
   Every keystroke used to save the whole letter (photos included) and
   redraw the preview. Now: words stay on screen instantly, saving waits
   until you pause for half a second, and the preview redraws when idle.
   Leaving the page or switching apps still saves immediately. */
if (typeof dkGo === 'function') {
{ let saveT = 0;
  const flush = () => { if (!saveT) return; clearTimeout(saveT); saveT = 0; if (typeof stSaved === 'function') stSaved(); else save(); };
  dkChanged = function () {
    clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; if (typeof stSaved === 'function') stSaved(); else save(); }, 500);
    dkPreviewSoon();
    const t = document.querySelector('#dk-title'); if (t) t.textContent = dkTo() ? `For ${dkTo()}` : 'A new letter';
  };
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  { const g0 = dkGo; dkGo = function () { flush(); return g0.apply(this, arguments); }; }
  { const e0 = DK_ACT.exit, r0 = DK_ACT.read; DK_ACT.exit = function () { flush(); return e0.apply(this, arguments); }; DK_ACT.read = function () { flush(); return r0.apply(this, arguments); }; }
}
dkPreviewSoon = () => {
  clearTimeout(DK.pt);
  DK.pt = setTimeout(() => { const run = () => dkPreview(); window.requestIdleCallback ? requestIdleCallback(run, {timeout: 700}) : run(); }, 350);
};
}

/* ---------- Automatic quality ----------
   While a letter is open, watch how the phone keeps up. If it stays under
   ~45 fps for about two seconds, thin the floating particles (dust,
   fireflies, petals, rain, stars), then once more if needed. Scenery,
   pages and every animation stay exactly the same; fast devices never
   change. It only ever steps down, so nothing flickers back and forth. */
const DLQ = {level: 0, keep: [1, .55, .3], samples: [], last: 0};
{ const m0 = jrMotes; jrMotes = function (mode, W, H) { const a = m0.apply(this, arguments); return a.slice(0, Math.ceil(a.length * DLQ.keep[DLQ.level])); }; }
function dlqApply() {
  const F = JR.fx; if (!F) return; const k = DLQ.keep[DLQ.level];
  if (F.motes) F.motes = F.motes.slice(0, Math.ceil(F.motes.length * k / DLQ.keep[DLQ.level - 1]));
  if (F.stars) F.stars = F.stars.slice(0, Math.ceil(F.stars.length * k / DLQ.keep[DLQ.level - 1]));
}
function dlqTick(now) {
  requestAnimationFrame(dlqTick);
  if (document.hidden || !document.querySelector('#jr') || DLQ.level >= 2) { DLQ.last = 0; DLQ.samples.length = 0; return; }
  if (DLQ.last) DLQ.samples.push(now - DLQ.last); DLQ.last = now;
  if (DLQ.samples.length < 120) return;
  const s = DLQ.samples.sort((a, b) => a - b), med = s[60], p90 = s[108]; DLQ.samples = [];
  if (med > 21.5 || p90 > 42) { DLQ.level++; dlqApply(); }
}
requestAnimationFrame(dlqTick);
