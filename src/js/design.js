/* ==================================================================
   Dearloom (v17) · One icon style
   The reader's round buttons used a mix of emoji (🔊 🔇) and glyphs (♫ ◐).
   They now share one set of drawn line icons, the same weight as the
   rest of the interface. Labels and pressed states are unchanged.
   ================================================================== */
const DL_IC = (() => {
  const s = (d, extra = '') => `<svg class="dl-ic" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}${extra}</svg>`;
  const spk = '<path d="M3.5 8h2.8L10 5v10L6.3 12H3.5z"/>';
  return {
    soundOn: s(spk, '<path d="M13 7.4a3.6 3.6 0 0 1 0 5.2M15.2 5.3a6.6 6.6 0 0 1 0 9.4"/>'),
    soundOff: s(spk, '<path d="M13.2 8l4 4M17.2 8l-4 4"/>'),
    musicOn: s('<path d="M7.5 14.5V5.2l8-1.7v9.3"/><circle cx="5.6" cy="14.6" r="2"/><circle cx="13.6" cy="12.9" r="2"/>'),
    musicOff: s('<path d="M7.5 14.5V5.2l8-1.7v9.3"/><circle cx="5.6" cy="14.6" r="2"/><circle cx="13.6" cy="12.9" r="2"/><path d="M3 3l14 14"/>'),
    calm: s('<path d="M3 7c3-3 5 3 8 0s5 3 6 0M3 13c3-3 5 3 8 0s5 3 6 0"/>')
  };
})();
function dlIcons(root = document) {
  root.querySelectorAll('.music-toggle').forEach(b => { const off = b.getAttribute('aria-pressed') === 'true' || (typeof musicMuted !== 'undefined' && musicMuted); const html = off ? DL_IC.musicOff : DL_IC.musicOn; if (b.dataset.ic !== String(off)) { b.innerHTML = html; b.dataset.ic = String(off); } });
  root.querySelectorAll('.amb-btn').forEach(b => { const off = typeof AMB !== 'undefined' && AMB.muted; if (b.dataset.ic !== String(off)) { b.innerHTML = off ? DL_IC.soundOff : DL_IC.soundOn; b.dataset.ic = String(off); } });
  root.querySelectorAll('.ps-btn').forEach(b => { const off = typeof PS !== 'undefined' && PS.muted; if (b.dataset.ic !== String(off)) { b.innerHTML = off ? DL_IC.soundOff : DL_IC.soundOn; b.dataset.ic = String(off); } });
  root.querySelectorAll('.mo-calm').forEach(b => { if (!b.querySelector('.dl-ic')) { const label = b.querySelector('span')?.textContent || 'Less motion'; b.innerHTML = DL_IC.calm + `<span class="sr-only">${label}</span>`; } });
}
/* Redraw whenever the top bar is drawn or one of its buttons is pressed. */
for (const n of ['jrTop', 'updateMusicButton', 'ambMute']) {
  const f = window[n]; if (typeof f === 'function') window[n] = function () { const r = f.apply(this, arguments); dlIcons(); return r; };
}
document.addEventListener('click', e => { if (e.target.closest('.music-toggle,.amb-btn,.ps-btn,.mo-calm')) setTimeout(() => dlIcons(), 0); }, true);
{ const tops = new MutationObserver(() => dlIcons());
  const watch = () => document.querySelectorAll('.jr-top-r,.bk-top-r').forEach(el => { if (!el.dataset.icw) { el.dataset.icw = 1; tops.observe(el, {childList: true}); } });
  new MutationObserver(watch).observe(document.querySelector('#app') || document.body, {childList: true}); watch(); }

/* ---------- The letter page loads only the reader ----------
   Recipients don't download the writing desk. If anything on that page
   ever leads into writing, it opens the full site instead. */
if (typeof dkGo !== 'function') {
  for (const n of ['studio', 'askStart', 'creation', 'dkOpen', 'dkBegin', 'mkDecoOpen', 'templates', 'delivery'])
    if (typeof window[n] !== 'function') window[n] = () => { location.href = '/'; };
}
