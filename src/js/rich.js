/* ==================================================================
   Dearloom (v13) · Rich text (a proper word processor)
   Paragraph styles, fonts, sizes, colours, highlight, bold/italic/
   underline/strikethrough, alignment, lists, indents, line spacing,
   drop caps and links. Formatted text is stored as cleaned HTML next
   to a plain-text copy (used for emails, AI and word counts), and is
   cleaned again whenever it's shown.
   ================================================================== */

const RT_FONTS = [['Book serif', "'Literata', Georgia, serif"], ['Soft serif', "'Fraunces', Georgia, serif"], ['Romantic serif', "'Cormorant Garamond', Georgia, serif"], ['Old-style', "'EB Garamond', Georgia, serif"], ['Handwritten', "'Caveat', 'Segoe Script', cursive"], ['Calligraphy', "'Pinyon Script', cursive"], ['Classic', 'Georgia, serif'], ['Clean', "system-ui, -apple-system, 'Segoe UI', sans-serif"], ['Typewriter', "'Courier New', ui-monospace, monospace"]];
const RT_SIZES = [12, 14, 16, 18, 21, 24, 28, 32, 40, 48, 60, 72];
const RT_BASE = 21;
const RT_COLORS = ['#2e231b', '#5a4636', '#8e2f3c', '#b4532a', '#9a6b22', '#2f4a35', '#1f3550', '#6b3f8c', '#ffffff'];
const RT_HIGHLIGHTS = ['transparent', '#fff1a8', '#fde2e6', '#e4f0e1', '#e3ecf8', '#f1e3d0'];

