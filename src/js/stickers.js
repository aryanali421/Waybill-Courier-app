/* ==================================================================
   Dearloom (v11) · Stickers
   An original, hand-drawn sticker sheet (SVG, die-cut white edges).
   Stored on canvas items as {type:'sticker', art:'id'}; old emoji
   stickers keep working.
   ================================================================== */

const STK_FONT = "'Caveat','Segoe Script','Bradley Hand',cursive";
const stkCut = (shape, w = 8) => `<g fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${shape}</g>`;
const STK_HEART = 'M50 86C20 66 8 50 8 34C8 20 19 10 32 10C40 10 46 14 50 21C54 14 60 10 68 10C81 10 92 20 92 34C92 50 80 66 50 86Z';
function stkWave(cx, cy, r, amp, n) { let d = ''; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, rr = r + Math.sin(a * n) * amp; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }
function stkStar(cx, cy, R, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }
function stkScallop(x, y, w, h, s) {
  let d = `M${x} ${y}`; const b = s / 2;
  for (let p = x; p < x + w - .1; p += s) d += `a${b} ${b} 0 0 1 ${s} 0`;
  for (let p = y; p < y + h - .1; p += s) d += `a${b} ${b} 0 0 1 0 ${s}`;
  for (let p = x + w; p > x + .1; p -= s) d += `a${b} ${b} 0 0 1 ${-s} 0`;
  for (let p = y + h; p > y + .1; p -= s) d += `a${b} ${b} 0 0 1 0 ${-s}`;
  return d + 'Z';
}
const stkLabel = (text, bg, fg, w = 130, size = 27) => ({ratio: w / 50, vb: `0 0 ${w} 50`, svg: stkCut(`<rect x="6" y="6" width="${w - 12}" height="38" rx="19"/>`, 9) + `<rect x="6" y="6" width="${w - 12}" height="38" rx="19" fill="${bg}"/><rect x="11" y="11" width="${w - 22}" height="28" rx="14" fill="none" stroke="${fg}" stroke-opacity=".25" stroke-dasharray="2 3"/><text x="${w / 2}" y="33" text-anchor="middle" font-family="${STK_FONT}" font-size="${size}" font-weight="600" fill="${fg}">${text}</text>`});
const STK_TAPE = 'M6 6H134L130 11L135 16L130 21L135 26L130 31L134 34H6L10 29L5 24L10 19L5 14L10 9Z';
function stkTape(base, extra) { return {ratio: 3.5, vb: '0 0 140 40', tape: true, svg: `<path d="${STK_TAPE}" fill="${base}" opacity=".9"/>${extra}<path d="${STK_TAPE}" fill="none" stroke="#000" stroke-opacity=".05"/>`}; }
const stkRange = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');

