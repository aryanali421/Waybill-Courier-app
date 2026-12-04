/* ==================================================================
   Dearloom · Photos and songs travel separately
   A letter with photos used to be sent whole on every autosave (20 MB
   and more), which Cloudflare's free plan can't take, hence "retrying".
   Now each photo or song is uploaded once, in small pieces, and the
   letter only carries a short reference ("dlm:<fingerprint>:<pieces>").
   Readers swap the references back for the pictures when they open it.
   If the server doesn't know about pieces (the old Python backup),
   letters are simply sent whole as before.
   ================================================================== */
const MD = {have: new Set(), hashOf: new Map(), data: new Map(), off: false, PIECE: 450000};
try { (JSON.parse(localStorage.getItem('unfoldMedia') || '[]') || []).forEach(h => MD.have.add(h)); } catch (e) {}
const mdKeep = () => { try { localStorage.setItem('unfoldMedia', JSON.stringify([...MD.have].slice(-3000))); } catch (e) {} };
async function mdHash(s) {
  if (MD.hashOf.has(s)) return MD.hashOf.get(s);
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const h = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  MD.hashOf.set(s, h); MD.data.set(h, s); return h;
}
async function mdSend(url, body) {
  let last;
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain', Authorization: session?.token || ''}, body});
      if (r.ok) return;
      if (r.status === 404 || r.status === 405) { MD.off = true; throw Error('pieces not supported'); }
      if (r.status === 401) throw Error('Please sign in again.');
      last = Error('Upload failed (' + r.status + ')');
    } catch (e) { if (MD.off || /sign in/.test(e.message)) throw e; last = e; }
    await new Promise(r => setTimeout(r, 700 * (k + 1)));
  }
  throw last;
}
async function mdUpload(s) {
  const h = await mdHash(s), total = Math.ceil(s.length / MD.PIECE);
  if (MD.have.has(h)) return `dlm:${h}:${total}`;
  try { const r = await fetch('/api/media/' + h); if (r.ok) { const j = await r.json(); if (j.have >= total && j.total === total) { MD.have.add(h); mdKeep(); return `dlm:${h}:${total}`; } } } catch (e) {}
  if (MD.off) throw Error('pieces not supported');
  const jobs = Array.from({length: total}, (_, n) => n);
  const worker = async () => { while (jobs.length) { const n = jobs.shift(); await mdSend(`/api/media/${h}/${n}/${total}`, s.slice(n * MD.PIECE, (n + 1) * MD.PIECE)); } };
  await Promise.all([worker(), worker(), worker()]);
  MD.have.add(h); mdKeep();
  return `dlm:${h}:${total}`;
}
const mdBig = v => typeof v === 'string' && v.length > 20000 && /^data:(image|audio|video)\//.test(v);
/* A copy of the letter with every photo and song swapped for its reference. */
async function mdPack(d) {
  if (MD.off || !session) return d;
  const walk = async v => {
    if (mdBig(v)) return await mdUpload(v);
    if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await walk(x)); return o; }
    if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = await walk(v[k]); return o; }
    return v;
  };
  try { return await walk(d); } catch (e) { if (MD.off) return d; throw e; }
}
async function mdFetch(ref) {
  const [, h, total] = ref.split(':'); if (MD.data.has(h)) return MD.data.get(h);
  const get = async n => { for (let k = 0; k < 4; k++) { try { const r = await fetch(`/api/m/${h}/${n}`); if (r.ok) return r.text(); } catch (e) {} await new Promise(r => setTimeout(r, 600 * (k + 1))); } throw Error('A photo could not be loaded. Check your connection.'); };
  const parts = await Promise.all(Array.from({length: +total || 1}, (_, n) => get(n)));
  const s = parts.join(''); MD.data.set(h, s); MD.hashOf.set(s, h); MD.have.add(h); return s;
}
/* The letter as it was written, pictures and all. */
async function mdUnpack(d) {
  const refs = new Set(), find = v => { if (typeof v === 'string') { if (/^dlm:[a-f0-9]{64}:\d+$/.test(v)) refs.add(v); } else if (Array.isArray(v)) v.forEach(find); else if (v && typeof v === 'object') Object.values(v).forEach(find); };
  find(d); if (!refs.size) return d;
  const got = new Map(); await Promise.all([...refs].map(async r => { try { got.set(r, await mdFetch(r)); } catch (e) { got.set(r, ''); } }));
  const put = v => typeof v === 'string' ? (got.has(v) ? got.get(v) : v) : Array.isArray(v) ? v.map(put) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, put(x)])) : v;
  return put(d);
}
{
  const a0 = api;
  api = async function (path, data = {}) {
    if ((path === 'save' || path === 'savepoint') && data?.data && typeof data.data === 'object') data = {...data, data: await mdPack(data.data)};
    const r = await a0.call(this, path, data);
    if ((path === 'open' || path === 'version') && r && typeof r === 'object') return await mdUnpack(r);
    return r;
  };
}
/* Opening a saved letter from "My letters" brings its pictures back first. */
edit = async function (i) {
  const row = rows[i]; if (!row) return;
  notice?.('Opening your letter…');
  try { draft = await mdUnpack(JSON.parse(row.data)); } catch (e) { return notice(e.message); }
  id = row.id; draft._sid = row.id; idx = 0; save(); studio();
};