/* ---------- Cleaning ---------- */
const RT_BLOCK = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL', 'LI']);
const RT_INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SPAN', 'MARK', 'A', 'BR', 'SUB', 'SUP']);
const rtColorOk = v => /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|transparent)$/i.test(v.trim());
function rtStyle(el, block) {
  const s = el.style, out = [];
  if (s.color && rtColorOk(s.color)) out.push('color:' + s.color);
  if (s.backgroundColor && rtColorOk(s.backgroundColor) && s.backgroundColor !== 'transparent') out.push('background-color:' + s.backgroundColor);
  if (s.fontFamily) { const f = RT_FONTS.find(([, v]) => v.split(',')[0].replace(/['"]/g, '').trim().toLowerCase() === s.fontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase()); if (f) out.push('font-family:' + f[1]); }
  if (s.fontSize) { const m = s.fontSize.match(/^([\d.]+)(em|px|rem)$/); if (m) { const em = m[2] === 'px' ? +m[1] / RT_BASE : +m[1]; if (em >= .4 && em <= 5) out.push('font-size:' + (+em.toFixed(3)) + 'em'); } }
  if (s.fontWeight && /^(bold|[6-9]00|normal|400)$/.test(s.fontWeight)) out.push('font-weight:' + s.fontWeight);
  if (s.fontStyle && /^(italic|normal)$/.test(s.fontStyle)) out.push('font-style:' + s.fontStyle);
  if (s.textDecorationLine && /^(underline|line-through|underline line-through|none)$/.test(s.textDecorationLine)) out.push('text-decoration:' + s.textDecorationLine);
  if (block) {
    if (/^(left|center|right|justify)$/.test(s.textAlign)) out.push('text-align:' + s.textAlign);
    if (s.lineHeight && /^[\d.]+$/.test(s.lineHeight) && +s.lineHeight >= 1 && +s.lineHeight <= 3) out.push('line-height:' + s.lineHeight);
    const ml = s.marginLeft.match(/^([\d.]+)(px|em)$/); if (ml) { const em = ml[2] === 'px' ? +ml[1] / 16 : +ml[1]; if (em > 0 && em <= 8) out.push('margin-left:' + (+em.toFixed(2)) + 'em'); }
  }
  return out.join(';');
}
function rtClean(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html'), root = doc.body.firstElementChild;
  const walk = node => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 3) continue;
      if (ch.nodeType !== 1) { ch.remove(); continue; }
      let el = ch, tag = el.tagName;
      if (tag === 'FONT') {
        const span = doc.createElement('span');
        if (el.getAttribute('face')) span.style.fontFamily = el.getAttribute('face');
        if (el.getAttribute('color')) span.style.color = el.getAttribute('color');
        if (el.style.fontSize) span.style.fontSize = el.style.fontSize;
        while (el.firstChild) span.appendChild(el.firstChild); el.replaceWith(span); el = span; tag = 'SPAN';
      }
      if (!RT_BLOCK.has(tag) && !RT_INLINE.has(tag)) { if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH|NOSCRIPT|TITLE|META|LINK|IMG|VIDEO|AUDIO|FORM|INPUT|BUTTON|TEXTAREA|SELECT)$/.test(tag)) { el.remove(); continue; } const frag = doc.createDocumentFragment(); while (el.firstChild) frag.appendChild(el.firstChild); el.replaceWith(frag); walk(node); return; }
      const style = rtStyle(el, RT_BLOCK.has(tag)), drop = el.classList.contains('dropcap'), href = el.getAttribute('href');
      for (const a of [...el.attributes]) el.removeAttribute(a.name);
      if (style) el.setAttribute('style', style);
      if (drop && /^(P|DIV)$/.test(tag)) el.className = 'dropcap';
      if (tag === 'A') { if (href && /^(https?:|mailto:)/i.test(href.trim())) { el.setAttribute('href', href.trim()); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer'); } else { const frag = doc.createDocumentFragment(); while (el.firstChild) frag.appendChild(el.firstChild); el.replaceWith(frag); continue; } }
      walk(el);
    }
  };
  walk(root);
  while (root.lastElementChild && /^(P|DIV)$/.test(root.lastElementChild.tagName) && !root.lastElementChild.textContent.trim()) root.lastElementChild.remove();
  root.querySelectorAll('p:empty,div:empty').forEach(e => e.remove());
  return root.innerHTML.replace(/(<br>\s*){3,}/g, '<br><br>').trim();
}
function rtFromText(t) {
  t = String(t ?? '').replace(/\r/g, ''); if (!t.trim()) return '';
  return t.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
}
function rtText(html) {
  const d = document.createElement('div'); d.innerHTML = rtClean(html);
  d.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  d.querySelectorAll('p,div,h1,h2,h3,blockquote,li').forEach(b => b.append('\n\n'));
  return d.textContent.replace(/\n{3,}/g, '\n\n').trim();
}
/* For the readers: each block fades in, one after another. */
function rtRender(html, c) {
  const d = document.createElement('div'); d.innerHTML = rtClean(html);
  for (const ch of [...d.childNodes]) { if (ch.nodeType === 3) { if (!ch.textContent.trim()) continue; const p = document.createElement('p'); ch.replaceWith(p); p.appendChild(ch); } }
  for (const el of d.children) { el.classList.add('rv'); el.style.setProperty('--i', c.i); c.i += 4; }
  return `<div class="rt-out">${d.innerHTML}</div>`;
}
/* Picks rich text when there is any, otherwise the plain text. */
function rtOr(html, text, c) { return html && rtText(html).trim() ? rtRender(html, c) : jrInk(text, c); }

/* ---------- Editing ---------- */
const RT = {el: null, range: null, cp: false};
function rtEditor(field, html, text, ph, cls = '') {
  const v = html && html.trim() ? rtClean(html) : rtFromText(text);
  return `<div class="rt ${cls} ${v ? '' : 'empty'}" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true" data-field="${field}" data-ph="${esc(ph)}" onfocus="rtFocus(this)" oninput="rtInput(this)" onblur="rtBlur(this)" onpaste="rtPaste(event)">${v}</div>`;
}
function rtSet(el, html) {
  const f = el.dataset.field, clean = rtClean(html), text = rtText(clean);
  if (f === 'intro') { draft.introHtml = clean; draft.intro = text; }
  else if (f === 'ending') { draft.endingHtml = clean; draft.ending = text; }
  else if (f === 'body') { const s = draft.scenes[idx]; s.bodyHtml = clean; s.body = text; }
  else if (f.startsWith('item:')) { const o = page().items[+f.slice(5)]; if (o) { o.html = clean; o.text = text; } }
}
function rtFocus(el) { RT.el = el; RT.cp = false; document.querySelector('#rt-bar')?.classList.add('active'); rtSync(); }
function rtInput(el) {
  if (!RT.cp) { checkpoint(); RT.cp = true; }
  el.classList.toggle('empty', !el.textContent.trim() && !el.querySelector('li'));
  rtNormalize(el); rtSet(el, el.innerHTML); if (typeof stSaved === 'function') stSaved(); else save();
}
function rtBlur(el) { rtSet(el, el.innerHTML); save(); }
function rtPaste(e) {
  e.preventDefault();
  const html = e.clipboardData.getData('text/html'), text = e.clipboardData.getData('text/plain');
  document.execCommand('insertHTML', false, html ? rtClean(html) : rtFromText(text) || esc(text));
}
function rtNormalize(el) {
  el.querySelectorAll('font').forEach(f => { const s = document.createElement('span'); if (f.face) s.style.fontFamily = f.face; if (f.color) s.style.color = f.color; const sz = f.getAttribute('size'); if (sz && RT.pendingSize) s.style.fontSize = RT.pendingSize; while (f.firstChild) s.appendChild(f.firstChild); f.replaceWith(s); });
  RT.pendingSize = null;
}
document.addEventListener('selectionchange', () => {
  const sel = getSelection(); if (!sel.rangeCount || !RT.el) return;
  const r = sel.getRangeAt(0); if (RT.el.contains(r.commonAncestorContainer)) { RT.range = r.cloneRange(); rtSync(); }
});
function rtRestore() { if (!RT.el) return false; RT.el.focus({preventScroll: true}); if (RT.range) { const s = getSelection(); s.removeAllRanges(); s.addRange(RT.range); } return true; }
function rtCmd(cmd, val = null) {
  if (!rtRestore()) return notice('Click into some text first.');
  document.execCommand('styleWithCSS', false, !['bold', 'italic', 'underline', 'strikeThrough'].includes(cmd));
  document.execCommand(cmd, false, val);
  rtInput(RT.el); rtSync();
}
function rtBlock(tag) { rtCmd('formatBlock', tag); }
function rtFont(v) { if (!v) return; rtCmd('fontName', v); }
function rtSize(n) { if (!n) return; if (!rtRestore()) return; RT.pendingSize = (+n / RT_BASE).toFixed(3) + 'em'; document.execCommand('styleWithCSS', false, false); document.execCommand('fontSize', false, '7'); RT.el.querySelectorAll('font[size="7"]').forEach(f => { const s = document.createElement('span'); s.style.fontSize = RT.pendingSize; while (f.firstChild) s.appendChild(f.firstChild); f.replaceWith(s); }); RT.pendingSize = null; rtInput(RT.el); }
function rtBlocksInSel() {
  if (!RT.el || !RT.range) return [];
  const all = [...RT.el.querySelectorAll('p,div,h1,h2,h3,blockquote,li')].filter(b => RT.range.intersectsNode(b) && !b.querySelector('p,div,h1,h2,h3,blockquote,li'));
  if (!all.length) { document.execCommand('formatBlock', false, 'p'); return [...RT.el.querySelectorAll('p')].filter(b => RT.range.intersectsNode(b)); }
  return all;
}
function rtSpacing(v) { if (!rtRestore()) return; checkpoint(); rtBlocksInSel().forEach(b => { b.style.lineHeight = v; }); rtInput(RT.el); }
function rtDropcap() { if (!rtRestore()) return; checkpoint(); const b = rtBlocksInSel()[0]; if (b) { if (/^(P|DIV)$/.test(b.tagName)) b.classList.toggle('dropcap'); else notice('Drop caps work on normal paragraphs.'); } rtInput(RT.el); }
function rtLink() {
  if (!rtRestore()) return;
  const cur = getSelection().anchorNode?.parentElement?.closest('a');
  const url = prompt('Link address (https://…)', cur?.getAttribute('href') || 'https://'); if (url === null) return;
  if (!url.trim() || url.trim() === 'https://') return rtCmd('unlink');
  if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) return notice('Links need to start with https:// or mailto:');
  rtCmd('createLink', url.trim());
}
function rtClear() { rtCmd('removeFormat'); rtCmd('formatBlock', 'p'); }
function rtSync() {
  const bar = document.querySelector('#rt-bar'); if (!bar) return;
  const q = c => { try { return document.queryCommandState(c); } catch (e) { return false; } };
  bar.querySelectorAll('[data-state]').forEach(b => { const on = q(b.dataset.state); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  let blk = ''; try { blk = (document.queryCommandValue('formatBlock') || '').toLowerCase(); } catch (e) {}
  const sel = bar.querySelector('.rt-style'); if (sel) sel.value = ['h1', 'h2', 'h3', 'blockquote'].includes(blk) ? blk : 'p';
}
const RT_ICON = {
  b: '<b>B</b>', i: '<i>I</i>', u: '<u>U</u>', s: '<s>S</s>',
  left: '<svg viewBox="0 0 20 20"><path d="M3 5h14M3 9h9M3 13h14M3 17h9"/></svg>', center: '<svg viewBox="0 0 20 20"><path d="M3 5h14M5.5 9h9M3 13h14M5.5 17h9"/></svg>', right: '<svg viewBox="0 0 20 20"><path d="M3 5h14M8 9h9M3 13h14M8 17h9"/></svg>', justify: '<svg viewBox="0 0 20 20"><path d="M3 5h14M3 9h14M3 13h14M3 17h14"/></svg>',
  ul: '<svg viewBox="0 0 20 20"><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="11" r="1.2"/><circle cx="4" cy="16" r="1.2"/><path d="M8 6h9M8 11h9M8 16h9"/></svg>', ol: '<svg viewBox="0 0 20 20"><path d="M8 6h9M8 11h9M8 16h9"/><text x="1.5" y="8" font-size="6">1</text><text x="1.5" y="13" font-size="6">2</text><text x="1.5" y="18" font-size="6">3</text></svg>',
  outdent: '<svg viewBox="0 0 20 20"><path d="M9 5h8M9 9h8M9 13h8M3 17h14M6 8l-3 2.5L6 13"/></svg>', indent: '<svg viewBox="0 0 20 20"><path d="M9 5h8M9 9h8M9 13h8M3 17h14M3 8l3 2.5L3 13"/></svg>',
  link: '<svg viewBox="0 0 20 20"><path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"/></svg>',
  clear: '<svg viewBox="0 0 20 20"><path d="M4 5h11M9.5 5l-3 11M13 12l5 5M18 12l-5 5"/></svg>', undo: '<svg viewBox="0 0 20 20"><path d="M7 12 3 8l4-4M3 8h9a5 5 0 0 1 0 10H9"/></svg>', redo: '<svg viewBox="0 0 20 20"><path d="m13 12 4-4-4-4M17 8H8a5 5 0 0 0 0 10h3"/></svg>'
};
function rtBar() {
  const btn = (act, ic, label, state) => `<button type="button" class="rt-b" onmousedown="event.preventDefault()" onclick="${act}" aria-label="${label}" title="${label}"${state ? ` data-state="${state}"` : ''}>${ic}</button>`;
  const swatches = (list, cmd, label) => `<div class="rt-pop"><button type="button" class="rt-b" onmousedown="event.preventDefault()" onclick="this.parentElement.classList.toggle('open')" aria-label="${label}" title="${label}">${cmd === 'foreColor' ? '<span class="rt-a">A</span>' : '<span class="rt-hl">ab</span>'}</button><div class="rt-sw">${list.map(c => `<button type="button" onmousedown="event.preventDefault()" onclick="rtCmd('${cmd}','${c}');this.closest('.rt-pop').classList.remove('open')" style="background:${c === 'transparent' ? 'repeating-linear-gradient(45deg,#fff 0 3px,#ddd 3px 6px)' : c}" aria-label="${c === 'transparent' ? 'None' : c}"></button>`).join('')}<label class="rt-custom" title="Custom colour"><input type="color" onmousedown="event.stopPropagation()" onchange="rtCmd('${cmd}',this.value)"></label></div></div>`;
  return `<div class="rt-bar" id="rt-bar" role="toolbar" aria-label="Text formatting">
    <select class="rt-style" aria-label="Paragraph style" onchange="rtBlock(this.value)"><option value="p">Body text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option></select>
    <select class="rt-font" aria-label="Font" onchange="rtFont(this.value);this.selectedIndex=0"><option value="">Font</option>${RT_FONTS.map(([n, v]) => `<option value="${esc(v.split(',')[0].replace(/'/g, ''))}" style="font-family:${esc(v)}">${n}</option>`).join('')}</select>
    <select class="rt-size" aria-label="Text size" onchange="rtSize(this.value);this.selectedIndex=0"><option value="">Size</option>${RT_SIZES.map(n => `<option value="${n}">${n}</option>`).join('')}</select>
    <span class="rt-sep"></span>${btn("rtCmd('bold')", RT_ICON.b, 'Bold (Ctrl+B)', 'bold')}${btn("rtCmd('italic')", RT_ICON.i, 'Italic (Ctrl+I)', 'italic')}${btn("rtCmd('underline')", RT_ICON.u, 'Underline (Ctrl+U)', 'underline')}${btn("rtCmd('strikeThrough')", RT_ICON.s, 'Strikethrough', 'strikeThrough')}
    ${swatches(RT_COLORS, 'foreColor', 'Text colour')}${swatches(RT_HIGHLIGHTS, 'hiliteColor', 'Highlight')}
    <span class="rt-sep"></span>${btn("rtCmd('justifyLeft')", RT_ICON.left, 'Align left', 'justifyLeft')}${btn("rtCmd('justifyCenter')", RT_ICON.center, 'Align centre', 'justifyCenter')}${btn("rtCmd('justifyRight')", RT_ICON.right, 'Align right', 'justifyRight')}${btn("rtCmd('justifyFull')", RT_ICON.justify, 'Justify', 'justifyFull')}
    <span class="rt-sep"></span>${btn("rtCmd('insertUnorderedList')", RT_ICON.ul, 'Bullet list', 'insertUnorderedList')}${btn("rtCmd('insertOrderedList')", RT_ICON.ol, 'Numbered list', 'insertOrderedList')}${btn("rtCmd('outdent')", RT_ICON.outdent, 'Decrease indent')}${btn("rtCmd('indent')", RT_ICON.indent, 'Increase indent')}
    <select class="rt-lh" aria-label="Line spacing" onchange="rtSpacing(this.value);this.selectedIndex=0"><option value="">Spacing</option><option value="1.2">Tight</option><option value="1.5">Normal</option><option value="1.75">Relaxed</option><option value="2">Double</option></select>
    <span class="rt-sep"></span><button type="button" class="rt-b rt-word" onmousedown="event.preventDefault()" onclick="rtDropcap()" title="Drop cap">Drop cap</button>${btn('rtLink()', RT_ICON.link, 'Link')}${btn('rtClear()', RT_ICON.clear, 'Clear formatting')}
    <span class="rt-sep"></span>${btn("rtCmd('undo')", RT_ICON.undo, 'Undo typing (Ctrl+Z)')}${btn("rtCmd('redo')", RT_ICON.redo, 'Redo typing')}
  </div>`;
}
document.addEventListener('mousedown', e => { if (!e.target.closest('.rt-pop')) document.querySelectorAll('.rt-pop.open').forEach(p => p.classList.remove('open')); });

/* ---------- Photos: shrink on the way in, so letters stay small and quick to save ---------- */
function imgShrink(f, done, max = 1600) {
  if (!f) return;
  if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return notice('Use a PNG, JPEG, WebP or GIF photo.');
  if (f.size > 25e6) return notice('That photo is over 25 MB. Choose a smaller one.');
  const asIs = () => { if (f.size > 5e6) return notice('GIFs must be under 5 MB.'); const r = new FileReader(); r.onerror = () => notice('Could not read that image.'); r.onload = () => done(r.result); r.readAsDataURL(f); };
  if (f.type === 'image/gif') return asIs();
  const url = URL.createObjectURL(f), im = new Image();
  im.onerror = () => { URL.revokeObjectURL(url); notice('Could not read that image.'); };
  im.onload = () => {
    URL.revokeObjectURL(url);
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    if (f.type === 'image/png') { g.drawImage(im, 0, 0, w, h); let out = cv.toDataURL('image/webp', .86); if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/png'); return done(out); }
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); done(cv.toDataURL('image/jpeg', .85));
  };
  im.src = url;
}