const STK = {
  /* Love */
  heart: {cat: 'Love', name: 'Heart', ratio: 1, vb: '0 0 100 100', svg: stkCut(`<path d="${STK_HEART}"/>`) + `<path d="${STK_HEART}" fill="#e2506a"/><path d="M50 86C70 72 86 58 90 40C84 60 66 74 50 86Z" fill="#c63a55"/><ellipse cx="29" cy="30" rx="10" ry="6" fill="#fff" opacity=".5" transform="rotate(-35 29 30)"/>`},
  letter: {cat: 'Love', name: 'Love letter', ratio: 1.25, vb: '0 0 100 80', svg: stkCut('<rect x="8" y="10" width="84" height="60" rx="5"/>') + `<rect x="8" y="10" width="84" height="60" rx="5" fill="#f5e1bf"/><path d="M8 70L40 42M92 70L60 42" stroke="#e3c79c" stroke-width="2.5"/><path d="M9 13L50 46L91 13" fill="#efd6ae" stroke="#d9bb8f" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 58C42 52 38 48 38 43C38 39 41 36 44.5 36C47 36 49 37.5 50 39.5C51 37.5 53 36 55.5 36C59 36 62 39 62 43C62 48 58 52 50 58Z" fill="#d84a63"/>`},
  bow: {cat: 'Love', name: 'Ribbon', ratio: 1, vb: '0 0 100 100', svg: (() => { const s = '<path d="M50 46C36 24 12 20 10 36C8 52 34 58 50 50Z"/><path d="M50 46C64 24 88 20 90 36C92 52 66 58 50 50Z"/><path d="M47 52L35 88L45 82L50 90L51 54Z"/><path d="M53 52L65 88L55 82L50 90L49 54Z"/>'; return stkCut(s) + `<path d="M47 52L35 88L45 82L50 90L51 54Z" fill="#e06c8c"/><path d="M53 52L65 88L55 82L50 90L49 54Z" fill="#d45a7d"/><path d="M50 46C36 24 12 20 10 36C8 52 34 58 50 50Z" fill="#f08aa6"/><path d="M50 46C64 24 88 20 90 36C92 52 66 58 50 50Z" fill="#f08aa6"/><path d="M48 47C38 34 24 30 19 36" fill="none" stroke="#d96a8a" stroke-width="2.5" stroke-linecap="round"/><path d="M52 47C62 34 76 30 81 36" fill="none" stroke="#d96a8a" stroke-width="2.5" stroke-linecap="round"/><rect x="42" y="40" width="16" height="17" rx="6" fill="#d85b7d"/>`; })()},
  seal: {cat: 'Love', name: 'Wax seal', ratio: 1, vb: '0 0 100 100', svg: (() => { const w = stkWave(50, 50, 40, 3, 11); return stkCut(`<path d="${w}"/>`) + `<path d="${w}" fill="#9b2f42"/><circle cx="50" cy="50" r="27" fill="none" stroke="#7a2233" stroke-width="3"/><g stroke="#e8b9a8" stroke-width="4" stroke-linecap="round">${stkRange(4, i => `<path d="M50 50L${(50 + Math.cos(i * Math.PI / 4) * 15).toFixed(1)} ${(50 + Math.sin(i * Math.PI / 4) * 15).toFixed(1)}M50 50L${(50 - Math.cos(i * Math.PI / 4) * 15).toFixed(1)} ${(50 - Math.sin(i * Math.PI / 4) * 15).toFixed(1)}"/>`)}</g><ellipse cx="34" cy="32" rx="9" ry="5" fill="#fff" opacity=".22" transform="rotate(-35 34 32)"/>`; })()},
  /* Nature */
  tulip: {cat: 'Nature', name: 'Tulip', ratio: .8, vb: '10 4 80 100', svg: (() => { const s = '<path d="M30 22C30 44 38 58 50 58C62 58 70 44 70 22L60 32L50 14L40 32Z"/><path d="M47.5 52h5v42h-5z"/><path d="M50 84C36 78 28 64 30 50C40 56 48 68 50 84Z"/>'; return stkCut(s) + '<path d="M47.5 52h5v42h-5z" fill="#5f9656"/><path d="M50 84C36 78 28 64 30 50C40 56 48 68 50 84Z" fill="#6fa463"/><path d="M30 22C30 44 38 58 50 58C62 58 70 44 70 22L60 32L50 14L40 32Z" fill="#ef6f86"/><path d="M50 14L42 34C44 46 47 54 50 58C53 54 56 46 58 34Z" fill="#f78fa2"/>'; })()},
  daisy: {cat: 'Nature', name: 'Daisy', ratio: 1, vb: '0 0 100 100', svg: stkCut('<circle cx="50" cy="50" r="43"/>') + stkRange(12, i => `<ellipse cx="50" cy="27" rx="8" ry="19" fill="#fffdf6" stroke="#eae2cf" stroke-width="1.2" transform="rotate(${i * 30} 50 50)"/>`) + '<circle cx="50" cy="50" r="13" fill="#f5c542"/><circle cx="50" cy="50" r="13" fill="none" stroke="#e2a92a" stroke-width="2"/>' + stkRange(6, i => `<circle cx="${(50 + Math.cos(i) * 6).toFixed(1)}" cy="${(50 + Math.sin(i) * 6).toFixed(1)}" r="1.6" fill="#d08f1e"/>`)},
  sprig: {cat: 'Nature', name: 'Sprig', ratio: 1, vb: '0 0 100 100', svg: (() => { const L = [[30, 72, -30, -1], [38, 62, 60, 1], [46, 54, -20, -1], [55, 44, 70, 1], [63, 36, -10, -1], [72, 27, 80, 1], [80, 19, 0, -1]]; const leaf = L.map(([x, y, r, s]) => `<ellipse cx="${x + s * 8}" cy="${y - s * 2}" rx="11" ry="5.5" transform="rotate(${r} ${x + s * 8} ${y - s * 2})"/>`).join(''); return stkCut(`<path d="M18 88C40 66 58 42 86 12" fill="none" stroke-width="16"/>${leaf}`) + `<path d="M18 88C40 66 58 42 86 12" fill="none" stroke="#5d8a55" stroke-width="3.5" stroke-linecap="round"/><g fill="#7fb06f">${leaf}</g>`; })()},
  mushroom: {cat: 'Nature', name: 'Mushroom', ratio: 1, vb: '0 0 100 100', svg: stkCut('<path d="M12 56C12 30 30 14 50 14C70 14 88 30 88 56Z"/><path d="M36 54C34 70 34 80 38 88H62C66 80 66 70 64 54Z"/>') + '<path d="M36 54C34 70 34 80 38 88H62C66 80 66 70 64 54Z" fill="#f6ead6"/><path d="M12 56C12 30 30 14 50 14C70 14 88 30 88 56Z" fill="#e5524f"/><path d="M12 56H88" stroke="#c9413f" stroke-width="3"/><circle cx="34" cy="34" r="6" fill="#fff"/><circle cx="56" cy="26" r="4.5" fill="#fff"/><circle cx="70" cy="42" r="5.5" fill="#fff"/><circle cx="46" cy="45" r="3.5" fill="#fff"/><circle cx="45" cy="72" r="2" fill="#d8c6a8"/><circle cx="56" cy="78" r="2" fill="#d8c6a8"/>'},
  blossom: {cat: 'Nature', name: 'Blossom', ratio: 1, vb: '0 0 100 100', svg: stkCut('<circle cx="50" cy="50" r="42"/>') + stkRange(5, i => `<path d="M50 50C38 40 36 20 46 12L50 17L54 12C64 20 62 40 50 50Z" fill="#f7b8c8" stroke="#ec9db2" stroke-width="1.2" transform="rotate(${i * 72} 50 50)"/>`) + '<circle cx="50" cy="50" r="7" fill="#e0708f"/>' + stkRange(5, i => `<circle cx="${(50 + Math.cos(i * 1.256 + .6) * 11).toFixed(1)}" cy="${(50 + Math.sin(i * 1.256 + .6) * 11).toFixed(1)}" r="1.8" fill="#c8506f"/>`)},
  /* Sky */
  moon: {cat: 'Sky', name: 'Moon', ratio: 1, vb: '0 0 100 100', svg: stkCut('<path d="M60 10A41 41 0 1 0 90 66A33 33 0 1 1 60 10Z"/>') + '<path d="M60 10A41 41 0 1 0 90 66A33 33 0 1 1 60 10Z" fill="#f6d66b"/><path d="M28 30A35 35 0 0 0 40 82A41 41 0 0 1 28 30Z" fill="#eec04f"/><circle cx="30" cy="52" r="3" fill="#e6b445"/><circle cx="40" cy="68" r="2" fill="#e6b445"/><path d="M78 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6d66b"/>'},
  star: {cat: 'Sky', name: 'Star', ratio: 1, vb: '0 0 100 100', svg: (() => { const p = stkStar(50, 53, 42, 19); return stkCut(`<path d="${p}" stroke-width="14"/>`) + `<path d="${p}" fill="#f7c948" stroke="#f7c948" stroke-width="6" stroke-linejoin="round"/><path d="${stkStar(50, 53, 24, 11)}" fill="#fbdc7a" stroke="#fbdc7a" stroke-width="3" stroke-linejoin="round"/>`; })()},
  sun: {cat: 'Sky', name: 'Sun', ratio: 1, vb: '0 0 100 100', svg: stkCut('<circle cx="50" cy="50" r="44"/>') + stkRange(12, i => `<path d="M50 6L55 20H45Z" fill="#f7c35f" transform="rotate(${i * 30} 50 50)" stroke="#f7c35f" stroke-width="2" stroke-linejoin="round"/>`) + '<circle cx="50" cy="50" r="24" fill="#f6a93b"/><circle cx="42" cy="47" r="2.4" fill="#7a4a1c"/><circle cx="58" cy="47" r="2.4" fill="#7a4a1c"/><path d="M43 56Q50 62 57 56" fill="none" stroke="#7a4a1c" stroke-width="2.4" stroke-linecap="round"/><circle cx="37" cy="55" r="3.5" fill="#f08a6a" opacity=".6"/><circle cx="63" cy="55" r="3.5" fill="#f08a6a" opacity=".6"/>'},
  cloud: {cat: 'Sky', name: 'Cloud', ratio: 1.4, vb: '0 8 100 72', svg: (() => { const c = 'M26 70C14 70 8 62 8 54C8 45 15 38 24 39C26 28 36 22 46 24C52 16 66 16 72 26C84 25 92 34 92 45C92 57 84 70 72 70Z'; return stkCut(`<path d="${c}"/>`) + `<path d="${c}" fill="#eaf2fb" stroke="#c5d9ee" stroke-width="2"/><circle cx="42" cy="50" r="2.4" fill="#4b5b72"/><circle cx="58" cy="50" r="2.4" fill="#4b5b72"/><path d="M46 56Q50 59 54 56" fill="none" stroke="#4b5b72" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="56" r="3.5" fill="#f4b3c0" opacity=".7"/><circle cx="64" cy="56" r="3.5" fill="#f4b3c0" opacity=".7"/>`; })()},
  rainbow: {cat: 'Sky', name: 'Rainbow', ratio: 1.43, vb: '0 0 100 70', svg: stkCut('<path d="M24 60A26 26 0 0 1 76 60" fill="none" stroke-width="44"/><ellipse cx="14" cy="60" rx="13" ry="8"/><ellipse cx="86" cy="60" rx="13" ry="8"/>') + ['#ef6f6c', '#f6a35b', '#f6d36b', '#7fc28a', '#6aa9e0'].map((c, i) => { const r = 40 - i * 7; return `<path d="M${50 - r} 60A${r} ${r} 0 0 1 ${50 + r} 60" fill="none" stroke="${c}" stroke-width="7.4"/>`; }).join('') + '<ellipse cx="14" cy="60" rx="13" ry="8" fill="#fff" stroke="#e5e8ef" stroke-width="1.5"/><ellipse cx="86" cy="60" rx="13" ry="8" fill="#fff" stroke="#e5e8ef" stroke-width="1.5"/>'},
  sparkle: {cat: 'Sky', name: 'Sparkle', ratio: 1, vb: '0 0 100 100', svg: (() => { const a = 'M46 8C50 36 58 46 86 50C58 54 50 64 46 92C42 64 34 54 6 50C34 46 42 36 46 8Z', b = 'M80 10C81 19 83 21 92 22C83 23 81 25 80 34C79 25 77 23 68 22C77 21 79 19 80 10Z'; return stkCut(`<path d="${a}"/><path d="${b}"/>`) + `<path d="${a}" fill="#f4c650"/><path d="${b}" fill="#f7d77e"/><path d="M46 26C48 40 52 46 62 50" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>`; })()},
  /* Keepsakes */
  coffee: {cat: 'Keepsakes', name: 'Coffee', ratio: 1, vb: '0 0 100 100', svg: stkCut('<path d="M20 40H72V64C72 76 62 84 50 84H42C30 84 20 76 20 64Z"/><path d="M70 46C86 44 88 66 70 68" fill="none" stroke-width="18"/><ellipse cx="46" cy="86" rx="34" ry="7"/><path d="M38 12C33 20 43 24 38 32M52 10C47 18 57 22 52 30" fill="none" stroke-width="12"/>') + '<ellipse cx="46" cy="86" rx="34" ry="7" fill="#e5ddd0"/><path d="M70 46C84 45 85 65 70 66" fill="none" stroke="#efe6d8" stroke-width="7"/><path d="M20 40H72V64C72 76 62 84 50 84H42C30 84 20 76 20 64Z" fill="#f6efe5"/><ellipse cx="46" cy="40" rx="26" ry="5.5" fill="#8a5a3c"/><path d="M46 68C40 64 37 61 37 58C37 55.5 39 54 41 54C43 54 45 55 46 57C47 55 49 54 51 54C53 54 55 55.5 55 58C55 61 52 64 46 68Z" fill="#e2506a"/><path d="M38 12C33 20 43 24 38 32M52 10C47 18 57 22 52 30" fill="none" stroke="#cdbba8" stroke-width="3" stroke-linecap="round"/>'},
  camera: {cat: 'Keepsakes', name: 'Camera', ratio: 1.25, vb: '0 0 100 80', svg: stkCut('<rect x="8" y="22" width="84" height="50" rx="9"/><rect x="18" y="13" width="24" height="14" rx="3"/>') + '<rect x="18" y="13" width="24" height="14" rx="3" fill="#3d3a44"/><rect x="8" y="22" width="84" height="50" rx="9" fill="#ebbd92"/><rect x="8" y="36" width="84" height="18" fill="#cf9f74"/><circle cx="52" cy="47" r="20" fill="#3d3a44"/><circle cx="52" cy="47" r="13" fill="#6c7a96"/><circle cx="52" cy="47" r="7" fill="#3d3a44"/><circle cx="47" cy="42" r="3.5" fill="#fff" opacity=".7"/><rect x="74" y="28" width="11" height="6" rx="2" fill="#fff4d6"/><circle cx="18" cy="30" r="3" fill="#e2506a"/>'},
  plane: {cat: 'Keepsakes', name: 'Paper plane', ratio: 1, vb: '0 0 100 100', svg: stkCut('<path d="M8 50L92 16L66 86L50 62Z"/>') + '<path d="M12 74C20 80 22 88 16 94" fill="none" stroke="#b9a68c" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/><path d="M8 50L92 16L66 86L50 62Z" fill="#fffdf8" stroke="#d9cfc0" stroke-width="1.5" stroke-linejoin="round"/><path d="M50 62L92 16L42 70Z" fill="#ebe3d4"/><path d="M50 62L48 78L58 70" fill="#d8ccb9"/>'},
  stamp: {cat: 'Keepsakes', name: 'Stamp', ratio: .8, vb: '0 0 80 100', svg: (() => { const p = stkScallop(8, 8, 64, 84, 8); return stkCut(`<path d="${p}"/>`, 6) + `<path d="${p}" fill="#fffaf0" stroke="#e5d8c2" stroke-width="1"/><rect x="16" y="16" width="48" height="56" fill="#9cc3d4"/><circle cx="50" cy="30" r="7" fill="#f7d36b"/><path d="M16 72V56L30 40L42 54L50 46L64 60V72Z" fill="#fffaf0"/><path d="M16 72V62L30 50L42 62L50 56L64 66V72Z" fill="#6f9e8c"/><text x="40" y="85" text-anchor="middle" font-family="Georgia,serif" font-size="9" letter-spacing="1.5" fill="#8a3a4a">PAR AVION</text>`; })()},
  ticket: {cat: 'Keepsakes', name: 'Ticket', ratio: 2, vb: '0 0 120 60', svg: (() => { const p = 'M8 8H112V24A6 6 0 0 0 112 36V52H8V36A6 6 0 0 0 8 24Z'; return stkCut(`<path d="${p}"/>`) + `<path d="${p}" fill="#f3c766"/><path d="M88 10V50" stroke="#c78f2e" stroke-width="1.6" stroke-dasharray="3 3"/><text x="48" y="30" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="11" letter-spacing="1.5" fill="#7a4a1c">ADMIT ONE</text><text x="48" y="44" text-anchor="middle" font-family="${STK_FONT}" font-size="13" fill="#7a4a1c">to my heart</text><text x="100" y="35" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#7a4a1c">★</text>`; })()},
  cassette: {cat: 'Keepsakes', name: 'Mixtape', ratio: 1.5, vb: '0 0 120 80', svg: stkCut('<rect x="8" y="8" width="104" height="64" rx="8"/>') + `<rect x="8" y="8" width="104" height="64" rx="8" fill="#3f4a5c"/><rect x="16" y="15" width="88" height="34" rx="4" fill="#f2e6d2"/><rect x="16" y="15" width="88" height="8" rx="4" fill="#e86f6f"/><text x="60" y="41" text-anchor="middle" font-family="${STK_FONT}" font-size="15" fill="#3f4a5c">songs for you</text><path d="M30 72L36 56H84L90 72Z" fill="#56637a"/><circle cx="44" cy="63" r="5" fill="#f2e6d2"/><circle cx="76" cy="63" r="5" fill="#f2e6d2"/>`},
  cake: {cat: 'Keepsakes', name: 'Cake', ratio: 1, vb: '0 0 100 100', svg: stkCut('<rect x="20" y="44" width="60" height="40" rx="6"/><ellipse cx="50" cy="86" rx="40" ry="7"/><rect x="46" y="22" width="8" height="26"/><path d="M50 8C56 16 56 22 50 24C44 22 44 16 50 8Z"/>') + '<ellipse cx="50" cy="86" rx="40" ry="7" fill="#e9e1d6"/><rect x="20" y="44" width="60" height="40" rx="6" fill="#f7d7e0"/><path d="M20 62H80" stroke="#e89bb0" stroke-width="4"/><path d="M20 50C20 46 23 44 26 44H74C77 44 80 46 80 50V54C76 54 76 60 72 60C68 60 68 54 64 54C60 54 60 62 56 62C52 62 52 54 48 54C44 54 44 60 40 60C36 60 36 54 32 54C28 54 28 58 24 58C21 58 20 55 20 54Z" fill="#fffaf4"/><rect x="46" y="24" width="8" height="21" rx="2" fill="#8ec5e8"/><path d="M46 30L54 27M46 36L54 33M46 42L54 39" stroke="#fff" stroke-width="2"/><path d="M50 8C56 16 56 22 50 24C44 22 44 16 50 8Z" fill="#f6b03c"/><circle cx="32" cy="72" r="2.5" fill="#e2506a"/><circle cx="50" cy="74" r="2.5" fill="#6aa9e0"/><circle cx="68" cy="72" r="2.5" fill="#7fc28a"/>'},
  balloon: {cat: 'Keepsakes', name: 'Balloon', ratio: .8, vb: '0 0 80 100', svg: stkCut('<ellipse cx="40" cy="36" rx="27" ry="31"/><path d="M40 68C34 76 46 82 38 96" fill="none" stroke-width="10"/>') + '<path d="M40 68C34 76 46 82 38 96" fill="none" stroke="#a89a8a" stroke-width="1.6"/><ellipse cx="40" cy="36" rx="27" ry="31" fill="#e64d5f"/><path d="M36 66L44 66L40 72Z" fill="#c83a4c"/><ellipse cx="30" cy="24" rx="6" ry="10" fill="#fff" opacity=".4" transform="rotate(25 30 24)"/>'},
  notes: {cat: 'Keepsakes', name: 'Music notes', ratio: 1, vb: '0 0 100 100', svg: (() => { const s = '<ellipse cx="28" cy="76" rx="12" ry="9" transform="rotate(-20 28 76)"/><ellipse cx="72" cy="66" rx="12" ry="9" transform="rotate(-20 72 66)"/><path d="M36 74V24L80 14V64" fill="none" stroke-width="5"/><path d="M36 24L80 14V28L36 38Z"/>'; return stkCut(s.replace('stroke-width="5"', 'stroke-width="14"')) + `<g fill="#6b5a9e" stroke="#6b5a9e">${s}</g>`; })()},
  /* Words */
  withlove: {cat: 'Words', name: 'with love', ...stkLabel('with love', '#fde2e6', '#b03a5b')},
  youme: {cat: 'Words', name: 'you & me', ...stkLabel('you &amp; me', '#e4f0e1', '#3f6e45')},
  remember: {cat: 'Words', name: 'remember?', ...stkLabel('remember?', '#e3ecf8', '#35567f')},
  xoxo: {cat: 'Words', name: 'xoxo', ...stkLabel('xoxo', '#f6c9d3', '#a2304c', 100, 30)},
  thanks: {cat: 'Words', name: 'thank you', ...stkLabel('thank you', '#fff1c9', '#8a5a12')},
  always: {cat: 'Words', name: 'always', ...stkLabel('always', '#efe3f7', '#6b3f8c', 110)},
  bday: {cat: 'Words', name: 'happy birthday', ...stkLabel('happy birthday', '#ffe1cf', '#b4532a', 170)},
  missyou: {cat: 'Words', name: 'miss you', ...stkLabel('miss you', '#e0eef0', '#2f6670', 120)},
  /* Tape */
  tapepink: {cat: 'Tape', name: 'Pink stripes', ...stkTape('#f6b9c8', `<g stroke="#fff" stroke-opacity=".6" stroke-width="5">${stkRange(9, i => `<path d="M${16 + i * 13} 33L${26 + i * 13} 7"/>`)}</g>`)},
  tapemint: {cat: 'Tape', name: 'Mint dots', ...stkTape('#bfe3d4', `<g fill="#fff" fill-opacity=".75">${stkRange(16, i => `<circle cx="${17 + (i % 8) * 15 + (i > 7 ? 7 : 0)}" cy="${i > 7 ? 26 : 14}" r="2.6"/>`)}</g>`)},
  tapekraft: {cat: 'Tape', name: 'Kraft', ...stkTape('#d8b98f', `<g stroke="#b9966a" stroke-opacity=".35" stroke-width="1">${stkRange(7, i => `<path d="M${14 + i * 17} ${10 + (i % 3) * 7}h${8 + (i % 4) * 3}"/>`)}</g>`)},
  tapelilac: {cat: 'Tape', name: 'Lilac grid', ...stkTape('#d9cff0', `<g stroke="#fff" stroke-opacity=".7" stroke-width="1.4">${stkRange(9, i => `<path d="M${18 + i * 13} 7V33"/>`)}<path d="M10 15H130M10 25H130"/></g>`)}
};
const STK_EMOJI = ['💌', '🌷', '🌙', '⭐', '🦋', '🌿', '🎀', '🧸', '🍂', '🕊️', '✨', '🌻', '📷', '☕', '🪐', '❤️'];
const STK_CATS = ['Love', 'Nature', 'Sky', 'Keepsakes', 'Words', 'Tape', 'Emoji'];
let stkTab = 'Love';
function stkSVG(id) { const s = STK[id]; return s ? `<svg class="stk ${s.tape ? 'tape' : ''}" viewBox="${s.vb}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${s.svg}</svg>` : ''; }

