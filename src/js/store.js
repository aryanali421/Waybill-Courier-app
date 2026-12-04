/* ==================================================================
   Dearloom · Keeping big letters on this device
   Letters with photos are too big for the browser's small storage
   (about 5 MB), which is what caused "Local storage full". The draft
   now lives in IndexedDB, the browser's large database (hundreds of
   MB), with the small storage kept as a quick copy when it fits.
   ================================================================== */
const DLDB = {db: null, t: 0};
function dlDb() {
  return DLDB.db || (DLDB.db = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no IndexedDB'));
    const r = indexedDB.open('dearloom', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
async function dlPut(k, v) { const db = await dlDb(); return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
async function dlGet(k) { const db = await dlDb(); return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
save = function () {
  if (!draft || draft._idb) return;
  const s = JSON.stringify(draft), at = Date.now();
  let quick = false;
  if (s.length < 1.5e6) { try { localStorage.setItem('unfoldDraft', s); quick = true; } catch (e) {} }
  if (!quick) { try { localStorage.setItem('unfoldDraft', JSON.stringify({_idb: at, title: draft.title || ''})); } catch (e) {} }
  try { localStorage.setItem('unfoldDraftAt', String(at)); } catch (e) {}
  clearTimeout(DLDB.t);
  DLDB.t = setTimeout(() => dlPut('draft', {at, s}).catch(() => { if (!quick) notice('This device is out of space. Save to your account so nothing is lost.'); }), quick ? 300 : 0);
};
/* Called once at start-up, before anything is shown. */
async function dlLoadDraft() {
  try {
    const v = await Promise.race([dlGet('draft'), new Promise(r => setTimeout(() => r(null), 2500))]);
    const at = +(localStorage.getItem('unfoldDraftAt') || 0);
    if (v && v.s && (draft?._idb || !draft || v.at >= at)) { draft = JSON.parse(v.s); if (draft._sid && !id) id = draft._sid; }
  } catch (e) {}
  if (!draft || draft._idb || !Array.isArray(draft.scenes)) draft = blank();
}
