/* ################################################################
   stickers2.js
   ################################################################ */
/* ==================================================================
   Dearloom (v15 stage 2) · More stickers
   Vintage post, garden, seaside, night sky and hand-drawn doodles,
   so every theme has stickers that belong with it.
   ================================================================== */
{
  const cut = stkCut, R = stkRange, f1 = v => v.toFixed(1);
  const add = (cat, list) => { for (const [k, name, ratio, vb, svg] of list) STK[k] = {cat, name, ratio, vb, svg}; };
  const pol = (cx, cy, r, n, rot = 0) => R(n, i => { const a = rot + i / n * Math.PI * 2; return `${i ? 'L' : 'M'}${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}`; }) + 'Z';

  add('Vintage', [
    ['postmark', 'Postmark', 1.5, '0 0 150 100', cut('<circle cx="50" cy="50" r="42"/><rect x="88" y="26" width="58" height="48" rx="4"/>') +
      `<circle cx="50" cy="50" r="38" fill="none" stroke="#5a4a6e" stroke-width="3.5" opacity=".85"/><circle cx="50" cy="50" r="28" fill="none" stroke="#5a4a6e" stroke-width="2" opacity=".85"/>
       <text x="50" y="47" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#5a4a6e" letter-spacing="1">DEAR</text><text x="50" y="61" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#5a4a6e" letter-spacing="1">LOOM</text>
       ${R(5, i => `<path d="M92 ${34 + i * 8}C104 ${30 + i * 8} 118 ${38 + i * 8} 144 ${34 + i * 8}" fill="none" stroke="#5a4a6e" stroke-width="2.6" opacity=".85"/>`)}`],
    ['airmail', 'Par avion', 2.6, '0 0 130 50', cut('<rect x="4" y="6" width="122" height="38" rx="3"/>') +
      `<rect x="4" y="6" width="122" height="38" rx="3" fill="#fffdf6"/><clipPath id="stkAm"><rect x="4" y="6" width="122" height="38" rx="3"/></clipPath><g clip-path="url(#stkAm)">${R(16, i => `<path d="M${i * 9 - 10} 6l-10 38h5l10-38z" fill="${i % 2 ? '#c8384a' : '#2f4a7a'}"/>`)}</g>
       <rect x="14" y="12" width="102" height="26" fill="#fffdf6"/><text x="65" y="23" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="10" fill="#2f4a7a">Par avion</text><text x="65" y="34" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="8.5" letter-spacing="2" fill="#2f4a7a">AIR MAIL</text>`],
    ['key', 'Old key', 2.2, '0 0 132 60', cut('<circle cx="28" cy="30" r="22"/><rect x="44" y="24" width="80" height="12"/><rect x="100" y="30" width="22" height="22"/>') +
      `<circle cx="28" cy="30" r="18" fill="none" stroke="#c99a3c" stroke-width="8"/><circle cx="28" cy="30" r="18" fill="none" stroke="#e8c372" stroke-width="2.5"/><rect x="44" y="26" width="78" height="8" rx="3" fill="#c99a3c"/><path d="M104 34h6v14h-6zM114 34h6v10h-6z" fill="#c99a3c"/><path d="M46 28h74" stroke="#f1d58f" stroke-width="1.6"/>`],
    ['compass', 'Compass', 1, '0 0 100 100', cut('<circle cx="50" cy="50" r="44"/>') +
      `<circle cx="50" cy="50" r="40" fill="#f6ead2" stroke="#9a7a46" stroke-width="3"/><circle cx="50" cy="50" r="32" fill="none" stroke="#c9ad7a" stroke-width="1.2"/>${R(16, i => { const a = i * Math.PI / 8; return `<path d="M${f1(50 + Math.cos(a) * 32)} ${f1(50 + Math.sin(a) * 32)}L${f1(50 + Math.cos(a) * (i % 4 ? 36 : 39))} ${f1(50 + Math.sin(a) * (i % 4 ? 36 : 39))}" stroke="#9a7a46" stroke-width="1.6"/>`; })}
       <path d="M50 18L57 50L50 82L43 50Z" fill="#d7c4a0"/><path d="M50 18L57 50H43Z" fill="#b8384a"/><path d="M18 50L50 43L82 50L50 57Z" fill="#c9ad7a" opacity=".7"/><circle cx="50" cy="50" r="4" fill="#5a4630"/><text x="50" y="15" text-anchor="middle" font-family="Georgia,serif" font-size="9" fill="#5a4630">N</text>`],
    ['quill', 'Quill', .8, '0 0 80 100', cut('<path d="M68 6C40 14 22 40 16 74L22 76C34 48 52 26 70 10Z"/><path d="M14 72L8 96L22 78Z"/>') +
      `<path d="M68 6C40 14 22 40 16 74L22 76C34 48 52 26 70 10Z" fill="#f4efe4" stroke="#cfc4ae" stroke-width="1.5"/>${R(7, i => `<path d="M${f1(62 - i * 7)} ${f1(14 + i * 9)}l${-8 + i} ${2 + i}" stroke="#cfc4ae" stroke-width="1.2"/>`)}<path d="M66 9C44 22 28 46 19 75" fill="none" stroke="#a8977a" stroke-width="1.6"/><path d="M15 73L9 95L21 78Z" fill="#3a2e28"/>`],
    ['postage', 'Rose stamp', .82, '0 0 82 100', cut('<rect x="4" y="4" width="74" height="92"/>') +
      `<path d="${stkScallop(6, 6, 70, 88, 6)}" fill="#fffdf6"/><rect x="13" y="13" width="56" height="62" fill="#e9b9b5"/><circle cx="41" cy="40" r="13" fill="#c9465c"/><path d="M41 30c6 3 7 10 1 13c-6-2-8-8-1-13z" fill="#e0707f"/><path d="M41 53v16M41 62c-6-2-9-6-9-10c5 1 8 4 9 10zM41 60c5-3 8-6 8-10c-5 2-7 5-8 10z" stroke="#5c8a54" stroke-width="2.2" fill="#6fa463"/>
       <text x="41" y="88" text-anchor="middle" font-family="Georgia,serif" font-size="9" fill="#7a4a3a">2 ✳ PENCE</text>`],
    ['wax2', 'Gold seal', 1, '0 0 100 100', (() => { const w = stkWave(50, 50, 40, 3, 13); return cut(`<path d="${w}"/>`) + `<path d="${w}" fill="#c9962e"/><circle cx="50" cy="50" r="27" fill="none" stroke="#9c711c" stroke-width="3"/><path d="${STK_HEART}" transform="translate(30 31) scale(.4)" fill="#f2d27e"/><ellipse cx="34" cy="30" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-35 34 30)"/>`; })()],
    ['ticket2', 'Cinema ticket', 2.2, '0 0 132 60', cut('<rect x="4" y="6" width="124" height="48" rx="4"/>') +
      `<path d="M4 10a4 4 0 0 1 4-4h116a4 4 0 0 1 4 4v12a8 8 0 0 0 0 16v12a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V38a8 8 0 0 0 0-16Z" fill="#f2c94c"/><path d="M98 8v44" stroke="#c49a2a" stroke-width="1.6" stroke-dasharray="3 3"/>
       <text x="51" y="28" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="12" letter-spacing="2" fill="#6b3d1e">ADMIT ONE</text><text x="51" y="44" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="9" fill="#6b3d1e">to our story</text><text x="114" y="35" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#6b3d1e" transform="rotate(-90 114 31)">No 1</text>`]
  ]);

  add('Garden', [
    ['lavender', 'Lavender', .6, '0 0 60 100', cut('<path d="M30 96V30" stroke-width="14"/><ellipse cx="30" cy="22" rx="12" ry="20"/>') +
      `<path d="M30 96V34M30 70c-8-6-12-14-12-22M30 80c8-6 12-12 12-20" stroke="#6b8f5a" stroke-width="2.4" fill="none"/>${R(10, i => { const y = 40 - i * 3.8, s = i % 2 ? 1 : -1; return `<ellipse cx="${30 + s * 4}" cy="${f1(y)}" rx="4" ry="6" fill="${i % 3 ? '#9b7fc4' : '#b49ad8'}" transform="rotate(${s * 25} ${30 + s * 4} ${f1(y)})"/>`; })}`],
    ['fern', 'Pressed fern', .7, '0 0 70 100', cut('<path d="M35 96C33 60 36 30 42 6" stroke-width="18"/>') +
      `<path d="M35 96C33 60 36 30 42 6" fill="none" stroke="#5c7d4a" stroke-width="2.2"/>${R(11, i => { const y = 88 - i * 7.5, x = 34.5 + i * .65, w = 20 - i * 1.4; return `<path d="M${f1(x)} ${f1(y)}c${f1(-w * .5)} -6 ${f1(-w)} -4 ${f1(-w)} 1c${f1(w * .5)} 3 ${f1(w * .8)} 2 ${f1(w)} -1zM${f1(x)} ${f1(y)}c${f1(w * .5)} -6 ${f1(w)} -4 ${f1(w)} 1c${f1(-w * .5)} 3 ${f1(-w * .8)} 2 ${f1(-w)} -1z" fill="${i % 2 ? '#7fa46a' : '#8db577'}"/>`; })}`],
    ['rose', 'Rose', 1, '0 0 100 100', cut('<circle cx="50" cy="44" r="30"/><path d="M50 70v26" stroke-width="12"/>') +
      `<path d="M50 70v26" stroke="#5c8a54" stroke-width="3"/><path d="M50 84c-10-2-16-8-18-16c10 0 16 6 18 16z" fill="#6fa463"/><circle cx="50" cy="44" r="26" fill="#d94a64"/><path d="M50 22c12 2 20 12 18 24c-6-8-14-10-18-10s-12 2-18 10c-2-12 6-22 18-24z" fill="#e8667e"/><path d="M42 44c2-8 14-10 18-2c-2 8-10 10-14 6c4 0 6-2 6-4c-3-2-7-2-10 0z" fill="#b8344d"/><path d="M28 50c6 10 16 14 22 14s16-4 22-14" fill="none" stroke="#b8344d" stroke-width="2"/>`],
    ['butterfly', 'Butterfly', 1.2, '0 0 120 100', cut('<ellipse cx="38" cy="38" rx="30" ry="26"/><ellipse cx="82" cy="38" rx="30" ry="26"/><ellipse cx="42" cy="72" rx="20" ry="18"/><ellipse cx="78" cy="72" rx="20" ry="18"/>') +
      `<path d="M58 50C40 10 10 14 12 34C14 52 40 56 58 52Z" fill="#7fb7e0"/><path d="M62 50C80 10 110 14 108 34C106 52 80 56 62 52Z" fill="#7fb7e0"/><path d="M58 54C40 58 24 72 32 84C42 94 56 76 58 60Z" fill="#a6cdea"/><path d="M62 54C80 58 96 72 88 84C78 94 64 76 62 60Z" fill="#a6cdea"/>
       <circle cx="30" cy="30" r="5" fill="#fff" opacity=".7"/><circle cx="90" cy="30" r="5" fill="#fff" opacity=".7"/><rect x="57" y="34" width="6" height="44" rx="3" fill="#3d3a4a"/><path d="M59 36C54 24 50 20 46 18M61 36C66 24 70 20 74 18" stroke="#3d3a4a" stroke-width="1.8" fill="none"/>`],
    ['bee', 'Bee', 1.15, '0 0 115 100', cut('<ellipse cx="58" cy="58" rx="40" ry="30"/><ellipse cx="46" cy="26" rx="18" ry="16"/><ellipse cx="74" cy="26" rx="18" ry="16"/>') +
      `<ellipse cx="46" cy="28" rx="15" ry="13" fill="#e6f2fb" stroke="#b9d3e6" stroke-width="1.5"/><ellipse cx="72" cy="28" rx="15" ry="13" fill="#e6f2fb" stroke="#b9d3e6" stroke-width="1.5"/><ellipse cx="58" cy="60" rx="36" ry="26" fill="#f5c542"/><clipPath id="stkBee"><ellipse cx="58" cy="60" rx="36" ry="26"/></clipPath><g clip-path="url(#stkBee)" fill="#3a2e28"><rect x="38" y="30" width="10" height="60"/><rect x="58" y="30" width="10" height="60"/><rect x="78" y="30" width="10" height="60"/></g><circle cx="27" cy="56" r="3" fill="#3a2e28"/>`],
    ['leaf', 'Autumn leaf', 1, '0 0 100 100', cut('<path d="M50 8L60 30L82 24L72 46L92 54L70 64L76 86L54 76L50 96L46 76L24 86L30 64L8 54L28 46L18 24L40 30Z"/>') +
      `<path d="M50 8L60 30L82 24L72 46L92 54L70 64L76 86L54 76L50 96L46 76L24 86L30 64L8 54L28 46L18 24L40 30Z" fill="#d9773a"/><path d="M50 20V94M50 54L78 32M50 54L22 32M50 68L74 74M50 68L26 74" stroke="#a9502a" stroke-width="2" fill="none"/>`]
  ]);

  add('Seaside', [
    ['shell', 'Shell', 1.05, '0 0 105 100', cut('<path d="M52 92C20 92 8 60 10 40C30 10 74 10 94 40C96 60 84 92 52 92Z"/>') +
      `<path d="M52 88C24 88 12 60 14 42C32 14 72 14 90 42C92 60 80 88 52 88Z" fill="#f7c9b4"/>${R(7, i => { const a = -Math.PI * .92 + i * Math.PI * .14; return `<path d="M52 86L${f1(52 + Math.cos(a) * 44)} ${f1(80 + Math.sin(a) * 56)}" stroke="#e39b85" stroke-width="2.6"/>`; })}<path d="M38 86h28l-4 8H42z" fill="#e39b85"/>`],
    ['starfish', 'Starfish', 1, '0 0 100 100', (() => { const p = stkStar(50, 54, 44, 18); return cut(`<path d="${p}" stroke-width="12"/>`) + `<path d="${p}" fill="#f29a5e" stroke="#f29a5e" stroke-width="8" stroke-linejoin="round"/>${R(14, i => `<circle cx="${f1(50 + Math.cos(i * 2.3) * (6 + i * 1.8))}" cy="${f1(54 + Math.sin(i * 2.3) * (6 + i * 1.8))}" r="1.8" fill="#fbd0b0"/>`)}`; })()],
    ['anchor', 'Anchor', .85, '0 0 85 100', cut('<circle cx="42" cy="16" r="12"/><rect x="36" y="20" width="12" height="70"/><path d="M8 62C10 86 30 94 42 94S74 86 76 62" stroke-width="18" fill="none"/>') +
      `<g fill="none" stroke="#2f4a7a" stroke-width="6" stroke-linecap="round"><circle cx="42" cy="15" r="8"/><path d="M42 23V92M26 36H58M10 62C12 84 30 92 42 92S72 84 74 62"/></g><path d="M4 66L10 56L16 66ZM68 66L74 56L80 66Z" fill="#2f4a7a"/>`],
    ['lighthouse', 'Lighthouse', .62, '0 0 62 100', cut('<path d="M18 96L24 30H38L44 96Z"/><rect x="20" y="12" width="22" height="20"/>') +
      `<path d="M18 96L24 32H38L44 96Z" fill="#fffaf0"/><path d="M20.5 70L22.5 52H39.5L41.5 70ZM19 86l1-8h22l1 8z" fill="#c8384a"/><rect x="21" y="18" width="20" height="14" rx="2" fill="#2f3b52"/><rect x="25" y="20" width="12" height="10" fill="#ffd56b"/><path d="M19 18L31 8L43 18Z" fill="#c8384a"/><path d="M41 22L62 14V32Z" fill="#ffe9a8" opacity=".6"/>`],
    ['sailboat', 'Sailboat', 1, '0 0 100 100', cut('<path d="M50 8V74H14ZM56 18V74H88Z"/><path d="M8 76H92L80 92H20Z"/>') +
      `<path d="M50 10V72H16Z" fill="#fffaf0" stroke="#d9cfbe" stroke-width="1.5"/><path d="M56 20V72H86Z" fill="#e9eef5" stroke="#cfd6e0" stroke-width="1.5"/><path d="M52 6V76" stroke="#7a5a3a" stroke-width="3"/><path d="M8 76H92L80 92H20Z" fill="#c8384a"/><path d="M14 82H86" stroke="#fffaf0" stroke-width="2.5"/>`],
    ['wave', 'Little wave', 2, '0 0 120 60', cut('<path d="M6 50C20 20 44 10 62 20C76 28 72 46 60 44C52 42 54 32 62 32C84 30 104 40 114 50Z"/>') +
      `<path d="M6 50C20 20 44 10 62 20C76 28 72 46 60 44C52 42 54 32 62 32C84 30 104 40 114 50Z" fill="#5fa9cf"/><path d="M14 46C26 28 44 20 58 26" fill="none" stroke="#bfe2f2" stroke-width="3" stroke-linecap="round"/>`]
  ]);

  add('Night', [
    ['constellation', 'Constellation', 1.3, '0 0 130 100', cut('<rect x="6" y="6" width="118" height="88" rx="44"/>') +
      `<rect x="6" y="6" width="118" height="88" rx="44" fill="#1d2550"/><path d="M24 64L46 40L70 52L92 26L112 42" fill="none" stroke="#c9d3ff" stroke-width="1.6" stroke-dasharray="2 3"/>${[[24, 64], [46, 40], [70, 52], [92, 26], [112, 42]].map(([x, y], i) => `<path d="${stkStar(x, y, i === 3 ? 7 : 5, i === 3 ? 2.6 : 2)}" fill="#fff3c4"/>`).join('')}${R(12, i => `<circle cx="${18 + (i * 37) % 96}" cy="${16 + (i * 23) % 70}" r=".9" fill="#fff"/>`)}`],
    ['planet', 'Ringed planet', 1.4, '0 0 140 100', cut('<circle cx="70" cy="50" r="34"/><ellipse cx="70" cy="54" rx="64" ry="16"/>') +
      `<ellipse cx="70" cy="54" rx="62" ry="14" fill="none" stroke="#e8c57d" stroke-width="5"/><circle cx="70" cy="50" r="30" fill="#c9a0e0"/><path d="M42 44c18 4 38 4 56 0M44 58c16 4 36 4 52 0" stroke="#b07fcf" stroke-width="5" fill="none"/><path d="M8 54C20 66 120 66 132 54" fill="none" stroke="#e8c57d" stroke-width="5"/>`],
    ['comet', 'Shooting star', 1.8, '0 0 140 78', cut('<path d="M8 66L100 24L118 36Z"/><circle cx="112" cy="26" r="18"/>') +
      `<path d="M10 64L100 24L112 38Z" fill="#fff0c2" opacity=".7"/><path d="M30 58L102 28L110 36Z" fill="#ffe08a"/><path d="${stkStar(112, 28, 16, 7)}" fill="#f7c948" stroke="#f7c948" stroke-width="3" stroke-linejoin="round"/>`],
    ['crescent', 'Moon & stars', 1, '0 0 100 100', cut('<circle cx="50" cy="50" r="44"/>') +
      `<circle cx="50" cy="50" r="42" fill="#232c5c"/><path d="M58 20A30 30 0 1 0 80 66A24 24 0 1 1 58 20Z" fill="#f6d66b"/><path d="${stkStar(30, 28, 6, 2.4)}" fill="#fff3c4"/><path d="${stkStar(76, 30, 4, 1.6)}" fill="#fff3c4"/><path d="${stkStar(26, 70, 3.5, 1.4)}" fill="#fff3c4"/>`]
  ]);

  add('Doodles', [
    ['dheart', 'Scribble heart', 1, '0 0 100 100', `<path d="M50 84C24 66 12 52 14 36C16 22 30 16 40 22C46 26 50 32 50 36C52 28 58 20 68 18C80 16 90 26 86 42C82 58 66 70 52 82C40 74 26 62 22 46" fill="none" stroke="#d6455e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`],
    ['darrow', 'Curly arrow', 2, '0 0 140 70', `<path d="M8 52C30 60 50 50 54 34C58 18 40 14 36 28C32 44 62 52 88 44C104 38 116 30 128 20M112 18L128 20L124 36" fill="none" stroke="#3a2e28" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`],
    ['dswirl', 'Swirl', 1, '0 0 100 100', `<path d="M50 52C50 46 58 46 58 52C58 60 46 62 42 54C36 44 46 32 58 34C72 36 76 54 68 64C58 78 34 74 28 58C20 38 38 18 60 20" fill="none" stroke="#7a6ab0" stroke-width="4.5" stroke-linecap="round"/>`],
    ['dsparkle', 'Doodle sparkles', 1.3, '0 0 130 100', `<g fill="none" stroke="#e0a526" stroke-width="4" stroke-linecap="round"><path d="M40 20V60M20 40H60M28 28l24 24M52 28L28 52"/><path d="M96 54v24M84 66h24"/><path d="M106 18v12M100 24h12"/></g>`],
    ['dunder', 'Underline', 4, '0 0 200 50', `<path d="M8 30C50 18 110 16 192 24M20 40C70 32 130 32 180 36" fill="none" stroke="#d6455e" stroke-width="4.5" stroke-linecap="round"/>`],
    ['dflower', 'Doodle flower', 1, '0 0 100 100', `<g fill="none" stroke="#3a2e28" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="38" r="8"/>${R(6, i => `<path d="M50 38C${f1(50 + Math.cos(i * 1.047 - .4) * 30)} ${f1(38 + Math.sin(i * 1.047 - .4) * 30)} ${f1(50 + Math.cos(i * 1.047 + .4) * 30)} ${f1(38 + Math.sin(i * 1.047 + .4) * 30)} 50 38"/>`)}<path d="M50 46C48 64 52 80 50 96M50 76C40 70 34 72 30 66C40 64 46 68 50 76"/></g>`]
  ]);

  add('Words', [
    ['dearyou', 'dear you', 2.6, '0 0 130 50', stkLabel('dear you,', '#fff6e8', '#7a3d47').svg],
    ['forever', 'forever', 2.6, '0 0 130 50', stkLabel('forever', '#2f4a7a', '#fdf3dc').svg],
    ['wishyou', 'wish you were here', 3.6, '0 0 180 50', stkLabel('wish you were here', '#e9f3f6', '#2f5d72', 180, 22).svg],
    ['openme', 'open me', 2.6, '0 0 130 50', stkLabel('open me ♥', '#f7d3dc', '#8a2f45').svg]
  ]);

  add('Tape', [
    ['tapegold', 'Gold foil', 3.5, '0 0 140 40', stkTape('#e3c27a', `<path d="${STK_TAPE}" fill="url(#stkGold)" opacity=".8"/><defs><linearGradient id="stkGold" x1="0" x2="1"><stop offset="0" stop-color="#f6e2a8"/><stop offset=".5" stroke-color="#d4a94e" stop-color="#c79a3e"/><stop offset="1" stop-color="#f2d98f"/></linearGradient></defs>`).svg],
    ['tapenavy', 'Star tape', 3.5, '0 0 140 40', stkTape('#2e3b6e', R(7, i => `<path d="${stkStar(14 + i * 19, 20, 4.5, 2)}" fill="#f2d98f"/>`)).svg],
    ['tapeflower', 'Floral tape', 3.5, '0 0 140 40', stkTape('#f3e4d2', R(6, i => `<circle cx="${16 + i * 22}" cy="20" r="5" fill="#e88aa0"/><circle cx="${16 + i * 22}" cy="20" r="2" fill="#f7d46b"/><path d="M${24 + i * 22} 24c3-6 6-6 8-3" stroke="#7fa46a" stroke-width="2" fill="none"/>`)).svg]
  ]);
  for (const k of ['tapegold', 'tapenavy', 'tapeflower']) STK[k].tape = true;
  for (const c of ['Vintage', 'Garden', 'Seaside', 'Night', 'Doodles']) if (!STK_CATS.includes(c)) STK_CATS.splice(STK_CATS.length - 1, 0, c);
}