/* Sticker positions on letter pages (the "decor" chosen in the questions). */
function stkDecor(d, pos) {
  const L = (d.decor || []).filter(k => STK[k]); if (!L.length) return [];
  const k = pos + 2, a = L[(k * 2) % L.length], b = L.length > 1 ? L[(k * 2 + 1) % L.length] : null, out = [];
  let tapeUsed = false;
  const place = (id, slot) => {
    if (STK[id].tape) { out.push({art: id, x: 37, top: tapeUsed ? null : -2.5, bottom: tapeUsed ? -2.5 : null, w: 26, rot: k % 2 ? -3 : 4}); tapeUsed = true; }
    else out.push({art: id, ...slot});
  };
  place(a, k % 2 ? {x: 81, top: -4, w: 18, rot: 9} : {x: -4, top: -4, w: 17, rot: -8});
  if (b && b !== a) place(b, k % 2 ? {x: -5, bottom: -4, w: 16, rot: -10} : {x: 83, bottom: -4, w: 16, rot: 8});
  return out;
}

/* ---------- Studio integration ---------- */
canvasMarkup = function (p, edit = false) {
  return `<div class="canvas-paper" style="background-color:${safeColor(p.paper)}">${p.items.map((o, i) => {
    const n = (v, def) => Number.isFinite(Number(v)) ? Number(v) : def;
    const art = o.type === 'sticker' && STK[o.art];
    const body = o.type === 'image' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(o.src || '') ? `<img draggable="false" src="${esc(o.src)}" alt="Scrapbook decoration">`
      : art ? stkSVG(o.art) : `<div class="object-text">${esc(o.text)}</div>`;
    return `<div class="canvas-object ${edit && selected === i ? 'chosen' : ''} ${o.type === 'sticker' ? 'canvas-sticker' : ''} ${art ? 'art-sticker' : ''}" style="left:${n(o.x, 0)}%;top:${n(o.y, 0)}%;width:${n(o.w, 20)}%;height:${n(o.h, 20)}%;transform:rotate(${n(o.angle, 0)}deg);font-size:${n(o.size, 22) / 6.4}cqw;color:${safeColor(o.color)};font-family:${fonts.includes(o.font) ? o.font : 'Georgia'}" ${edit ? `onpointerdown="dragObject(event,${i})" ondblclick="editObject(event,${i})"` : ''}>${body}${edit && selected === i ? '<span class="resize-knob" onpointerdown="dragObject(event,' + i + ',true)"></span>' : ''}</div>`;
  }).join('')}</div>`;
};
objectControls = function () {
  const o = page().items[selected];
  if (!o) return '<p>Select an object to customise it. Double-click text to write.</p>';
  const plain = o.type === 'image' || (o.type === 'sticker' && STK[o.art]);
  return `<div class="eyebrow">Selected ${plain && o.type === 'sticker' ? 'sticker' : 'object'}</div><label>Rotation</label><input type="range" min="-180" max="180" value="${Number(o.angle) || 0}" onchange="changeObject('angle',Number(this.value))">${!plain ? `<label>Text size</label><input type="range" min="12" max="90" value="${Number(o.size) || 22}" onchange="changeObject('size',Number(this.value))"><label>Ink</label><input type="color" value="${safeColor(o.color)}" onchange="changeObject('color',this.value)"><label>Font</label><select onchange="changeObject('font',this.value)">${fonts.map(f => `<option ${f === o.font ? 'selected' : ''}>${f}</option>`).join('')}</select>` : ''}<div class="canvas-actions"><button onclick="layer(-1)">Send back</button><button onclick="layer(1)">Bring forward</button><button onclick="duplicateObject()">Duplicate</button><button onclick="deleteObject()">Delete</button></div>`;
};
const stkBaseEdit = editObject;
editObject = function (e, i) { const o = page().items[i]; if (o?.type === 'sticker' && STK[o.art]) return; return stkBaseEdit(e, i); };
function stkAdd(id) {
  const s = STK[id]; if (!s) return;
  checkpoint(); const p = page(), w = s.tape ? 30 : s.cat === 'Words' ? 30 : 20, h = w * .8 / s.ratio;
  const k = p.items.length % 5;
  p.items.push({type: 'sticker', art: id, text: '', x: Math.min(100 - w, 30 + k * 6), y: Math.min(100 - h, 30 + k * 6), w, h, angle: Math.round(Math.random() * 16 - 8)});
  selected = p.items.length - 1; save(); redraw();
}
function stkAddEmoji(t) {
  checkpoint(); const p = page();
  p.items.push({type: 'sticker', text: t, x: 40, y: 40, w: 14, h: 11.2, size: 48, angle: 0, color: '#49352d', font: 'Georgia'});
  selected = p.items.length - 1; save(); redraw();
}
function stkPicker(onPick = 'stkAdd', chosen = null) {
  const items = stkTab === 'Emoji' ? STK_EMOJI.map(e => `<button type="button" class="stk-tile emoji" onclick="stkAddEmoji('${e}')" aria-label="Emoji ${e}">${e}</button>`).join('')
    : Object.entries(STK).filter(([, s]) => s.cat === stkTab).map(([k, s]) => `<button type="button" class="stk-tile ${s.tape || s.cat === 'Words' ? 'wide' : ''} ${chosen?.includes(k) ? 'on' : ''}" onclick="${onPick}('${k}')" title="${esc(s.name)}" aria-label="${esc(s.name)} sticker" ${chosen ? `aria-pressed="${chosen.includes(k)}"` : ''}>${stkSVG(k)}</button>`).join('');
  const cats = chosen ? STK_CATS.filter(c => c !== 'Emoji') : STK_CATS;
  return `<div class="stk-picker" data-pick="${onPick}"><div class="stk-tabs" role="tablist">${cats.map(c => `<button type="button" role="tab" aria-selected="${c === stkTab}" class="${c === stkTab ? 'on' : ''}" onclick="stkTab='${c}';stkRefresh()">${c}</button>`).join('')}</div><div class="stk-grid">${items}</div></div>`;
}
function stkRefresh() { const el = document.querySelector('.stk-picker'); if (!el) return; const pick = el.dataset.pick; el.outerHTML = pick === 'stkAdd' ? stkPicker() : stkPicker(pick, typeof askChosenStickers === 'function' ? askChosenStickers() : []); }

