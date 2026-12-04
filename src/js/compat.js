/* Motion: letters always animate, unless the reader turns on "Less motion" in the letter itself. */
window.dlCalm = () => { try { return localStorage.getItem('unfoldCalm') === '1'; } catch (e) { return false; } };
document.documentElement.classList.toggle('dl-calm', dlCalm());
/* Dearloom · Compatibility. Loaded first, so older phones and in-app email
   browsers that lack a few newer features still run everything else. */
(function () {
  if (typeof window.structuredClone !== 'function') window.structuredClone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {value: function (n) { n = Math.trunc(n) || 0; if (n < 0) n += this.length; return this[n]; }, configurable: true, writable: true});
  if (!String.prototype.at) Object.defineProperty(String.prototype, 'at', {value: function (n) { n = Math.trunc(n) || 0; if (n < 0) n += this.length; return this[n]; }, configurable: true, writable: true});
  if (!String.prototype.replaceAll) Object.defineProperty(String.prototype, 'replaceAll', {value: function (a, b) { return a instanceof RegExp ? this.replace(a, b) : this.split(a).join(b); }, configurable: true, writable: true});
  if (!Object.hasOwn) Object.hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /* A damaged saved draft must never stop the app from starting: set it aside instead. */
  try {
    ['unfoldDraft', 'unfoldSession', 'unfoldAsk2'].forEach(k => {
      const v = localStorage.getItem(k); if (v == null) return;
      try { JSON.parse(v); } catch (e) { try { localStorage.setItem(k + 'Damaged', v); } catch (e2) {} localStorage.removeItem(k); }
    });
  } catch (e) {}
  /* Storage can be blocked (private mode, some in-app browsers): never let that stop a letter from opening. */
  try { localStorage.setItem('__dl', '1'); localStorage.removeItem('__dl'); }
  catch (e) {
    const mem = {};
    try { Object.defineProperty(window, 'localStorage', {configurable: true, value: {getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear: () => { for (const k in mem) delete mem[k]; }}}); } catch (e2) {}
  }
})();
