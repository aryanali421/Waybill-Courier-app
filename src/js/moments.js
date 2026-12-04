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