// New pages created in the studio carry the stickers chosen in the questions.
const stkBasePage = page;
page = function (d = draft, tab = studioTab, i = idx) {
  const o = pageOwner(d, tab, i), k = pageKey(tab), had = !!o?.[k];
  const p = stkBasePage(d, tab, i);
  if (!had && d.decor?.length) {
    const pos = tab === 'opening' ? -1 : tab === 'ending' ? d.scenes.length : i;
    for (const s of stkDecor(d, pos)) {
      const st = STK[s.art], h = s.w * .8 / st.ratio;
      p.items.push({type: 'sticker', art: s.art, text: '', x: Math.max(0, Math.min(100 - s.w, s.x)), y: s.top != null ? Math.max(0, s.top + 2) : Math.max(0, 100 - h - 2), w: s.w, h, angle: s.rot});
    }
  }
  return p;
};

const stkBaseStudio = studio;
studio = function () {
  stkBaseStudio();
  const grid = document.querySelector('.canvas-stickers'); if (grid) grid.outerHTML = stkPicker();
  document.querySelectorAll('.canvas-tools button').forEach(b => {
    const t = b.textContent;
    if (t.includes('Photo')) b.textContent = '▧ Photo';
    if (t.includes('Soundtrack')) { b.onclick = null; b.setAttribute('onclick', 'openSound()'); b.textContent = draft.music ? '♫ ' + (draft.music === 'Custom song' ? (draft.musicName || 'Your song') : draft.music) : '♫ Add music'; }
    if (t.includes('AI')) { b.onclick = null; b.setAttribute('onclick', "const d=document.querySelector('#ai-drawer');d.open=true;d.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>document.querySelector('#chat-input')?.focus(),400)"); }
  });
  document.querySelector('#sound-drawer')?.remove();
};
