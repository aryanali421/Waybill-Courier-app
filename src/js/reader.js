/* ################################################################
   sound.js
   ################################################################ */
/* ==================================================================
   Dearloom (v11) · Soundtrack
   Gentle generated songs (warm pads, a music-box melody, soft echo
   and room reverb) plus a picker you can actually see and preview.
   ================================================================== */

const SONGS = {
  'Daydream':      {mood: 'Soft, hopeful and a little dreamy', bpm: 74, key: 60, scale: [0, 2, 4, 7, 9], prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]]},
  'Moonlight':     {mood: 'Slow and tender, for late nights', bpm: 58, key: 57, scale: [0, 3, 5, 7, 10], bright: 1700, density: .8, prog: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 10]]},
  'Warm memories': {mood: 'Nostalgic, like old photographs', bpm: 66, key: 65, scale: [0, 2, 4, 7, 9], prog: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]]},
  'Golden hour':   {mood: 'Bright and light, a sunny walk', bpm: 88, key: 62, scale: [0, 2, 4, 7, 9], bright: 3200, density: 1.25, prog: [[0, 4, 7, 14], [-5, -1, 2, 7], [-3, 0, 4, 9], [-7, -3, 0, 5]]},
  'Lullaby':       {mood: 'Gentle as a music box', bpm: 54, key: 67, scale: [0, 2, 4, 7, 9], bright: 2000, density: .75, prog: [[0, 4, 7], [-7, -3, 0], [-3, 0, 4], [-5, -1, 2]]}
};
function sndReverb(ctx) {
  const len = Math.floor(ctx.sampleRate * 2.8), b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  const v = ctx.createConvolver(); v.buffer = b; return v;
}
const sndBasePlay = playMusic;
playMusic = function (name, d = draft) {
  const S = SONGS[name]; if (!S) return sndBasePlay(name, d);
  stopMusic(); musicMuted = false;
  musicTarget = Math.max(0, Math.min(1, Number(d.musicVolume ?? 0.35)));
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ctx = audioCtx = new AC(); ctx.resume().catch(() => {});
  masterGain = ctx.createGain(); masterGain.gain.setValueAtTime(0, ctx.currentTime); masterGain.gain.linearRampToValueAtTime(musicTarget, ctx.currentTime + 2.2); masterGain.connect(ctx.destination);
  const bus = ctx.createGain(), lp = ctx.createBiquadFilter(), rv = sndReverb(ctx), wet = ctx.createGain();
  lp.type = 'lowpass'; lp.frequency.value = S.bright || 2600; wet.gain.value = .6;
  bus.connect(lp); lp.connect(masterGain); lp.connect(rv); rv.connect(wet); wet.connect(masterGain);
  const box = ctx.createGain(), dl = ctx.createDelay(1), fb = ctx.createGain(), dlw = ctx.createGain();
  dl.delayTime.value = 60 / S.bpm * .75; fb.gain.value = .3; dlw.gain.value = .25;
  box.connect(bus); box.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dlw); dlw.connect(rv); dlw.connect(masterGain);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const pad = (m, t, dur) => { for (const [type, det, g] of [['triangle', -7, .02], ['sine', 6, .024]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = det; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 1.4); v.gain.setValueAtTime(g, t + dur - .3); v.gain.linearRampToValueAtTime(0, t + dur + 1.6); o.connect(v); v.connect(bus); o.start(t); o.stop(t + dur + 1.7); } };
  const pluck = (m, t, g = .055) => { for (const [mult, gg] of [[1, 1], [2, .22], [3, .07]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m) * mult; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * gg, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + 1.9 / mult + .25); o.connect(v); v.connect(box); o.start(t); o.stop(t + 2.3); } };
  const bass = (m, t, dur) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz(m); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.075, t + .08); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v); v.connect(bus); o.start(t); o.stop(t + dur + .1); };
  const beat = 60 / S.bpm; let next = ctx.currentTime + .15, step = 0, last = null;
  const sched = () => {
    if (audioCtx !== ctx) return;
    while (next < ctx.currentTime + .6) {
      const pos = step % 8, ch = S.prog[Math.floor(step / 8) % S.prog.length];
      if (pos === 0) { ch.forEach(n => pad(S.key + n, next, beat * 4)); bass(S.key + ch[0] - 24, next, beat * 3.4); }
      if (pos === 4) bass(S.key + ch[0] - 24 + (Math.random() < .5 ? 0 : 7), next, beat * 2.4);
      const chance = (pos === 0 ? .8 : pos % 2 === 0 ? .45 : .16) * (S.density || 1);
      if (Math.random() < chance) {
        const c = [...new Set([...ch.map(n => S.key + n + 12), ...S.scale.map(n => S.key + n + 12), ...S.scale.map(n => S.key + n + 24)])].filter(x => x >= S.key + 9 && x <= S.key + 29).sort((a, b) => a - b);
        let i = last == null ? Math.floor(c.length / 2) : c.reduce((bi, x, k) => Math.abs(x - last) < Math.abs(c[bi] - last) ? k : bi, 0);
        if (pos === 0) { const tones = ch.map(n => S.key + n + 12); const near = c.findIndex(x => tones.some(t => (x - t) % 12 === 0) && Math.abs(x - (last ?? x)) <= 5); if (near >= 0) i = near; }
        else i = Math.max(0, Math.min(c.length - 1, i + Math.round(Math.random() * 4 - 2)));
        last = c[i]; pluck(last, next + (pos % 2 ? beat * .03 : 0));
      }
      next += beat / 2; step++;
    }
  };
  sched(); musicTimer = setInterval(sched, 100);
};

/* ---------- The picker ---------- */
const SP = {playing: null, obj: null};
const spObj = () => SP.obj || draft;
function spSave() { if (SP.obj) { if (typeof askSave === 'function') askSave(); } else save(); }
function soundPicker() {
  const o = spObj(), cur = o.music || '', playing = musicActive() ? SP.playing : null;
  const list = [['', 'No music', 'Let the words speak for themselves']].concat(Object.entries(SONGS).map(([k, s]) => [k, k, s.mood]));
  if (o.musicFile) list.push(['Custom song', o.musicName || 'Your song', 'Uploaded by you']);
  return `<div class="sp" id="sp"><div class="sp-list">${list.map(([k, n, m]) => `<div class="sp-item ${cur === k ? 'on' : ''} ${playing === k && k ? 'playing' : ''}"><button type="button" class="sp-pick" onclick="spChoose(${esc(JSON.stringify(k))})" aria-pressed="${cur === k}"><span class="sp-dot" aria-hidden="true"></span><span><b>${esc(n)}</b><small>${esc(m)}</small></span></button>${k ? `<button type="button" class="sp-play" aria-label="${playing === k ? 'Stop' : 'Preview'} ${esc(n)}" onclick="spPreview(${esc(JSON.stringify(k))})">${playing === k ? '<i class="sp-bars"><i></i><i></i><i></i></i>' : '▶'}</button>` : ''}</div>`).join('')}</div>
    <label class="sp-upload"><span>＋ Upload your own song</span><small>MP3, M4A, WAV or OGG · up to 10 MB · only use music you have the right to share</small><input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" onchange="spUpload(this.files[0])"></label>
    <label class="sp-vol-label">Volume</label><input class="sp-vol" type="range" min="0" max="1" step="0.05" value="${Number(o.musicVolume ?? 0.35)}" oninput="spVolume(this.value)">
    <p class="sp-note">Starts softly when they break the seal, and loops through the whole journey.</p></div>`;
}
function spRefresh() { const el = document.querySelector('#sp'); if (el) el.outerHTML = soundPicker(); const b = [...document.querySelectorAll('.canvas-tools button')].find(x => x.getAttribute('onclick') === 'openSound()'); if (b) b.textContent = draft.music ? '♫ ' + (draft.music === 'Custom song' ? (draft.musicName || 'Your song') : draft.music) : '♫ Add music'; }
function spPreview(k) { if (SP.playing === k && musicActive()) { stopMusic(); SP.playing = null; } else { playMusic(k, spObj()); SP.playing = musicActive() ? k : null; } spRefresh(); }
function spChoose(k) { const o = spObj(); o.music = k; spSave(); if (k) { playMusic(k, o); SP.playing = musicActive() ? k : null; } else { stopMusic(); SP.playing = null; } spRefresh(); }
function spVolume(v) { const o = spObj(); o.musicVolume = Number(v); musicTarget = o.musicVolume; if (songAudio) songAudio.volume = o.musicVolume; if (masterGain && audioCtx && !musicMuted) masterGain.gain.setTargetAtTime(o.musicVolume, audioCtx.currentTime, .05); spSave(); }
function spUpload(f) {
  if (!f) return; if (f.size > 10000000) return notice('Choose an audio file under 10 MB.');
  const ext = f.name.split('.').pop().toLowerCase(), types = {mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac'}, mime = types[ext] || f.type;
  if (!/^audio\/[a-z0-9.+-]+$/i.test(mime)) return notice('Choose a supported audio file.');
  const r = new FileReader(); r.onerror = () => notice('Could not read that audio file.');
  r.onload = () => { const o = spObj(); o.musicFile = r.result.replace(/^data:[^;]*;/, 'data:' + mime + ';'); o.musicName = f.name; o.musicStart = 0; o.musicEnd = 0; spChoose('Custom song'); };
  r.readAsDataURL(f);
}
function openSound() {
  closeSound(true);
  document.body.insertAdjacentHTML('beforeend', `<div class="sp-modal" onclick="if(event.target===this)closeSound()"><div class="sp-box" role="dialog" aria-modal="true" aria-labelledby="sp-title"><div class="sp-head"><div><div class="eyebrow">The soundtrack</div><h3 id="sp-title">Choose a song for your journey</h3></div><button class="sp-x" onclick="closeSound()" aria-label="Close">✕</button></div>${soundPicker()}<div class="sp-foot"><button class="primary" onclick="closeSound()">Done</button></div></div></div>`);
  document.querySelector('.sp-box .sp-pick')?.focus();
}
function closeSound(silent) { const m = document.querySelector('.sp-modal'); if (!m) return; m.remove(); if (!silent) { stopMusic(); SP.playing = null; } }
addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.sp-modal')) closeSound(); });
designExtras = () => soundPicker();
testMusic = function () { if (musicActive()) stopMusic(); else playMusic(draft.music, draft); };

/* ==================================================================
   v12 · Choose which part of your own song plays
   A waveform with two handles (start and end), a preview of just
   that part, and fade in / fade out. Used everywhere the song plays.
   ================================================================== */
const sndCustomBase = playMusic;
playMusic = function (name, d = draft) {
  if (name !== 'Custom song') return sndCustomBase(name, d);
  stopMusic(); musicMuted = false;
  musicTarget = Math.max(0, Math.min(1, Number(d.musicVolume ?? 0.35)));
  if (!/^data:audio\/[a-z0-9.+-]+;base64,/i.test(d.musicFile || '')) return notice('No valid custom song attached.');
  const a = songAudio = new Audio(d.musicFile); a.preload = 'auto'; a.volume = 0;
  const st = Math.max(0, Number(d.musicStart) || 0), en = Number(d.musicEnd) || 0;
  const fi = d.musicFadeIn === false ? 0 : 2, fo = d.musicFadeOut === false ? 0 : 2.5;
  const seek = () => { try { if (a.currentTime < st - .2 || a.currentTime > st + .5) a.currentTime = st; } catch (e) {} };
  a.addEventListener('loadedmetadata', seek, {once: true});
  const tick = () => {
    if (songAudio !== a) return;
    const end = en > st ? Math.min(en, a.duration || en) : (a.duration || 0), t = a.currentTime;
    let v = musicTarget;
    if (fi) v *= Math.min(1, Math.max(0, (t - st) / fi));
    if (fo && end) v *= Math.min(1, Math.max(0, (end - t) / fo));
    a.volume = Math.max(0, Math.min(1, v));
    if (end && (t >= end - .04 || a.ended)) { a.currentTime = st; if (a.paused) a.play().catch(() => {}); }
    fadeFrame = requestAnimationFrame(tick);
  };
  a.play().then(() => { if (songAudio !== a) return; seek(); fadeFrame = requestAnimationFrame(tick); }).catch(() => { if (songAudio !== a) return; stopMusic(); musicMuted = true; updateMusicButton(); notice('The song could not start. Tap the music button to try again.'); });
};

const WAVE = {key: '', peaks: null, dur: 0, busy: false};
const fmtTime = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
function spWaveMarkup(o) {
  return `<div class="sp-trim" id="sp-trim"><p class="sp-trim-h">Choose the part that plays</p>
    <div class="sp-wave" id="sp-wave" role="group" aria-label="Song waveform. Drag the handles to choose the start and end."><canvas></canvas><div class="sp-sel"></div><button type="button" class="sp-h s" aria-label="Start point"></button><button type="button" class="sp-h e" aria-label="End point"></button><i class="sp-head"></i><span class="sp-wave-msg">Reading your song…</span></div>
    <div class="sp-times"><span>Starts <b id="sp-st">${fmtTime(o.musicStart)}</b></span><button type="button" class="sp-trim-play" onclick="spTrimPreview()">${SP.playing === 'Custom song' && musicActive() ? '❚❚ Stop' : '▶ Play this part'}</button><span>Ends <b id="sp-en">${o.musicEnd ? fmtTime(o.musicEnd) : 'at the end'}</b></span></div>
    <div class="sp-fades"><label><input type="checkbox" ${o.musicFadeIn === false ? '' : 'checked'} onchange="spObj().musicFadeIn=this.checked;spSave()"> Fade in</label><label><input type="checkbox" ${o.musicFadeOut === false ? '' : 'checked'} onchange="spObj().musicFadeOut=this.checked;spSave()"> Fade out before it loops</label></div></div>`;
}
const spBasePicker = soundPicker;
soundPicker = function () {
  const o = spObj(); let h = spBasePicker();
  if (o.music === 'Custom song' && o.musicFile) { h = h.replace('<label class="sp-upload">', spWaveMarkup(o) + '<label class="sp-upload">'); setTimeout(spWaveMount, 0); }
  return h;
};
async function spWaveMount() {
  const box = document.querySelector('#sp-wave'); if (!box) return;
  const o = spObj(), key = (o.musicName || '') + ':' + (o.musicFile || '').length;
  if (WAVE.key !== key) {
    if (WAVE.busy) return; WAVE.busy = true;
    try {
      const buf = await (await fetch(o.musicFile)).arrayBuffer();
      const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC();
      const audio = await new Promise((res, rej) => ctx.decodeAudioData(buf, res, rej)); ctx.close?.();
      const ch = audio.getChannelData(0), n = 240, step = Math.floor(ch.length / n), peaks = [];
      for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < (i + 1) * step; j += 32) m = Math.max(m, Math.abs(ch[j] || 0)); peaks.push(m); }
      const max = Math.max(...peaks) || 1; WAVE.peaks = peaks.map(p => p / max); WAVE.dur = audio.duration; WAVE.key = key;
    } catch (e) { WAVE.busy = false; const m = box.querySelector('.sp-wave-msg'); if (m) m.textContent = 'Couldn’t read this file’s waveform, but it will still play.'; return; }
    WAVE.busy = false;
  }
  if (!o.musicEnd || o.musicEnd > WAVE.dur) o.musicEnd = 0;
  spWaveDraw(); spWaveBind();
}
function spWaveDraw() {
  const box = document.querySelector('#sp-wave'); if (!box || !WAVE.peaks) return;
  box.querySelector('.sp-wave-msg')?.remove();
  const cv = box.querySelector('canvas'), r = box.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height);
  const o = spObj(), d = WAVE.dur, s = (o.musicStart || 0) / d, e = (o.musicEnd || d) / d, n = WAVE.peaks.length, bw = r.width / n;
  const css = getComputedStyle(box), on = css.getPropertyValue('--wave-on').trim() || '#d4a95a', off = css.getPropertyValue('--wave-off').trim() || 'rgba(160,140,110,.35)';
  WAVE.peaks.forEach((p, i) => { const x = i * bw, h = Math.max(2, p * (r.height - 10)), f = (i + .5) / n; g.fillStyle = f >= s && f <= e ? on : off; g.fillRect(x + bw * .2, (r.height - h) / 2, Math.max(1, bw * .6), h); });
  box.style.setProperty('--s', s * 100 + '%'); box.style.setProperty('--e', e * 100 + '%');
  document.querySelector('#sp-st').textContent = fmtTime(o.musicStart);
  document.querySelector('#sp-en').textContent = o.musicEnd ? fmtTime(o.musicEnd) : 'at the end (' + fmtTime(d) + ')';
}
function spWaveBind() {
  const box = document.querySelector('#sp-wave'); if (!box || box.dataset.bound) return; box.dataset.bound = 1;
  const at = ev => { const r = box.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * WAVE.dur; };
  box.addEventListener('pointerdown', ev => {
    if (!WAVE.peaks) return; ev.preventDefault();
    const o = spObj(), t = at(ev), end = o.musicEnd || WAVE.dur;
    const which = ev.target.classList.contains('s') ? 's' : ev.target.classList.contains('e') ? 'e' : Math.abs(t - (o.musicStart || 0)) <= Math.abs(t - end) ? 's' : 'e';
    const move = e2 => { const v = at(e2), cur = spObj(), en = cur.musicEnd || WAVE.dur; if (which === 's') cur.musicStart = Math.round(Math.min(v, en - 3) * 10) / 10; else { const x = Math.round(Math.max(v, (cur.musicStart || 0) + 3) * 10) / 10; cur.musicEnd = x >= WAVE.dur - .2 ? 0 : x; } cur.musicStart = Math.max(0, cur.musicStart || 0); spWaveDraw(); };
    move(ev); box.setPointerCapture?.(ev.pointerId);
    const up = () => { box.removeEventListener('pointermove', move); box.removeEventListener('pointerup', up); spSave(); if (SP.playing === 'Custom song' && musicActive()) spTrimPreview(true); };
    box.addEventListener('pointermove', move); box.addEventListener('pointerup', up);
  });
  box.querySelectorAll('.sp-h').forEach(h => h.addEventListener('keydown', ev => {
    if (!['ArrowLeft', 'ArrowRight'].includes(ev.key)) return; ev.preventDefault();
    const o = spObj(), dlt = (ev.key === 'ArrowLeft' ? -1 : 1) * (ev.shiftKey ? 5 : 1);
    if (h.classList.contains('s')) o.musicStart = Math.max(0, Math.min((o.musicEnd || WAVE.dur) - 3, (o.musicStart || 0) + dlt));
    else { const x = Math.max((o.musicStart || 0) + 3, (o.musicEnd || WAVE.dur) + dlt); o.musicEnd = x >= WAVE.dur ? 0 : x; }
    spWaveDraw(); spSave();
  }));
  addEventListener('resize', spWaveDraw);
}
function spTrimPreview(restart) {
  const btn = document.querySelector('.sp-trim-play');
  if (!restart && SP.playing === 'Custom song' && musicActive()) { stopMusic(); SP.playing = null; if (btn) btn.textContent = '▶ Play this part'; return; }
  playMusic('Custom song', spObj()); SP.playing = 'Custom song'; if (btn) btn.textContent = '❚❚ Stop';
  const head = () => { const h = document.querySelector('#sp-wave .sp-head'); if (!h) return; if (!songAudio || SP.playing !== 'Custom song') { h.style.opacity = 0; return; } h.style.opacity = 1; h.style.left = (songAudio.currentTime / WAVE.dur * 100) + '%'; requestAnimationFrame(head); };
  requestAnimationFrame(head);
}

;
/* ################################################################
   journey.js
   ################################################################ */
window.dlCalm = window.dlCalm || (() => { try { return localStorage.getItem('unfoldCalm') === '1'; } catch (e) { return false; } });
/* ==================================================================
   Dearloom (v10) · The Journey
   One continuous world the reader travels through: night when the
   envelope arrives, sunrise when the seal breaks, a full day across
   the chapters, and dusk for the final letter.
   Loaded after app.js and replaces the V9 reader.
   ================================================================== */

const JR = {pos: -2, opened: false, busy: false, revealDone: true, timers: [], history: [], seen: new Set(), world: null, fx: null, fxMode: 'fireflies', nightTarget: 1};
const jrReduced = () => (typeof dlCalm === 'function' && dlCalm());
const jrN = () => viewData?.scenes?.length || 0;
function jrLater(fn, ms) { const t = setTimeout(fn, jrReduced() ? 0 : ms); JR.timers.push(t); return t; }
function jrClear() { JR.timers.forEach(clearTimeout); JR.timers = []; }

const JR_DISPLAY = "'Fraunces',Georgia,serif";
const JR_HAND = "'Caveat',Georgia,serif";
function jrFont(f) { return f === 'cursive' ? JR_HAND : f === 'sans-serif' ? "system-ui,-apple-system,'Segoe UI',sans-serif" : JR_DISPLAY; }

/* ---------- Light: palettes along the day ---------- */
const JR_PAL = {
  night:   {sky1:'#0b1230', sky2:'#2a2d57', far:'#262d52', mid:'#1a2042', near:'#0c1026', glow:'#f7e6bf', night:1},
  dawn:    {sky1:'#34406f', sky2:'#f1a98f', far:'#7d6f93', mid:'#4f4d72', near:'#24223a', glow:'#ffd9a8', night:.3},
  morning: {sky1:'#7fb4e0', sky2:'#fbe4c8', far:'#a7b6c8', mid:'#7a9884', near:'#38503f', glow:'#fff3d6', night:0},
  golden:  {sky1:'#e7b677', sky2:'#fbe3bd', far:'#c79e7d', mid:'#97775a', near:'#47372b', glow:'#fff0c8', night:0},
  sunset:  {sky1:'#4e3566', sky2:'#f2926a', far:'#9a5b78', mid:'#633a55', near:'#2b1829', glow:'#ffc48a', night:.22},
  dusk:    {sky1:'#120f2c', sky2:'#9b4f72', far:'#43325b', mid:'#2c2245', near:'#130c20', glow:'#ffd6a0', night:.85},
  rose:    {sky1:'#d98aa3', sky2:'#fbd9d6', far:'#c597a8', mid:'#a0697f', near:'#5a3245', glow:'#fff0f0', night:0},
  forest:  {sky1:'#8fb39a', sky2:'#e8efd8', far:'#93ad94', mid:'#58775c', near:'#24382a', glow:'#f6f3d0', night:.05},
  rain:    {sky1:'#5d6d7d', sky2:'#aebdc8', far:'#7d8c99', mid:'#56677a', near:'#27313d', glow:'#e8eef2', night:.2}
};
const JR_ATM = {parchment:'golden', golden:'golden', midnight:'night', rose:'rose', forest:'forest', rain:'rain'};
const JR_ARC = [['dawn',0], ['morning',.32], ['golden',.66], ['sunset',1]];
const jrHex = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16));
function jrMix(a, b, t) { const x = jrHex(a), y = jrHex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function jrBlend(A, B, t) { const o = {}; for (const k in A) o[k] = typeof A[k] === 'number' ? A[k] + (B[k] - A[k]) * t : jrMix(A[k], B[k], t); return o; }
function jrPageOf(pos) { const d = viewData, N = jrN(); return pos < 0 ? d.openingCanvas : pos >= N ? d.endingCanvas : d.scenes[pos]?.canvas; }
function jrPalette(pos) {
  const N = jrN(), p = jrPageOf(pos); let pal, mode;
  if (pos >= -1 && p?.atmosphere && JR_ATM[p.atmosphere]) {
    const k = JR_ATM[p.atmosphere]; pal = {...JR_PAL[k]}; mode = {night:'fireflies', rose:'petals', rain:'rain'}[k] || 'dust';
  } else if (pos === -2) { pal = {...JR_PAL.night}; mode = 'fireflies'; }
  else if (pos === -1) { pal = {...JR_PAL.dawn}; mode = 'dust'; }
  else if (pos >= N) { pal = {...JR_PAL.dusk}; mode = 'fireflies'; }
  else {
    const u = .18 + .82 * (N === 1 ? .5 : pos / (N - 1));
    let j = 0; while (j < JR_ARC.length - 2 && u > JR_ARC[j + 1][1]) j++;
    const [a, ua] = JR_ARC[j], [b, ub] = JR_ARC[j + 1];
    pal = jrBlend(JR_PAL[a], JR_PAL[b], Math.min(1, Math.max(0, (u - ua) / (ub - ua))));
    mode = u > .8 ? 'petals' : 'dust';
  }
  if (pos >= -1 && /^#[0-9a-f]{6}$/i.test(p?.tint || '')) pal.sky2 = p.tint;
  if (p?.particles === false) mode = 'none';
  return {pal, mode};
}

/* ---------- The world: procedural parallax landscape ---------- */
function jrSeed(s) { let h = 2166136261; for (const c of String(s || 'unfold')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function jrRng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const r1 = v => Math.round(v * 10) / 10;
function jrRidge(width, h, gap, lo, hi, rand) {
  const pts = [];
  for (let x = -gap; x < width + gap * 2; x += gap * (.65 + rand() * .7)) pts.push([x, h * (lo + rand() * (hi - lo))]);
  const mids = []; for (let i = 0; i < pts.length - 1; i++) mids.push([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]);
  let d = `M${r1(mids[0][0])} ${h + 2}L${r1(mids[0][0])} ${r1(mids[0][1])}`;
  for (let i = 1; i < mids.length; i++) d += `Q${r1(pts[i][0])} ${r1(pts[i][1])} ${r1(mids[i][0])} ${r1(mids[i][1])}`;
  d += `L${r1(mids[mids.length - 1][0])} ${h + 2}Z`;
  const yAt = x => {
    for (let i = 1; i < mids.length; i++) {
      const [x0, y0] = mids[i - 1], [x1, y1] = mids[i], [cx, cy] = pts[i];
      if (x >= x0 && x <= x1) {
        let lo = 0, hi = 1, t = .5;
        for (let k = 0; k < 14; k++) { t = (lo + hi) / 2; const xt = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1; if (xt < x) lo = t; else hi = t; }
        return (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      }
    }
    return h * hi;
  };
  return {d, yAt};
}
function jrPeaks(w, h, rand) {
  let d = `M0 ${h + 2}L0 ${r1(h * .6)}`, x = 0;
  while (x < w) { const sx = x + 50 + rand() * 90, sy = h * (.42 + rand() * .14), px = sx + 50 + rand() * 90, py = h * (.26 + rand() * .22), tx = px + 50 + rand() * 90, ty = py + h * (.08 + rand() * .1), vx = tx + 60 + rand() * 120, vy = h * (.55 + rand() * .2); d += `L${r1(sx)} ${r1(sy)}L${r1(px)} ${r1(py)}L${r1(tx)} ${r1(ty)}L${r1(vx)} ${r1(vy)}`; x = vx; }
  return d + `L${r1(x)} ${h + 2}Z`;
}
const jrPine = (x, y, s) => `<path d="M${r1(x)} ${r1(y - s)}L${r1(x + s * .3)} ${r1(y - s * .45)}H${r1(x + s * .15)}L${r1(x + s * .4)} ${r1(y - s * .06)}H${r1(x + s * .06)}V${r1(y + 3)}H${r1(x - s * .06)}V${r1(y - s * .06)}H${r1(x - s * .4)}L${r1(x - s * .15)} ${r1(y - s * .45)}H${r1(x - s * .3)}Z"/>`;
const jrRound = (x, y, s) => `<circle cx="${r1(x)}" cy="${r1(y - s * .62)}" r="${r1(s * .36)}"/><circle cx="${r1(x - s * .2)}" cy="${r1(y - s * .45)}" r="${r1(s * .24)}"/><circle cx="${r1(x + s * .21)}" cy="${r1(y - s * .47)}" r="${r1(s * .26)}"/><rect x="${r1(x - s * .045)}" y="${r1(y - s * .35)}" width="${r1(s * .09)}" height="${r1(s * .38)}"/>`;

function jrLayerArt(name, c, W, step, N, rand) {
  const {w, h} = c;
  if (name === 'far') return `<path class="haze" d="${jrRidge(w, h, 150, .02, .36, rand).d}"/><path d="${jrPeaks(w, h, rand)}"/>`;
  if (name === 'mid') {
    const r = jrRidge(w, h, 210, .3, .6, rand);
    let s = `<defs><radialGradient id="jrGlow"><stop offset="0" style="stop-color:var(--glow);stop-opacity:.95"/><stop offset=".35" style="stop-color:var(--glow);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--glow);stop-opacity:0"/></radialGradient></defs><path d="${r.d}"/>`;
    let trail = ''; for (let x = 0; x < w; x += 12) trail += (x ? 'L' : 'M') + r1(x) + ' ' + r1(r.yAt(x) + h * .2 + Math.sin(x / 260) * h * .05);
    s += `<path class="trail" d="${trail}"/>`;
    for (let x = 10; x < w; x += 40 + rand() * 120) if (rand() < .55) { const sz = 16 + rand() * 26, y = r.yAt(x) + 3; s += rand() < .6 ? jrPine(x, y, sz) : jrRound(x, y, sz); }
    // A lantern for every stop on the journey; each one lights when you reach it.
    const off = Math.min(W * .34, 470);
    for (let st = 0; st <= N + 1; st++) {
      const x = W / 2 + st * step * c.f + off, y = r.yAt(x) + 2;
      s += `<g class="jr-lamp" data-s="${st}"><circle class="glow" fill="url(#jrGlow)" cx="${r1(x)}" cy="${r1(y - 41)}" r="34"/><rect class="post" x="${r1(x - 1.3)}" y="${r1(y - 36)}" width="2.6" height="38"/><rect class="bulb" x="${r1(x - 5)}" y="${r1(y - 47)}" width="10" height="12" rx="2.5"/><path class="post" d="M${r1(x - 7)} ${r1(y - 47)}h14l-7 -6z"/></g>`;
    }
    return s;
  }
  const r = jrRidge(w, h, 120, .35, .72, rand);
  let s = `<path d="${r.d}"/>`;
  for (let x = 0; x < w; x += 14 + rand() * 30) { const y = r.yAt(x) + 2, g = 6 + rand() * 12; s += `<path d="M${r1(x - 3)} ${r1(y)}l-2 ${r1(-g)}l4 ${r1(g * .7)}l2 ${r1(-g * 1.25)}l2 ${r1(g * 1.25)}l4 ${r1(-g * .8)}l-2 ${r1(g * .85)}z"/>`; }
  for (let x = 200 + rand() * 300; x < w; x += 500 + rand() * 700) { const y = r.yAt(x) + 6, sz = 70 + rand() * 80; s += rand() < .5 ? jrPine(x, y, sz) : jrRound(x, y, sz); }
  return s;
}
function jrBuildWorld() {
  const root = document.querySelector('#jr'); if (!root || !viewData) return;
  const W = innerWidth, H = innerHeight, N = jrN(), step = Math.max(W * .8, 520), rand = jrRng(jrSeed(viewData.title));
  const L = {far: {f: .16, h: Math.round(H * .5)}, mid: {f: .42, h: Math.round(H * .36)}, near: {f: 1, h: Math.round(H * .2)}};
  for (const [name, c] of Object.entries(L)) {
    c.w = Math.ceil(W + step * (N + 1) * c.f + 80);
    const el = root.querySelector('.jr-layer.' + name);
    el.style.width = c.w + 'px'; el.style.height = c.h + 'px';
    el.innerHTML = `<svg width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}" aria-hidden="true" focusable="false">${jrLayerArt(name, c, W, step, N, rand)}</svg>`;
  }
  JR.world = {W, H, step, L};
}
function jrSetWorld(pos, instant) {
  const root = document.querySelector('#jr'), w = JR.world; if (!root || !w) return;
  const N = jrN(), stage = pos < 0 ? 0 : Math.min(pos, N) + 1;
  root.classList.toggle('jr-instant', !!instant);
  const {pal, mode} = jrPalette(pos);
  for (const k of ['sky1', 'sky2', 'far', 'mid', 'near', 'glow']) root.style.setProperty('--' + k, pal[k]);
  root.style.setProperty('--night', pal.night.toFixed(3));
  JR.fxMode = mode; JR.nightTarget = pal.night;
  for (const [name, c] of Object.entries(w.L)) root.querySelector('.jr-layer.' + name).style.transform = `translate3d(${-Math.round(stage * w.step * c.f)}px,0,0)`;
  let ox, oy, moon = false;
  if (pos === -2) { ox = 76; oy = 17; moon = true; }
  else if (pos === -1) { ox = 17; oy = 57; }
  else if (pos >= N) { ox = 84; oy = 60; }
  else { const u = N === 1 ? .5 : pos / (N - 1); ox = 20 + 60 * u; oy = 46 - 32 * Math.sin(Math.PI * (.2 + .6 * u)); }
  if (pos >= 0 && pos < N && pal.night > .6) moon = true;
  const orb = root.querySelector('.jr-sun'); orb.style.left = ox + '%'; orb.style.top = oy + '%'; orb.classList.toggle('moon', moon);
  root.querySelectorAll('.jr-lamp').forEach(l => l.classList.toggle('lit', JR.seen.has(+l.dataset.s - 1)));
  if (instant) { void root.offsetWidth; requestAnimationFrame(() => root.classList.remove('jr-instant')); }
}
function jrPlane(dir) {
  const p = document.querySelector('.jr-plane'); if (!p || jrReduced() || !p.animate) return;
  const W = innerWidth, H = innerHeight;
  const path = [[-.1, .64, -14, .5, 0], [.26, .42, -9, .95, 1], [.62, .3, -5, 1, 1], [1.1, .12, -20, .6, 0]];
  const frames = path.map(([x, y, r, s, o], i) => {
    const X = dir > 0 ? x : 1 - x, R = dir > 0 ? r : -r, S = dir > 0 ? s : -s;
    return {transform: `translate(${X * W}px,${y * H}px) rotate(${R}deg) scale(${S},${s})`, opacity: o, offset: [0, .3, .62, 1][i]};
  });
  p.animate(frames, {duration: 2400, easing: 'cubic-bezier(.45,.05,.35,1)'});
}

/* ---------- Living light: stars, fireflies, dust, petals, rain ---------- */
function jrFxStart() {
  const sc = document.querySelector('.jr-stars'), fc = document.querySelector('.jr-fx'); if (!sc || !fc) return;
  JR.fx = {sc, fc, sx: sc.getContext('2d'), cx: fc.getContext('2d'), stars: [], motes: [], old: null, mode: null, fade: 1, night: JR.nightTarget, bursts: [], shoot: null, t0: performance.now(), last: performance.now()};
  jrFxSize(); requestAnimationFrame(jrFxLoop);
}
function jrFxSize() {
  const F = JR.fx; if (!F) return;
  const dpr = Math.min(matchMedia('(pointer: coarse)').matches ? 1 : 1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  for (const cv of [F.sc, F.fc]) { cv.width = W * dpr; cv.height = H * dpr; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  F.W = W; F.H = H;
  const r = jrRng(7); F.stars = Array.from({length: Math.round(W * H / 6500)}, () => ({x: r() * W, y: r() * H * .7, s: .35 + r() * 1.2, p: r() * 6.28, v: .6 + r() * 1.6}));
  F.motes = jrMotes(F.mode, W, H);
}
function jrMotes(mode, W, H) {
  const k = Math.min(1.6, Math.max(.5, W * H / 1.3e6)), R = Math.random, n = {dust: 46, fireflies: 32, petals: 26, rain: 160}[mode] || 0;
  return Array.from({length: Math.round(n * k)}, () => ({x: R() * W, y: mode === 'fireflies' ? H * (.35 + R() * .6) : R() * H, r: R(), a: R() * 6.28, v: R()}));
}
function jrDrawMotes(c, mode, m, alpha, t, dt, W, H, still) {
  if (!m.length || alpha <= 0) return; const mv = still ? 0 : dt;
  for (const p of m) {
    if (mode === 'dust') {
      p.y -= (.12 + p.v * .25) * mv; p.x += Math.sin(t * .4 + p.a) * .15 * mv; if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; }
      c.globalAlpha = alpha * (.15 + .35 * p.r); c.fillStyle = '#fff3d8'; c.beginPath(); c.arc(p.x, p.y, .6 + p.r * 1.4, 0, 6.283); c.fill();
    } else if (mode === 'fireflies') {
      p.a += (Math.random() - .5) * .15 * mv; p.x += Math.cos(p.a) * .35 * mv; p.y += Math.sin(p.a) * .25 * mv;
      if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10; if (p.y < H * .3) p.a = Math.PI / 2; if (p.y > H + 10) p.y = H * .35;
      const glow = (.3 + .7 * Math.max(0, Math.sin(t * (1 + p.v) + p.r * 9))) * alpha;
      c.globalAlpha = Math.max(0, Math.min(1, glow)); c.drawImage(fxGlow('jrff', 8, 'rgba(255,232,150,1)', 'rgba(255,210,120,0)'), p.x - 8, p.y - 8);
    } else if (mode === 'petals') {
      p.y += (.35 + p.v * .45) * mv; p.x += (.25 + Math.sin(t + p.a) * .45) * mv; p.a += .01 * mv;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.x > W + 10) p.x = -10;
      c.globalAlpha = alpha * .75; c.fillStyle = p.r > .5 ? '#ffd3dc' : '#ffe9ef'; c.beginPath(); c.ellipse(p.x, p.y, 3.6 + p.r * 2, 1.9 + p.r, p.a * 2, 0, 6.283); c.fill();
    } else if (mode === 'rain') {
      p.y += (9 + p.v * 5) * mv; p.x -= 1.6 * mv; if (p.y > H) { p.y = -20; p.x = Math.random() * W * 1.1; }
      c.globalAlpha = alpha * .3; c.strokeStyle = '#dfe8f0'; c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + 2.5, p.y - 16 - p.r * 8); c.stroke();
    }
  }
  c.globalAlpha = 1;
}
function jrFxLoop(now) {
  const F = JR.fx; if (!F || !F.fc.isConnected) { if (JR.fx === F) JR.fx = null; return; }
  requestAnimationFrame(jrFxLoop);
  const dt = Math.min(3, (now - F.last) / 16.67); F.last = now;
  const t = (now - F.t0) / 1000, W = F.W, H = F.H, still = jrReduced();
  F.night += (JR.nightTarget - F.night) * Math.min(1, .02 * dt);
  if (JR.fxMode !== F.mode) { F.old = {mode: F.mode, motes: F.motes, alpha: F.fade}; F.mode = JR.fxMode; F.motes = jrMotes(F.mode, W, H); F.fade = 0; }
  F.fade = Math.min(1, F.fade + .012 * dt); if (F.old && (F.old.alpha -= .012 * dt) <= 0) F.old = null;
  const s = F.sx; F.odd = !F.odd;
  if (F.odd || still) {} else { s.clearRect(0, 0, W, H); }
  if (F.night > .03 && !F.odd) {
    s.fillStyle = '#fff8e6';
    for (const st of F.stars) { const tw = still ? .8 : .55 + .45 * Math.sin(t * st.v + st.p); s.globalAlpha = Math.max(0, F.night * tw * (1 - st.y / (H * .78))); s.beginPath(); s.arc(st.x, st.y, st.s, 0, 6.283); s.fill(); }
    if (!still && F.night > .55) {
      if (!F.shoot && Math.random() < .002 * dt) F.shoot = {x: W * (.15 + Math.random() * .6), y: H * (.04 + Math.random() * .2), life: 0};
      if (F.shoot) {
        const sh = F.shoot; sh.life += dt; const p = sh.life / 45, x = sh.x + p * W * .22, y = sh.y + p * H * .1;
        const g = s.createLinearGradient(x, y, x - 90, y - 40); g.addColorStop(0, `rgba(255,250,235,${F.night * (1 - p)})`); g.addColorStop(1, 'rgba(255,250,235,0)');
        s.globalAlpha = 1; s.strokeStyle = g; s.lineWidth = 1.4; s.beginPath(); s.moveTo(x, y); s.lineTo(x - 90, y - 40); s.stroke(); if (p >= 1) F.shoot = null;
      }
    }
  }
  s.globalAlpha = 1;
  const c = F.cx; c.clearRect(0, 0, W, H);
  if (F.old) jrDrawMotes(c, F.old.mode, F.old.motes, F.old.alpha, t, dt, W, H, still);
  jrDrawMotes(c, F.mode, F.motes, F.fade, t, dt, W, H, still);
  for (let i = F.bursts.length - 1; i >= 0; i--) {
    const b = F.bursts[i]; b.life -= dt; if (b.life <= 0) { F.bursts.splice(i, 1); continue; }
    b.vy += b.g * dt; b.vx *= Math.pow(.985, dt); b.x += b.vx * dt; b.y += b.vy * dt;
    c.globalAlpha = Math.min(1, b.life / 30); c.fillStyle = b.col; c.beginPath();
    if (b.petal) { b.rot += b.vr * dt; c.ellipse(b.x, b.y, b.r * 1.9, b.r, b.rot, 0, 6.283); } else c.arc(b.x, b.y, b.r, 0, 6.283);
    c.fill();
  }
  c.globalAlpha = 1;
}
function jrBurst(x, y, n, kind) {
  const F = JR.fx; if (!F || jrReduced()) return;
  const seal = kind === 'seal', cols = seal ? ['#ffe3b0', '#fff6e0', '#c4485a', '#f7c873'] : ['#ffd6a0', '#fff3dc', '#ffc2cf', '#f5b8c8'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, sp = seal ? 1.5 + Math.random() * 4 : 1 + Math.random() * 3.2;
    F.bursts.push({x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (seal ? 1.5 : 2.2), g: seal ? .06 : .025, r: 1 + Math.random() * 2.2, col: cols[i % cols.length], life: 50 + Math.random() * 70, petal: !seal && i % 2 === 0, rot: a, vr: (Math.random() - .5) * .2});
  }
}

/* ---------- Text that writes itself ---------- */
function jrInk(text, c) {
  return String(text ?? '').split(/(\s+)/).map(part => !part || /^\s+$/.test(part) ? esc(part) : `<span class="w" style="--i:${c.i++}">${esc(part)}</span>`).join('');
}
const jrFlourish = c => `<svg class="jr-flourish rv" style="--i:${c.i += 1}" viewBox="0 0 240 24" aria-hidden="true"><path d="M4 12C40 2 70 22 110 12S170 2 200 12S230 18 236 12"/><circle cx="120" cy="12" r="2.4"/></svg>`;
function jrMedia(s, c) {
  if (!s?.media || !/^data:(image|audio|video)\//.test(s.media)) return '';
  const i = c.i; c.i += 4;
  if (s.kind === 'image') return `<figure class="jr-polaroid rv" style="--i:${i}"><img src="${esc(s.media)}" alt="A memory"></figure>`;
  return `<div class="jr-mediabox rv" style="--i:${i}">${s.kind === 'audio' ? `<audio controls src="${esc(s.media)}"></audio>` : `<video controls playsinline src="${esc(s.media)}"></video>`}</div>`;
}
function jrCanvas(p, c) {
  const n = (v, f) => Number.isFinite(Number(v)) ? Number(v) : f, fontsOk = ['Georgia', 'serif', 'cursive', 'sans-serif', 'monospace'];
  const order = p.items.map((o, i) => [o, i]).sort((a, b) => n(a[0].y, 0) - n(b[0].y, 0));
  let out = '';
  for (const [o, i] of order) {
    if (o.type === 'text' && (!o.text || o.text === 'Click twice to write…')) continue;
    const st = `left:${n(o.x, 0)}%;top:${n(o.y, 0)}%;width:${n(o.w, 20)}%;height:${n(o.h, 20)}%;transform:rotate(${n(o.angle, 0)}deg);z-index:${i + 1};font-size:${n(o.size, 22) / 6.4}cqw;color:${safeColor(o.color)};font-family:${fontsOk.includes(o.font) ? o.font : 'Georgia'}`;
    if (o.type === 'image') { if (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(o.src || '')) out += `<div class="jr-obj" style="${st}"><div class="rv jr-drop" style="--i:${c.i += 2}"><img src="${esc(o.src)}" alt="Scrapbook photo"></div></div>`; }
    else if (o.type === 'sticker') out += `<div class="jr-obj jr-sticker" style="${st}">${typeof STK !== 'undefined' && STK[o.art] ? `<span class="rv jr-stamp art" style="--i:${c.i += 1}">${stkSVG(o.art)}</span>` : `<span class="rv jr-stamp" style="--i:${c.i += 1}">${esc(o.text)}</span>`}</div>`;
    else out += `<div class="jr-obj jr-text" style="${st}">${jrInk(o.text, c)}</div>`;
  }
  return `<div class="jr-canvas" style="background-color:${safeColor(p.paper || '#fffaf0')}">${out}</div>`;
}
function jrWordCount(d) {
  const N = d.scenes.length; let t = [];
  const page = (canvas, fields) => { if (canvas?.items) t.push(...canvas.items.filter(o => o.type === 'text').map(o => o.text)); else t.push(...fields); };
  page(d.openingCanvas, [d.title, d.intro]); page(d.endingCanvas, [d.ending]);
  for (let i = 0; i < N; i++) page(d.scenes[i].canvas, [d.scenes[i].title, d.scenes[i].body]);
  return t.join(' ').split(/\s+/).filter(Boolean).length;
}

/* ---------- Shell, top bar and navigation ---------- */
function jrShell(force) {
  document.body.classList.add('reader-mode', 'journey-mode');
  if (!force && app.querySelector('#jr')) return;
  jrClear();
  const clouds = Array.from({length: 5}, (_, i) => `<span style="top:${5 + i * 8 + (i * 37) % 7}%;width:${200 + (i * 97) % 240}px;height:${36 + (i * 31) % 40}px;animation-duration:${120 + i * 40}s;animation-delay:${-i * 47}s"></span>`).join('');
  app.innerHTML = `<i class="journey" hidden></i><div id="jr">
    <div class="jr-sky"></div><canvas class="jr-stars" aria-hidden="true"></canvas>
    <div class="jr-sun" aria-hidden="true"><i></i></div><div class="jr-clouds" aria-hidden="true">${clouds}</div>
    <div class="jr-layer far"></div><div class="jr-layer mid"></div><div class="jr-layer near"></div>
    <canvas class="jr-fx" aria-hidden="true"></canvas>
    <svg class="jr-plane" viewBox="0 0 64 40" aria-hidden="true"><path d="M2 21 62 3 40 37 31 26Z" fill="#fffaf0"/><path d="M31 26 62 3 25 30Z" fill="#e4d3b8"/><path d="M31 26 29 36 36 31Z" fill="#cdb898"/></svg>
    <div class="jr-vignette"></div>
    <header class="jr-top"><div class="jr-top-l"></div><div class="jr-label" aria-live="polite"></div><div class="jr-top-r"></div></header>
    <main id="jr-stage"></main><nav class="jr-nav" hidden aria-label="Journey"></nav>
    <p id="notice" role="status"></p></div>`;
  jrBuildWorld(); jrFxStart();
}
function jrTop(pos) {
  const d = viewData, N = jrN(), l = document.querySelector('.jr-top-l'), c = document.querySelector('.jr-label'), r = document.querySelector('.jr-top-r'); if (!l) return;
  l.innerHTML = readerRoute ? '<span class="jr-brand">dearloom<b>✳</b></span>' : '<button class="jr-btn ghost small" onclick="leaveReader()">← Exit preview</button>';
  c.textContent = pos === -2 ? 'Special delivery' : pos === -1 ? (d.title || 'A letter') : pos >= N ? 'The final letter' : `Chapter ${pos + 1} of ${N}${d.scenes[pos].title ? ' · ' + d.scenes[pos].title : ''}`;
  r.innerHTML = d.music && pos >= -1 ? `<button class="jr-btn ghost small music-toggle" onclick="toggleMusic()" aria-label="${musicMuted ? 'Unmute' : 'Mute'} background music" aria-pressed="${musicMuted}">${musicMuted ? '🔇' : '♫'}</button>` : '';
}
function jrNav(pos) {
  const nav = document.querySelector('.jr-nav'); if (!nav) return;
  const N = jrN(); if (pos < 0) { nav.hidden = true; return; }
  nav.hidden = false;
  let dots = '';
  for (let k = 0; k <= N; k++) {
    const here = k === pos, seen = JR.seen.has(k), reach = !here && (seen || k === pos + 1);
    if (k) dots += `<i class="jr-seg ${seen ? 'done' : ''} ${here ? 'fresh' : ''}"></i>`;
    dots += `<button class="jr-dot ${k === N ? 'heart' : ''} ${here ? 'here' : ''} ${seen ? 'seen' : ''}" ${reach ? `onclick="jrGo(${k})"` : 'disabled'} aria-label="${k === N ? 'Final letter' : 'Chapter ' + (k + 1)}"${here ? ' aria-current="step"' : ''}>${k === N ? '♥' : ''}</button>`;
  }
  const label = pos === N - 1 ? 'The final letter' : 'Continue';
  nav.innerHTML = `<button class="jr-btn ghost round" onclick="jrBack()" aria-label="Previous">←</button><div class="jr-trail">${dots}</div>${pos >= N ? '' : `<button class="jr-btn primary" onclick="jrNext()">${label} <span aria-hidden="true">→</span></button>`}`;
}

/* ---------- Scenes ---------- */
function jrArrival() {
  const d = viewData, N = jrN(), to = d.to || '', mins = Math.max(1, Math.round(jrWordCount(d) / 170 + (N + 2) * .3));
  return `<section class="jr-arrival">
    <p class="jr-kick-out">Special delivery${d.from ? ' · from ' + esc(d.from) : ''}</p>
    <h1 class="jr-hand jr-for">${to ? 'For ' + esc(to) : 'For you'}</h1>
    <div class="jr-env-wrap"><div class="jr-env">
      <div class="jr-env-back"></div>
      <div class="jr-env-letter"><span class="jr-hand">${esc(d.title || 'A letter for you')}</span><i></i><i></i><i></i></div>
      <div class="jr-env-front"><span class="jr-env-to jr-hand">${esc(to || 'with love')}</span></div>
      <div class="jr-env-flap"></div>
      <button class="jr-seal" onclick="jrOpen()" aria-label="Break the seal and open your letter"><span class="h l">✳</span><span class="h r">✳</span></button>
    </div><div class="jr-env-shadow"></div></div>
    <p class="jr-hint">Tap the seal to open</p>
    <p class="jr-meta">${N} chapter${N === 1 ? '' : 's'} · about ${mins} min${d.music ? ' · best with sound' : ''}</p></section>`;
}
function jrReplyBox() {
  return `<form class="jr-reply" onsubmit="event.preventDefault();jrReply(this)"><p class="jr-hand jr-reply-h">Write back</p><textarea id="reply" required maxlength="10000" aria-label="Your reply" placeholder="Dear ${esc(viewData.from || 'you')}…"></textarea><button class="jr-btn primary">Seal &amp; send reply ✉</button></form>`;
}
function jrPaint(pos) {
  jrClear();
  const d = viewData, N = jrN(); pos = Math.max(-2, Math.min(pos, N));
  JR.pos = pos; viewIndex = pos < 0 ? -1 : pos;
  if (pos >= -1) { JR.opened = true; JR.seen.add(pos); }
  const stage = document.querySelector('#jr-stage'); stage.scrollTop = 0;
  jrTop(pos);
  JR.revealDone = pos === -2;
  jrNav(pos);
  if (pos === -2) { stage.innerHTML = jrArrival(); return; }

  const c = {i: 1}, p = jrPageOf(pos), s = pos >= 0 && pos < N ? d.scenes[pos] : null;
  const ink = /^#[0-9a-f]{6}$/i.test(d.ink || '') ? d.ink : '#3a2b26';
  let inner, paper = '#fffaf0', isCanvas = false;
  if (p && Array.isArray(p.items)) { inner = jrCanvas(p, c); paper = safeColor(p.paper || '#fffaf0'); isCanvas = true; }
  else if (pos === -1) inner = `<p class="jr-kicker rv" style="--i:0">A letter${d.to ? ' for ' + esc(d.to) : ''}</p><h1 class="jr-title">${jrInk(d.title || 'A letter for you', c)}</h1>${jrFlourish(c)}<div class="jr-body">${rtOr(d.introHtml, d.intro, c)}</div>`;
  else if (pos >= N) inner = `<p class="jr-kicker rv" style="--i:0">The final letter</p><h1 class="jr-title">${jrInk('One last thing…', c)}</h1><div class="jr-body">${rtOr(d.endingHtml, d.ending, c)}</div>${lkEndingMore(d, c)}${sigBlock(d, c, 'jr')}${jrFlourish(c)}`;
  else {
    const L = s.layout || 'text', kick = `<p class="jr-kicker rv" style="--i:0">Chapter ${String(pos + 1).padStart(2, '0')}</p>`;
    if (L === 'quote') inner = `${kick}${s.title ? `<p class="jr-quote-title rv" style="--i:1">${esc(s.title)}</p>` : ''}<blockquote class="jr-quote">${rtOr(s.bodyHtml, s.body, c)}</blockquote>`;
    else if (L === 'collage') {
      const ph = [s.kind === 'image' ? s.media : '', ...(s.photos || [])].filter(x => /^data:image\//.test(x || '')).slice(0, 4);
      inner = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${ph.length ? `<div class="jr-collage n${ph.length}">${ph.map((p, k) => `<figure class="jr-polaroid rv" style="--i:${c.i += 3}"><img src="${esc(p)}" alt="A memory"></figure>`).join('')}</div>` : ''}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`;
    } else inner = `${kick}<h1 class="jr-title">${jrInk(s.title || '', c)}</h1>${jrMedia(s, c).replace('jr-polaroid', L === 'photo' ? 'jr-polaroid big' : 'jr-polaroid')}<div class="jr-body">${rtOr(s.bodyHtml, s.body, c)}</div>`;
  }

  if (!isCanvas && typeof stkDecor === 'function') inner += stkDecor(d, pos).map(s => `<div class="jr-decor rv jr-stamp jr-decor-${s.top != null && s.top > 10 ? 'm' : (s.x < 50 ? 'l' : 'r') + (s.top != null ? 't' : 'b')}" style="left:${s.x}%;${s.top != null ? 'top:' + s.top + '%' : 'bottom:' + s.bottom + '%'};width:${s.w}%;aspect-ratio:${STK[s.art].ratio};rotate:${s.rot}deg;--i:${c.i += 3}">${stkSVG(s.art)}</div>`).join('');
  let extras = '';
  if (s?.secret) extras += `<div class="jr-secret"><button class="jr-note" aria-expanded="false" onclick="const o=this.parentElement.classList.toggle('open');this.setAttribute('aria-expanded',o)"><span class="jr-hand">a little secret</span> ✉</button><div class="jr-note-open"><p class="jr-hand">${esc(s.secret)}</p></div></div>`;
  const ch = String(s?.choices || '').split(',').map(Number).filter(n => n >= 1 && n <= N && n !== pos + 1);
  if (ch.length) extras += `<div class="jr-paths"><p class="jr-kick-out">Choose your path</p>${ch.map(n => `<button class="jr-btn" onclick="jrGo(${n - 1})">${esc(d.scenes[n - 1].title || 'Chapter ' + n)} ↗</button>`).join('')}</div>`;
  if (pos === -1) extras += `<button class="jr-btn primary big" onclick="jrNext()">Begin the journey <span aria-hidden="true">→</span></button>`;
  if (pos >= N) extras += `<div class="jr-end-actions"><button class="jr-btn" onclick="jrBack()">← Previous chapter</button><button class="jr-btn" onclick="jrReplay()">↻ Read it again</button><button class="jr-btn" onclick="safeKeep()">⤓ Keep this letter</button>${!readerRoute ? '<button class="jr-btn" onclick="leaveReader()">Back to the studio</button>' : ''}</div>`;

  const step = Math.round(Math.min(60, Math.max(14, 2800 / Math.max(1, c.i))));
  stage.innerHTML = `<div class="jr-scene"><article class="jr-sheet" style="--paper:${paper};--ink:${ink};--font:${jrFont(d.font)};--step:${step}ms"><div class="jr-paper ${isCanvas ? 'is-canvas' : ''} ${d.font === 'cursive' ? 'is-hand' : ''}">${inner}</div><i class="jr-flap top"></i><i class="jr-flap bottom"></i></article><div class="jr-extras">${extras}</div></div>`;
  const sh = stage.querySelector('.jr-sheet');
  sh.addEventListener('click', e => { if (!JR.revealDone && !e.target.closest('button,a,audio,video,textarea')) jrFinishReveal(); });
  if (jrReduced()) { jrFinishReveal(); return; }
  requestAnimationFrame(() => sh.classList.add('in'));
  jrLater(() => sh.classList.add('reveal'), 1650);
  jrLater(jrFinishReveal, 1650 + c.i * step + 1000);
}
function jrFinishReveal() {
  if (JR.revealDone) return; JR.revealDone = true;
  const sc = document.querySelector('.jr-scene'); if (!sc) return;
  sc.querySelector('.jr-sheet')?.classList.add('in', 'reveal', 'done');
  sc.classList.add('ready');
  if (JR.pos === jrN()) document.querySelector('.jr-nav')?.classList.add('away');
  if (JR.pos === jrN() && !jrReduced()) {
    const r = sc.querySelector('.jr-sheet').getBoundingClientRect();
    jrBurst(innerWidth / 2, Math.max(90, r.top + 30), 80, 'love');
    JR.fxMode = 'petals';
  }
}

/* ---------- Moving through the journey ---------- */
function jrOpen() {
  if (JR.busy || JR.pos !== -2) return; JR.busy = true;
  const ar = document.querySelector('.jr-arrival'), env = ar?.querySelector('.jr-env'), seal = ar?.querySelector('.jr-seal');
  startMusic();
  if (seal) { const r = seal.getBoundingClientRect(); jrBurst(r.left + r.width / 2, r.top + r.height / 2, 50, 'seal'); seal.classList.add('broken'); seal.disabled = true; }
  ar?.classList.add('opening');
  jrLater(() => env?.classList.add('open'), 380);
  jrLater(() => env?.classList.add('rise'), 1100);
  jrLater(() => { ar?.classList.add('leaving'); JR.seen.add(-1); jrSetWorld(-1, false); }, 2100);
  jrLater(() => { JR.busy = false; jrPaint(-1); }, 2900);
}
function jrGo(n, push = true) {
  const N = jrN(); if (JR.busy || JR.pos === -2 || n < -1 || n > N || n === JR.pos) return;
  const dir = n > JR.pos ? 1 : -1; if (push) JR.history.push(JR.pos);
  JR.busy = true; jrClear();
  document.querySelector('.jr-scene')?.classList.add(dir > 0 ? 'out-fwd' : 'out-back');
  document.querySelector('.jr-nav')?.classList.add('moving');
  JR.seen.add(n); jrSetWorld(n, false); jrPlane(dir);
  JR.timers.push(setTimeout(() => { JR.busy = false; document.querySelector('.jr-nav')?.classList.remove('moving'); jrPaint(n); }, jrReduced() ? 0 : 950));
}
function jrNext() { if (JR.busy) return; if (JR.pos === -2) return jrOpen(); if (!JR.revealDone) return jrFinishReveal(); if (JR.pos < jrN()) jrGo(JR.pos + 1); }
function jrBack() { if (JR.busy || JR.pos <= -1) return; let n = JR.history.pop(); if (n === undefined || n >= JR.pos) n = JR.pos - 1; jrGo(Math.max(-1, n), false); }
function jrReplay() { preview(viewData, viewId, viewPin); }
async function jrReply(f) {
  const t = f.querySelector('textarea'), b = f.querySelector('button'); if (!t.value.trim()) return;
  b.disabled = true;
  try {
    await api('reply', {id: viewId, pin: viewPin, body: t.value});
    f.classList.add('sent'); jrPlane(1);
    jrLater(() => { f.outerHTML = '<p class="jr-reply-done jr-hand">Your reply is on its way ✉</p>'; }, 950);
  } catch (e) { b.disabled = false; notice(e.message); }
}

/* ---------- Replace the old reader entry points ---------- */
preview = function (d, ident = null, pin = '') {
  stopMusic(); musicMuted = false;
  viewData = structuredClone(d); if (!Array.isArray(viewData.scenes)) viewData.scenes = [];
  viewId = ident; viewPin = pin; viewIndex = -1;
  Object.assign(JR, {mode: 'read', pos: -2, opened: false, busy: false, history: [], seen: new Set(), revealDone: true});
  jrShell(true); renderView();
};
renderView = function () {
  if (!document.querySelector('#jr')) jrShell(true);
  const N = jrN(), pos = viewIndex < 0 ? (JR.opened ? -1 : -2) : Math.min(viewIndex, N);
  if (pos >= 0 && !JR.opened) { JR.opened = true; JR.seen.add(-1); startMusic(); }
  JR.busy = false; if (pos >= -1) JR.seen.add(pos);
  jrSetWorld(pos, true); jrPaint(pos);
};
goReader = n => jrGo(n);
backReader = jrBack;
openGrand = () => jrOpen();
leaveReader = function () { jrClear(); stopMusic(); document.body.classList.remove('reader-mode', 'journey-mode'); studio(); };
openLink = async function (ident, pin = '') {
  document.body.classList.add('reader-mode', 'journey-mode');
  try { preview(await api('open', {id: ident, pin}), ident, pin); }
  catch (e) {
    viewData = {...blank(), title: 'sealed'}; Object.assign(JR, {pos: -2, opened: false, seen: new Set()});
    jrShell(true); jrSetWorld(-2, true); jrTop(-2);
    const needs = /access code/i.test(e.message);
    document.querySelector('#jr-stage').innerHTML = `<section class="jr-lock"><div class="jr-lock-seal" aria-hidden="true">✳</div><h1 class="jr-hand">${needs ? 'This letter is sealed' : 'Not quite yet'}</h1><p>${esc(needs ? 'The sender added an access code. Enter it to break the seal.' : e.message)}</p>${needs ? `<form onsubmit="event.preventDefault();openLink(${esc(JSON.stringify(ident))},this.code.value)"><input name="code" type="password" autocomplete="off" placeholder="Access code" aria-label="Access code" required><button class="jr-btn primary">Unlock →</button></form>${pin ? '<p class="jr-lock-err">That code didn’t match. Try again.</p>' : ''}` : ''}</section>`;
  }
};

/* ---------- Seal & send, with a live preview of the real email ---------- */
delivery = function () {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  app.innerHTML = `<section class="jr-deliver"><div class="eyebrow">Seal &amp; send</div><h2>Send it on its way.</h2><div class="jr-deliver-grid"><div class="panel">
    ${field('from', 'Your name (signed on the envelope)')}
    <label>Recipient email (your own for a letter to your future self)</label><input id="recipient" type="email" placeholder="them@example.com">
    <label>Delivery date and time (${esc(tz)})</label><input id="due" type="datetime-local">
    <label>Repeat every N days (0 = once)</label><input id="repeat" type="number" min="0" value="0">
    ${field('pin', 'Optional access code')}
    <label>Optional expiry</label><input type="datetime-local" value="${esc(draft.expires)}" onchange="draft.expires=this.value;save()">
    <div class="actions"><button onclick="studio()">Back</button><button onclick="preview(draft)">Preview journey</button><button onclick="send('published')">Publish link only</button><button onclick="send('scheduled',true)">Send now</button><button class="primary" onclick="send('scheduled')">Schedule delivery</button></div>
    <p id="notice" class="notice"></p></div>
    <div class="jr-mail"><div class="eyebrow">What lands in their inbox</div>
      <div class="jr-inbox"><span class="jr-inbox-dot">✳</span><div><b id="mail-from">Dearloom</b><span id="mail-subject"></span><small id="mail-pre"></small></div></div>
      <iframe id="mail-frame" title="Email preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div></div></section>`;
  app.querySelector('.panel').addEventListener('input', () => { clearTimeout(JR.mt); JR.mt = setTimeout(jrMailPreview, 350); });
  jrMailPreview();
};
async function jrMailPreview() {
  const f = document.querySelector('#mail-frame'); if (!f) return;
  const lite = {title: draft.title, to: draft.to, from: draft.from, music: draft.music, intro: draft.intro, ending: draft.ending, occasion: draft.occasion, emailScene: draft.emailScene, email: draft.email, scenes: draft.scenes.map(s => ({title: s.title, body: s.body}))};
  try {
    const r = await api('emailpreview', {data: lite});
    f.onload = () => { try { f.style.height = f.contentDocument.documentElement.scrollHeight + 'px'; } catch (e) {} };
    /* Links in the preview open the letter preview in a new tab, never inside this little window. */
    f.srcdoc = r.html.replace(/<head>/i, '<head><base target="_blank">');
    document.querySelector('#mail-from').textContent = r.from;
    document.querySelector('#mail-subject').textContent = r.subject;
    document.querySelector('#mail-pre').textContent = r.preheader;
  } catch (e) { f.srcdoc = '<p style="font:14px system-ui;padding:20px">Preview unavailable: ' + esc(e.message) + '</p>'; }
}

/* ---------- Input: keys, swipes, resizing ---------- */
addEventListener('keydown', e => {
  if (!document.querySelector('#jr') || JR.mode !== 'read' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); jrNext(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); jrBack(); }
});
let jrTouch = null;
addEventListener('touchstart', e => { if (document.querySelector('#jr')) jrTouch = [e.touches[0].clientX, e.touches[0].clientY]; }, {passive: true});
addEventListener('touchend', e => {
  if (!jrTouch || !document.querySelector('#jr') || JR.mode !== 'read' || e.target.closest?.('textarea,input')) return;
  const dx = e.changedTouches[0].clientX - jrTouch[0], dy = e.changedTouches[0].clientY - jrTouch[1]; jrTouch = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && JR.pos >= -1) dx < 0 ? jrNext() : jrBack();
}, {passive: true});
addEventListener('resize', () => {
  clearTimeout(JR.rs);
  JR.rs = setTimeout(() => { if (!document.querySelector('#jr')) return; jrBuildWorld(); jrSetWorld(JR.pos, true); jrFxSize(); }, 200);
});

/* Startup lives at the end of ask.js. */

;
/* ################################################################
   rich.js
   ################################################################ */
/* ==================================================================
   Dearloom (v13) · Rich text (a proper word processor)
   Paragraph styles, fonts, sizes, colours, highlight, bold/italic/
   underline/strikethrough, alignment, lists, indents, line spacing,
   drop caps and links. Formatted text is stored as cleaned HTML next
   to a plain-text copy (used for emails, AI and word counts), and is
   cleaned again whenever it's shown.
   ================================================================== */

const RT_FONTS = [['Book serif', "'Literata', Georgia, serif"], ['Soft serif', "'Fraunces', Georgia, serif"], ['Romantic serif', "'Cormorant Garamond', Georgia, serif"], ['Old-style', "'EB Garamond', Georgia, serif"], ['Handwritten', "'Caveat',Georgia,serif"], ['Neat hand', "'Patrick Hand',Georgia,serif"], ['Flowing', "'Dancing Script',Georgia,serif"], ['Calligraphy', "'Pinyon Script',Georgia,serif"], ['Elegant', "'Playfair Display',Georgia,serif"], ['Old typewriter', "'Special Elite','Courier New',monospace"], ['Classic', 'Georgia, serif'], ['Clean', "system-ui, -apple-system, 'Segoe UI', sans-serif"], ['Typewriter', "'Courier New', ui-monospace, monospace"]];
const RT_SIZES = [12, 14, 16, 18, 21, 24, 28, 32, 40, 48, 60, 72];
const RT_BASE = 21;
const RT_COLORS = ['#2e231b', '#5a4636', '#8e2f3c', '#b4532a', '#9a6b22', '#2f4a35', '#1f3550', '#6b3f8c', '#ffffff'];
const RT_HIGHLIGHTS = ['transparent', '#fff1a8', '#fde2e6', '#e4f0e1', '#e3ecf8', '#f1e3d0'];

/* ---------- Cleaning ---------- */
const RT_BLOCK = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'HR']);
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

;
/* ################################################################
   mood.js
   ################################################################ */
/* ==================================================================
   Dearloom (v12) · Mood: effects, atmospheres and opening moments.
   Chosen by the sender in the questions (with suggestions from the
   occasion and feeling), changeable in the studio, and used by the
   reader and the email.
   ================================================================== */

const MOOD_EFFECTS = {
  confetti:  {name: 'Confetti', hint: 'A birthday burst'},
  balloons:  {name: 'Balloons', hint: 'Floating up gently'},
  petals:    {name: 'Rose petals', hint: 'Soft and romantic'},
  fireworks: {name: 'Fireworks', hint: 'For big news'},
  lanterns:  {name: 'Paper lanterns', hint: 'Rising into the night'},
  sparkles:  {name: 'Golden sparkles', hint: 'Warm and grateful'},
  leaves:    {name: 'Falling leaves', hint: 'Quiet and wistful'},
  fireflies: {name: 'Fireflies', hint: 'Little lights'},
  none:      {name: 'No effect', hint: 'Just the words'}
};
const MOOD_ATMOS = {
  candle:  {name: 'Warm candlelight', from: 'Heartfelt', c: ['#2a1a0e', '#7a4a1e', '#f2b260']},
  rose:    {name: 'Rose dusk', from: 'Romantic', c: ['#2c1426', '#8a3a5a', '#f4a3b4']},
  morning: {name: 'Bright morning', from: 'Playful', c: ['#8fc3ea', '#cfe6f3', '#fff1c9']},
  sepia:   {name: 'Sepia film', from: 'Nostalgic', c: ['#3a2c1e', '#8a6c4a', '#e6cfa6']},
  golden:  {name: 'Golden hour', from: 'Grateful', c: ['#5a2e12', '#d9803a', '#ffd88a']},
  dawn:    {name: 'Soft blue dawn', from: 'Gentle', c: ['#2c3456', '#8d9cc4', '#e8dff0']}
};
const MOOD_MOMENTS = {
  seal:     {name: 'Break the wax seal', hint: 'Tap the seal', art: 'seal'},
  candles:  {name: 'Blow out the candles', hint: 'Tap, or blow into the mic', art: 'cake'},
  ribbon:   {name: 'Untie the ribbon', hint: 'Drag the bow loose', art: 'bow'},
  firework: {name: 'Light the fuse', hint: 'Tap to light it', art: 'sparkle'},
  lantern:  {name: 'Release a lantern', hint: 'Hold to light it', art: 'moon'}
};
const MOOD_BY_OCCASION = {
  'Birthday': ['confetti', 'candles'], 'Anniversary': ['petals', 'ribbon'], 'Just because': ['fireflies', 'seal'], 'Thank you': ['sparkles', 'seal'],
  'I’m sorry': ['leaves', 'seal'], 'Missing you': ['lanterns', 'lantern'], 'Goodbye': ['lanterns', 'lantern'], 'Congratulations': ['fireworks', 'firework']
};
const MOOD_BY_TONE = {Heartfelt: 'candle', Romantic: 'rose', Playful: 'morning', Nostalgic: 'sepia', Grateful: 'golden', Gentle: 'dawn'};
const moodList = v => Array.isArray(v) ? v.filter(Boolean) : v ? [v] : [];
function moodSuggest(occasions, tones) {
  const o = moodList(occasions)[0], m = MOOD_BY_OCCASION[o] || ['fireflies', 'seal'];
  const atmos = moodList(tones).map(t => MOOD_BY_TONE[t]).filter(Boolean);
  return {effect: m[0], moment: m[1], atmos: atmos.length ? [...new Set(atmos)].slice(0, 3) : ['candle']};
}
/* A tiny animated preview of an effect (pure CSS). */
function fxMini(key) { return key === 'none' ? '<span class="fx-mini fx-none" aria-hidden="true">—</span>' : `<span class="fx-mini fx-${key}" aria-hidden="true">${'<i></i>'.repeat(7)}</span>`; }
/* A blended swatch for one or more atmospheres. */
function atmosGradient(keys) {
  const ks = moodList(keys).filter(k => MOOD_ATMOS[k]); if (!ks.length) ks.push('candle');
  if (ks.length === 1) { const c = MOOD_ATMOS[ks[0]].c; return `linear-gradient(160deg,${c[0]},${c[1]} 60%,${c[2]})`; }
  return `linear-gradient(120deg,${ks.map((k, i) => `${MOOD_ATMOS[k].c[1]} ${Math.round(i / (ks.length - 1) * 100)}%`).join(',')})`;
}
function atmosSwatch(k) { const c = MOOD_ATMOS[k].c; return `background:radial-gradient(circle at 70% 30%,${c[2]}aa,transparent 55%),linear-gradient(160deg,${c[0]},${c[1]})`; }

;
/* ################################################################
   ask.js
   ################################################################ */
/* ==================================================================
   Dearloom (v12) · The writing desk (guided questions)
   Six core pages, then optional extra chapters, then finishing
   touches. Every answer autosaves; anything can be skipped.
   ================================================================== */

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const ASK_CORE = [
  {title: 'Who is this letter for?', hint: 'Their name, or whatever you call them.', fields: [{k: 'to', type: 'text', ph: 'Their name', req: true}, {k: 'relation', type: 'chips', multi: true, label: 'They are… (pick any)', opts: ['My partner', 'My best friend', 'My mum', 'My dad', 'My sibling', 'Someone I miss', 'Future me', 'A dear friend']}]},
  {title: 'What’s the occasion?', hint: 'Pick as many as fit.', fields: [{k: 'occasion', type: 'chips', multi: true, opts: ['Birthday', 'Anniversary', 'Just because', 'Thank you', 'I’m sorry', 'Missing you', 'Goodbye', 'Congratulations']}, {k: 'tone', type: 'chips', multi: true, label: 'And how should it feel? (pick any)', opts: ['Heartfelt', 'Romantic', 'Playful', 'Nostalgic', 'Grateful', 'Gentle']}]},
  {title: 'Set the mood.', hint: 'I’ve suggested these from your answers. Change anything you like.', mood: true, fields: [{type: 'effect'}, {type: 'atmos'}, {type: 'moment'}]},
  {title: 'Take me back. How did it all begin?', hint: 'The first time you met, the first thing you noticed, where you were.', fields: [{k: 'begin', type: 'long', photo: true, ph: 'It was raining, and you…'}]},
  {title: 'What do you love most about {to}?', hint: 'Be specific. The small things count the most.', fields: [{k: 'admire', type: 'long', photo: true}]},
  {title: 'If they only read one thing, what should it say?', hint: 'This becomes the final letter, the last page they turn.', fields: [{k: 'ending', type: 'long'}]},
  {title: 'Sign it, and choose a song.', hint: 'The song starts softly the moment they break the seal.', fields: [{k: 'from', type: 'text', ph: 'Your name', label: 'Signed,'}, {type: 'music'}]}
];
const ASK_EXTRA = [
  {k: 'little', icon: 'ticket', name: 'An inside joke', title: 'What’s a little thing only the two of you would understand?', hint: 'A nickname, a ritual, a song you both know by heart.', chapter: 'Just between us', photo: true},
  {k: 'moment', icon: 'camera', name: 'A moment I’ll never forget', title: 'Tell me about a moment you’ll never forget.', hint: 'Where were you? What did it feel like?', chapter: 'The moment I keep', photo: true},
  {k: 'secret', icon: 'seal', name: 'Something I’ve never said', title: 'Is there something you’ve never said out loud?', hint: 'It’s tucked away as a hidden note they can choose to open.', secret: true},
  {k: 'future', icon: 'star', name: 'What I hope for us', title: 'What do you hope for, for {to}?', hint: 'A place you want to go, a promise, a wish.', chapter: 'Somewhere ahead'},
  {k: 'thanks', icon: 'letter', name: 'A thank you', title: 'What do you want to thank {to} for?', hint: 'Big or small. Both count.', chapter: 'Thank you for this'},
  {k: 'own', icon: 'plane', name: 'Write your own chapter', title: 'Your own chapter.', hint: 'Give it a title, then write whatever you like.', own: true, photo: true}
];
const AS = (() => { try { return JSON.parse(localStorage.getItem('unfoldAsk2') || 'null') || {view: 'intro', a: {}}; } catch (e) { return {view: 'intro', a: {}}; } })();
function askSave() { try { localStorage.setItem('unfoldAsk2', JSON.stringify(AS)); } catch (e) { try { localStorage.setItem('unfoldAsk2', JSON.stringify({...AS, a: {...AS.a, photos: {}, musicFile: '', extras: (AS.a.extras || []).map(x => ({...x, photo: ''}))}})); } catch (e2) {} } }
const askTo = () => (AS.a.to || '').trim() || 'them';
const askText = s => esc(String(s).replace(/\{to\}/g, askTo()));
function askChosenStickers() { return AS.a.decor || []; }

/* ---------- Shared helpers used across the app ---------- */
function jrExit() { jrClear(); document.body.classList.remove('reader-mode', 'journey-mode', 'desk-mode'); JR.mode = null; document.querySelector('.sp-modal')?.remove(); }
function jrPreviewFrom(d, back) { preview(d); JR.back = back; }
leaveReader = function () { const b = JR.back; JR.back = null; stopMusic(); jrExit(); (b || studio)(); };
for (const n of ['studio', 'library', 'auth', 'templates']) { const f = window[n]; window[n] = function (...a) { stopMusic(); jrExit(); return f.apply(this, a); }; }
creation = () => askStart();
function askBlank() { id = null; draft = blank(); idx = 0; studioTab = 'opening'; save(); studio(); }

/* ---------- The desk ---------- */
const THEME_BTN = () => document.querySelector('header .theme-toggle')?.outerHTML || '';
function deskShell() {
  if (document.querySelector('.desk')) return;
  jrExit(); stopMusic();
  document.body.classList.add('desk-mode');
  app.innerHTML = `<div class="desk"><div class="desk-glow" aria-hidden="true"></div>
    <div class="desk-top"><button class="desk-exit" onclick="askExit()" aria-label="Save and exit"><span aria-hidden="true">✕</span> <b>Save &amp; exit</b></button><div class="desk-prog" id="desk-prog"></div><div class="desk-tools"><span id="desk-save-st" class="desk-save-st" role="status" aria-live="polite"></span><button class="desk-save" onclick="askSaveNow()">Save</button>${THEME_BTN()}</div></div>
    <div class="desk-body"><div class="desk-stage" id="desk-stage"></div><aside class="desk-preview" id="desk-preview" aria-label="Live preview of your letter" hidden></aside></div><p id="notice" class="desk-notice" role="status" aria-live="polite"></p></div>`;
  app.querySelector('.desk').addEventListener('input', () => { const n = document.querySelector('#notice'); if (n && n.textContent) n.textContent = ''; askCollect(); clearTimeout(AS.pt); AS.pt = setTimeout(askPreview, 250); });
  scrollTo(0, 0);
}
function deskSwap(html, dir = 1) {
  const st = document.querySelector('#desk-stage'); if (!st) return;
  const old = st.firstElementChild, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const put = () => {
    st.innerHTML = `<div class="desk-page ${reduce ? '' : dir > 0 ? 'turn-in' : 'turn-back-in'}">${html}</div>`;
    const pg = st.firstElementChild; pg.addEventListener('animationend', e => { if (e.target === pg) pg.className = 'desk-page'; }, {once: true});
    scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'});
    const f = st.querySelector('[data-autofocus]'); if (f && matchMedia('(pointer:fine)').matches) f.focus({preventScroll: true});
  };
  if (old && !reduce) { old.classList.add(dir > 0 ? 'turn-out' : 'turn-back-out'); setTimeout(put, 380); } else put();
}
function deskProgress(i) {
  const pv = document.querySelector('#desk-preview'); if (pv) { pv.hidden = !(typeof i === 'number' || ['Extra chapters', 'Extra chapter', 'Finishing touches'].includes(i)); document.querySelector('.desk')?.classList.toggle('has-preview', !pv.hidden); if (!pv.hidden) setTimeout(askPreview, 0); }
  const p = document.querySelector('#desk-prog'); if (!p) return;
  if (typeof i !== 'number') { p.innerHTML = i ? `<span class="desk-prog-label">${i}</span>` : ''; return; }
  p.innerHTML = `<span class="desk-prog-label">Page ${ROMAN[i]} of ${ROMAN[ASK_CORE.length - 1]}</span><span class="desk-ribbon" aria-hidden="true">${ASK_CORE.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'here' : ''}"></i>`).join('')}</span>`;
}
function askStart() {
  deskShell(); deskProgress(null);
  const a = AS.a, resume = a.to && AS.view !== 'intro';
  deskSwap(`<section class="desk-card desk-intro">
    <div class="desk-seal" aria-hidden="true">✳</div>
    <h1 class="desk-q">Let’s write something <em>worth keeping.</em></h1>
    <p class="desk-lead">Six short pages of questions, then you can add as many extra chapters as you like. Answer in your own words, skip anything, and I’ll bind it into a letter you can watch, change and send.</p>
    <div class="desk-intro-cta">${resume ? `<button class="primary big" onclick="askShow(AS.view,1)">Continue your letter for ${esc(a.to)} →</button><button class="desk-link" onclick="askReset()">Start a new one instead</button>` : `<button class="primary big" data-autofocus onclick="askShow(0,1)">Begin →</button>`}</div>
    <p class="desk-alt">Prefer a blank page? <button class="desk-link" onclick="askBlank()">Open the studio</button> or <button class="desk-link" onclick="templates()">use a template</button>.</p>
  </section>`);
}
function askReset() { AS.view = 0; AS.a = {}; delete AS.sid; askSave(); askShow(0, 1); }
function askExit() { askCollect(); askSave(); stopMusic(); home(); }
function askShow(v, dir = 1) {
  if (SP.obj && !(typeof v === 'number' && ASK_CORE[v]?.fields.some(f => f.type === 'music'))) { stopMusic(); SP.playing = null; SP.obj = null; }
  AS.view = v; askSave(); deskShell();
  if (typeof v === 'number') return askCore(v, dir);
  if (v === 'hub') return askHub(dir);
  if (v === 'touch') return askTouch(dir);
  if (v?.extra) return askExtra(v, dir);
  askStart();
}

/* ---------- Fields ---------- */
function askField(f) {
  const v = AS.a[f.k] ?? '';
  const label = f.label ? `<p class="desk-label">${askText(f.label)}</p>` : '';
  if (f.type === 'text') return `${label}<input class="desk-input" data-k="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" autocomplete="off" ${f.req ? 'required aria-required="true"' : ''} data-autofocus onkeydown="if(event.key==='Enter'){event.preventDefault();askNext()}">`;
  if (f.type === 'chips') { const sel = moodList(v); return `${label}<div class="desk-chips" role="group" aria-label="${esc(f.label || 'Choose')}">${f.opts.map(o => `<button type="button" class="desk-chip ${sel.includes(o) ? 'on' : ''}" aria-pressed="${sel.includes(o)}" onclick="askChip('${f.k}',${esc(JSON.stringify(o))},this,${!!f.multi})">${esc(o)}</button>`).join('')}</div>`; }
  if (f.type === 'effect') return `<p class="desk-label">The effect</p><div class="mood-grid fx" role="radiogroup" aria-label="Effect">${Object.entries(MOOD_EFFECTS).map(([k, e]) => `<button type="button" role="radio" aria-checked="${AS.a.effect === k}" class="mood-card ${AS.a.effect === k ? 'on' : ''}" onclick="askMood('effect','${k}',this)">${fxMini(k)}<b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>`;
  if (f.type === 'atmos') return `<p class="desk-label">The atmosphere <span>pick one or blend a few</span></p><div class="mood-grid at" role="group" aria-label="Atmosphere">${Object.entries(MOOD_ATMOS).map(([k, e]) => `<button type="button" aria-pressed="${moodList(AS.a.atmos).includes(k)}" class="mood-card ${moodList(AS.a.atmos).includes(k) ? 'on' : ''}" onclick="askMood('atmos','${k}',this)"><span class="mood-sw" style="${atmosSwatch(k)}" aria-hidden="true"></span><b>${e.name}</b><small>for ${e.from.toLowerCase()}</small></button>`).join('')}</div>`;
  if (f.type === 'moment') return `<p class="desk-label">How they open it</p><div class="mood-grid mo" role="radiogroup" aria-label="Opening moment">${Object.entries(MOOD_MOMENTS).map(([k, e]) => `<button type="button" role="radio" aria-checked="${AS.a.moment === k}" class="mood-card ${AS.a.moment === k ? 'on' : ''}" onclick="askMood('moment','${k}',this)"><span class="mood-art" aria-hidden="true">${stkSVG(e.art)}</span><b>${e.name}</b><small>${e.hint}</small></button>`).join('')}</div>`;
  if (f.type === 'long') return `${label}<textarea class="desk-text" data-k="${f.k}" rows="6" placeholder="${esc(f.ph || 'Write it the way you’d say it…')}" data-autofocus onkeydown="if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();askNext()}">${esc(v)}</textarea>${f.photo ? askPhotoField(AS.a.photos?.[f.k], `askPhoto('${f.k}',`) : ''}`;
  if (f.type === 'music') { SP.obj = AS.a; return `<p class="desk-label">The soundtrack</p>${soundPicker()}`; }
  return '';
}
function askPhotoField(src, call) {
  return `<div class="desk-photo">${src ? `<figure><img src="${esc(src)}" alt="Your photo"><button type="button" class="desk-link" onclick="${call}null)">Remove photo</button></figure>` : `<label class="desk-add"><span>＋ Add a photo</span><small>Optional · PNG, JPEG or WebP</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange="${call}this.files[0])"></label>`}</div>`;
}
function askCollect() { document.querySelectorAll('#desk-stage [data-k]').forEach(el => { AS.a[el.dataset.k] = el.value.trim(); }); askSave(); }
function askChip(k, v, btn, multi) {
  if (multi) { const cur = moodList(AS.a[k]); AS.a[k] = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; }
  else AS.a[k] = AS.a[k] === v ? '' : v;
  if (k === 'occasion' || k === 'tone') AS.a.moodTouched = false;
  askSave();
  const sel = moodList(AS.a[k]);
  btn.parentElement.querySelectorAll('.desk-chip').forEach(b => { const on = sel.includes(b.textContent); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  askPreview();
}
function askMood(k, v, btn) {
  if (k === 'atmos') { const cur = moodList(AS.a.atmos); AS.a.atmos = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v].slice(-3); if (!AS.a.atmos.length) AS.a.atmos = [v]; }
  else AS.a[k] = v;
  AS.a.moodTouched = true; askSave();
  const box = btn.parentElement, sel = k === 'atmos' ? AS.a.atmos : [AS.a[k]];
  box.querySelectorAll('.mood-card').forEach(b => { const key = (b.getAttribute('onclick').match(/'([a-z]+)',this/) || [])[1], on = sel.includes(key); b.classList.toggle('on', on); b.setAttribute(k === 'atmos' ? 'aria-pressed' : 'aria-checked', on); });
  askPreview();
}
function askMoodDefaults() { if (AS.a.moodTouched && AS.a.effect) return; const s = moodSuggest(AS.a.occasion, AS.a.tone); AS.a.effect = s.effect; AS.a.moment = s.moment; AS.a.atmos = s.atmos; askSave(); }
function askReadImage(f, done) {
  if (!f) return done(null);
  imgShrink(f, done);
}
function askPhoto(k, f) {
  askCollect();
  askReadImage(f, src => { AS.a.photos = AS.a.photos || {}; if (src) AS.a.photos[k] = src; else delete AS.a.photos[k]; askSave(); const box = document.querySelector('.desk-photo'); if (box) box.outerHTML = askPhotoField(AS.a.photos[k], `askPhoto('${k}',`); });
}

/* ---------- Core pages ---------- */
function askCore(i, dir) {
  const q = ASK_CORE[i], last = i === ASK_CORE.length - 1;
  if (!q) return askShow('hub', dir);
  if (q.mood) askMoodDefaults();
  deskProgress(i);
  deskSwap(`<section class="desk-card"><p class="desk-count">Page ${ROMAN[i]}</p>
    <h1 class="desk-q">${askText(q.title)}</h1>${q.hint ? `<p class="desk-hint">${askText(q.hint)}</p>` : ''}
    <div class="desk-fields">${q.fields.map(askField).join('')}</div></section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span>${q.fields.some(f => f.req) ? '' : '<button class="desk-link" onclick="askNext(true)">Skip</button>'}<button class="primary" onclick="askNext()">${last ? 'Continue to chapters →' : 'Continue →'}</button></div>`, dir);
}
function askNext(skip) {
  const v = AS.view;
  if (typeof v !== 'number') return;
  if (!skip) askCollect();
  const req = ASK_CORE[v].fields.find(f => f.req);
  if (req && !(AS.a[req.k] || '').trim()) { const el = document.querySelector(`[data-k="${req.k}"]`); el?.classList.add('shake'); setTimeout(() => el?.classList.remove('shake'), 500); el?.focus(); return notice('Add a name to continue.'); }
  notice('');
  askShow(v + 1 < ASK_CORE.length ? v + 1 : 'hub', 1);
}
function askBack() {
  askCollect(); const v = AS.view;
  if (v === 0) return askStart();
  if (typeof v === 'number') return askShow(v - 1, -1);
  if (v === 'hub') return askShow(ASK_CORE.length - 1, -1);
  if (v === 'touch') return askShow('hub', -1);
}

/* ---------- Optional chapters ---------- */
function askChapters() {
  const a = AS.a, t = s => (s || '').trim(), photos = a.photos || {}, out = [];
  if (t(a.begin)) out.push({title: 'Where it all began', body: t(a.begin), media: photos.begin || ''});
  for (const x of a.extras || []) { const p = ASK_EXTRA.find(e => e.k === x.k); if (p && !p.secret && t(x.body)) out.push({title: p.own ? (t(x.title) || 'One more thing') : p.chapter, body: t(x.body), media: x.photo || '', ref: x.id}); }
  if (t(a.admire)) out.push({title: 'What I love about you', body: t(a.admire), media: photos.admire || ''});
  return out;
}
function askHub(dir) {
  deskProgress('Extra chapters');
  const ex = AS.a.extras || [], ch = askChapters(), secret = ex.find(x => x.k === 'secret' && (x.body || '').trim());
  const toc = ch.map((c, i) => `<li><b>${ROMAN[i]}</b><span>${esc(c.title)}</span>${c.ref ? `<button class="desk-link" onclick="askShow({extra:'edit',id:'${c.ref}'},1)">Edit</button>` : ''}</li>`).join('') + (secret ? `<li class="secret"><b>✉</b><span>A hidden note</span><button class="desk-link" onclick="askShow({extra:'edit',id:'${secret.id}'},1)">Edit</button></li>` : '') + `<li class="end"><b>♥</b><span>The final letter</span></li>`;
  deskSwap(`<section class="desk-card wide"><p class="desk-count">Optional</p>
    <h1 class="desk-q">Want to add more chapters?</h1>
    <p class="desk-hint">Each one becomes another page in ${esc(askTo())}’s letter. Add as many as you like, or none at all.</p>
    <div class="desk-hub">
      <div><p class="desk-label">Your letter so far</p><ol class="desk-toc">${toc}</ol></div>
      <div><p class="desk-label">Add a chapter</p><div class="desk-prompts">${ASK_EXTRA.map(p => { const done = !p.own && ex.some(x => x.k === p.k && (x.body || '').trim()); return `<button class="desk-prompt ${done ? 'done' : ''}" onclick="askShow({extra:'${p.k}'},1)"><span class="desk-prompt-art">${stkSVG(p.icon)}</span><span><b>${esc(p.name)}</b><small>${done ? '✓ Added · tap to edit' : p.secret ? 'A hidden note' : 'A new page'}</small></span></button>`; }).join('')}</div></div>
    </div></section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span><button class="primary" onclick="askShow('touch',1)">Finishing touches →</button></div>`, dir);
}
function askExtra(v, dir) {
  const ex = AS.a.extras = AS.a.extras || [];
  let item = v.id ? ex.find(x => x.id === v.id) : null;
  const p = ASK_EXTRA.find(e => e.k === (item ? item.k : v.extra)); if (!p) return askShow('hub', -1);
  if (!item && !p.own) item = ex.find(x => x.k === p.k);
  const cur = item || {id: 'x' + Date.now().toString(36), k: p.k, title: '', body: '', photo: ''};
  AS.editing = cur;
  deskProgress('Extra chapter');
  deskSwap(`<section class="desk-card"><p class="desk-count">${esc(p.name)}</p>
    <h1 class="desk-q">${askText(p.title)}</h1>${p.hint ? `<p class="desk-hint">${askText(p.hint)}</p>` : ''}
    <div class="desk-fields">${p.own ? `<p class="desk-label">Chapter title</p><input class="desk-input" id="ex-title" value="${esc(cur.title)}" placeholder="e.g. Our first trip together" data-autofocus>` : ''}
    <textarea class="desk-text" id="ex-body" rows="7" placeholder="Write it the way you’d say it…" ${p.own ? '' : 'data-autofocus'}>${esc(cur.body)}</textarea>
    ${p.photo ? askPhotoField(cur.photo, 'askExtraPhoto(') : ''}</div></section>
    <div class="desk-actions"><button class="ghost" onclick="askShow('hub',-1)">Cancel</button><span></span>${item ? '<button class="desk-link danger" onclick="askExtraRemove()">Remove</button>' : ''}<button class="primary" onclick="askExtraSave()">Save chapter</button></div>`, dir);
}
function askExtraPhoto(f) { askReadImage(f, src => { AS.editing.photo = src || ''; const box = document.querySelector('.desk-photo'); if (box) box.outerHTML = askPhotoField(AS.editing.photo, 'askExtraPhoto('); }); }
function askExtraSave() {
  const c = AS.editing, body = document.querySelector('#ex-body').value.trim(), t = document.querySelector('#ex-title');
  if (!body) return notice('Write something first, or press Cancel.');
  c.body = body; if (t) c.title = t.value.trim();
  const ex = AS.a.extras = AS.a.extras || []; if (!ex.includes(c) && !ex.some(x => x.id === c.id)) ex.push(c); else { const i = ex.findIndex(x => x.id === c.id); ex[i] = c; }
  askSave(); askShow('hub', -1);
}
function askExtraRemove() { const c = AS.editing; AS.a.extras = (AS.a.extras || []).filter(x => x.id !== c.id); askSave(); askShow('hub', -1); }

/* ---------- Finishing touches ---------- */
function askSticker(k) {
  const a = AS.a.decor = AS.a.decor || [];
  const j = a.indexOf(k); if (j >= 0) a.splice(j, 1); else if (a.length < 6) a.push(k); else return notice('Six is the limit. Tap one to remove it first.');
  askSave(); stkRefresh(); const n = document.querySelector('#stk-n'); if (n) n.textContent = a.length;
}
function askTouch(dir) {
  deskProgress('Finishing touches');
  if (stkTab === 'Emoji') stkTab = 'Love';
  deskSwap(`<section class="desk-card wide"><p class="desk-count">Finishing touches</p>
    <h1 class="desk-q">Scatter a few stickers through it.</h1>
    <p class="desk-hint">Pressed flowers, stamps, washi tape. Choose up to six, or skip this.</p>
    <p class="desk-label"><b id="stk-n">${(AS.a.decor || []).length}</b> of 6 chosen</p>${stkPicker('askSticker', AS.a.decor || [])}
    ${session ? `<label class="desk-ai"><input type="checkbox" ${AS.a.polish ? 'checked' : ''} onchange="AS.a.polish=this.checked;askSave()"> ✧ Gently polish my wording with AI <small>(your answers are sent to Groq)</small></label>` : ''}
    </section>
    <div class="desk-actions"><button class="ghost" onclick="askBack()">← Back</button><span></span><button class="primary big" onclick="askBuild()">Bind my letter ✧</button></div>`, dir);
}

/* ---------- Binding ---------- */
function askCompose() {
  const a = AS.a, to = (a.to || '').trim() || 'you', t = s => (s || '').trim(), occ = moodList(a.occasion)[0], tone = moodList(a.tone)[0];
  const titles = {'Birthday': `Happy birthday, ${to}`, 'Anniversary': 'Us, so far', 'Just because': `A little letter for ${to}`, 'Thank you': `Thank you, ${to}`, 'I’m sorry': `${to}, I’m sorry`, 'Missing you': `Missing you, ${to}`, 'Goodbye': 'Before you go', 'Congratulations': `Look at you, ${to}`};
  const intros = {'Heartfelt': 'There are things I’ve wanted to tell you for a long time. So I wrote them down, and bound them here for you.', 'Romantic': 'Come and sit with me for a few minutes. I want to show you us, the way I see it.', 'Playful': 'Okay. Get comfy. This is a very official record of some very important memories.', 'Nostalgic': 'Some moments stay with us forever. Let me walk you back through a few of mine.', 'Grateful': 'I don’t say thank you enough. So here it is, one page at a time.', 'Gentle': 'Take your time with this. There’s no rush. It’s just for you.'};
  const endings = {'Birthday': `Happy birthday, ${to}. Here’s to another year of you, and to every page we haven’t written yet.`, 'Thank you': 'Thank you, for all of it. I hope you know how much you matter.', 'I’m sorry': 'I’m sorry. I hope this helps you see how much you mean to me.', 'Missing you': 'Wherever you are reading this, I’m missing you. Come home soon.'};
  const scenes = askChapters().map(c => ({title: c.title, body: c.body, secret: '', media: c.media || '', kind: c.media ? 'image' : '', choices: ''}));
  const secret = t((a.extras || []).find(x => x.k === 'secret')?.body);
  if (secret) { if (scenes.length) scenes[Math.min(scenes.length - 1, Math.floor(scenes.length / 2))].secret = secret; else scenes.push({title: 'One more thing', body: 'There’s a note tucked in here. Open it whenever you’re ready.', secret, media: '', kind: '', choices: ''}); }
  if (!scenes.length) scenes.push({title: 'For you', body: 'I wanted you to have this. That’s all. That’s everything.', secret: '', media: '', kind: '', choices: ''});
  const mood = a.effect ? {effect: a.effect, moment: a.moment, atmos: moodList(a.atmos)} : moodSuggest(a.occasion, a.tone);
  return {...blank(), title: titles[occ] || `A letter for ${to}`, to: t(a.to), from: t(a.from), intro: intros[tone] || intros.Heartfelt, ending: t(a.ending) || endings[occ] || `Thank you for being part of my story, ${to}. Here’s to everything still ahead.`, scenes, decor: (a.decor || []).filter(k => STK[k]), music: a.music || '', musicFile: a.music === 'Custom song' ? a.musicFile || '' : '', musicName: a.musicName || '', musicVolume: a.musicVolume ?? .35, musicStart: a.musicStart || 0, musicEnd: a.musicEnd || 0, musicFadeIn: a.musicFadeIn !== false, musicFadeOut: a.musicFadeOut !== false, relation: moodList(a.relation), occasion: moodList(a.occasion), tone: moodList(a.tone), effect: mood.effect, moment: mood.moment, atmos: mood.atmos};
}
async function askBuild() {
  stopMusic(); SP.playing = null; SP.obj = null;
  const d = askCompose(), lines = ['Gathering your pages…', ...d.scenes.map(s => `Binding “${s.title}”…`), 'Pressing the flowers…', 'Warming the wax…'];
  deskProgress('Binding');
  deskSwap(`<section class="desk-bind" role="status"><div class="desk-candle" aria-hidden="true"><i class="flame"></i><i class="wax"></i></div><h1 class="desk-bind-line" id="bind-line">${lines[0]}</h1></section>`, 1);
  let k = 0; const tick = setInterval(() => { const el = document.querySelector('#bind-line'); if (!el) return clearInterval(tick); k = Math.min(k + 1, lines.length - 1); el.textContent = lines[k]; }, 650);
  const wait = new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(4200, 650 * lines.length)));
  let out = d;
  if (AS.a.polish && session) {
    try {
      const prompt = `Polish this personal letter. Keep the writer's own words, voice and every fact; only smooth the phrasing, fix grammar and help it flow. Never invent memories, names or events. Return exactly ${d.scenes.length} scenes in the same order.\nRecipient: ${d.to}\nRelationship: ${moodList(d.relation).join(', ')}\nOccasion: ${moodList(d.occasion).join(', ')}\nTone: ${moodList(d.tone).join(', ')}\n\nTitle: ${d.title}\nIntro: ${d.intro}\n${d.scenes.map((s, i) => `Scene ${i + 1} title: ${s.title}\nScene ${i + 1} body: ${s.body}`).join('\n')}\nFinal letter: ${d.ending}`;
      const j = (await api('ai', {consent: true, mode: 'journey', prompt})).journey;
      out = {...d, title: j.title || d.title, intro: j.intro || d.intro, ending: j.ending || d.ending, scenes: j.scenes.length === d.scenes.length ? d.scenes.map((s, i) => ({...s, title: j.scenes[i].title || s.title, body: j.scenes[i].body || s.body})) : d.scenes};
    } catch (e) { notice('AI polish skipped: ' + e.message); }
  }
  await wait; clearInterval(tick);
  try { if (draft && (draft.scenes?.some(s => s.body) || id)) localStorage.setItem('unfoldDraftPrevious', JSON.stringify(draft)); } catch (e) {}
  /* If the answers were already saved to the account, the finished letter replaces that same copy. */
  const sid = AS.sid || null; id = sid; draft = sid ? {...out, _sid: sid} : out; idx = 0; studioTab = 'opening'; save();
  AS.view = 'intro'; AS.a = {}; delete AS.sid; askSave();
  askResult(true);
}
function askResult(fresh) {
  deskShell(); deskProgress('Your letter is ready');
  const d = draft, secrets = d.scenes.filter(s => s.secret).length;
  deskSwap(`<section class="desk-done">
    <p class="lib-kicker">Bound and ready</p>
    <h1 class="desk-done-title">${esc(d.title)}</h1>
    <p class="desk-lead">${d.scenes.length} chapter${d.scenes.length === 1 ? '' : 's'}${secrets ? ', a hidden note' : ''} and a final letter${d.to ? ' for ' + esc(d.to) : ''}${d.music ? ', with ' + esc(d.music === 'Custom song' ? (d.musicName || 'your song') : d.music) + ' playing' : ''}.</p>
    <ol class="desk-contents">${d.scenes.map((s, i) => `<li><b>${ROMAN[i]}</b><span>${esc(s.title)}</span>${s.secret ? '<i title="Has a hidden note">✉</i>' : ''}</li>`).join('')}<li class="end"><b>♥</b><span>The final letter</span></li></ol>
    <div class="desk-done-cta"><button class="primary big" onclick="jrPreviewFrom(draft,()=>askResult())">▶ Read it as they will</button><button class="big" onclick="studio()">Edit in the studio</button><button class="big" onclick="delivery()">Seal &amp; send ✉</button><button class="big kp-save" onclick="kpSaveNow(this)">Save</button><button class="big kp-offer" onclick="kpDownloads()">⤓ Keep a copy</button></div>
    <button class="desk-link" onclick="askStart()">Write another letter</button>
  </section>`, 1);
  if (fresh) document.querySelector('.desk')?.classList.add('celebrate');
}

/* ---------- Live preview beside the questions ---------- */
function askPreview() {
  const pv = document.querySelector('#desk-preview'); if (!pv || pv.hidden) return;
  const d = askCompose(), fx = d.effect || 'none', song = AS.a.music ? (AS.a.music === 'Custom song' ? (AS.a.musicName || 'Your song') : AS.a.music) : '';
  const ch = askChapters(), secret = (AS.a.extras || []).some(x => x.k === 'secret' && (x.body || '').trim());
  pv.innerHTML = `<p class="desk-label">Live preview</p>
    <div class="pv-book" style="--atmos:${atmosGradient(d.atmos)}">
      <div class="pv-sky">${fxMini(fx)}<span class="pv-moment">${stkSVG(MOOD_MOMENTS[d.moment]?.art || 'seal')}</span></div>
      <div class="pv-page">
        <p class="pv-kick">${AS.a.to ? 'A letter for ' + esc(AS.a.to) : 'A letter for…'}</p>
        <h3 class="pv-title">${AS.a.to || AS.a.occasion ? esc(d.title) : '<i>Your title appears here</i>'}</h3>
        <ol class="pv-toc">${ch.map((c, i) => `<li><b>${ROMAN[i]}</b>${esc(c.title)}</li>`).join('') || '<li class="empty"><b>·</b>Your chapters appear as you answer</li>'}${secret ? '<li><b>✉</b><i>a hidden note</i></li>' : ''}<li><b>♥</b>The final letter</li></ol>
        ${AS.a.from ? `<p class="pv-sign">— ${esc(AS.a.from)}</p>` : ''}
      </div>
    </div>
    <ul class="pv-facts">
      <li><span>Effect</span><b>${MOOD_EFFECTS[fx]?.name || '—'}</b></li>
      <li><span>Atmosphere</span><b>${moodList(d.atmos).map(k => MOOD_ATMOS[k]?.name).filter(Boolean).join(' + ') || '—'}</b></li>
      <li><span>Opens by</span><b>${MOOD_MOMENTS[d.moment]?.name || '—'}</b></li>
      <li><span>Song</span><b>${esc(song) || 'None yet'}</b></li>
    </ul>`;
}

;
/* ################################################################
   seal.js
   ################################################################ */
/* ==================================================================
   Dearloom (v12) · Seal & send
   Three clear choices (now, on a date, or just a link), sign-in
   right on the page, a live inbox preview, and a proper "sealed"
   moment at the end.
   ================================================================== */

const SEAL = {when: 'now', email: '', due: '', repeat: '0'};
const EMAIL_SCENES = {birthday: 'Birthday cake', anniversary: 'Rings & roses', justbecause: 'Firefly jar', thankyou: 'A bouquet', sorry: 'After the rain', missingyou: 'Paper lanterns', goodbye: 'Paper plane', congrats: 'Fireworks', candle: 'Candlelit desk'};
const SCENE_BY_OCC = {'Birthday': 'birthday', 'Anniversary': 'anniversary', 'Just because': 'justbecause', 'Thank you': 'thankyou', 'I’m sorry': 'sorry', 'Missing you': 'missingyou', 'Goodbye': 'goodbye', 'Congratulations': 'congrats'};
const sealSuggested = () => SCENE_BY_OCC[moodList(draft.occasion)[0]] || 'candle';
const sealScene = () => EMAIL_SCENES[draft.emailScene] ? draft.emailScene : sealSuggested();
function sealArt(k) { checkpoint(); draft.emailScene = k; save(); document.querySelectorAll('.seal-art').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); jrMailPreview(); }
const sealUrl = r => r.url || location.origin + '/letter.html?letter=' + r.id;

delivery = function () {
  stopMusic(); jrExit();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone, d = draft;
  const when = [['now', '✉', 'Right now', 'It lands in their inbox within a minute or two.'], ['date', '◷', 'On a special date', 'A birthday, an anniversary, or years from now.'], ['link', '⚭', 'Just a private link', 'No email. You share the link yourself.']];
  app.innerHTML = `<div class="seal-page">
    <div class="seal-head"><p class="lib-kicker">Seal &amp; send</p><h1 class="lib-h2">Send <em>${esc(d.title)}</em> on its way.</h1></div>
    <div class="seal-grid">
      <div class="seal-form">
        <section class="seal-step"><span class="seal-n" aria-hidden="true">I</span><div class="seal-body">
          <h2>How should it arrive?</h2>
          <div class="seal-when" role="radiogroup" aria-label="Delivery">${when.map(([k, ic, t, p]) => `<button type="button" role="radio" aria-checked="${SEAL.when === k}" class="seal-opt ${SEAL.when === k ? 'on' : ''}" onclick="sealWhen('${k}')"><span class="seal-ic" aria-hidden="true">${ic}</span><b>${t}</b><small>${p}</small></button>`).join('')}</div>
          <div class="seal-date" ${SEAL.when === 'date' ? '' : 'hidden'}>
            <label for="due">Date and time <span class="small">(${esc(tz)})</span></label><input id="due" type="datetime-local" value="${esc(SEAL.due)}" oninput="SEAL.due=this.value">
            <label for="repeat">Send it again</label><select id="repeat" onchange="SEAL.repeat=this.value">${[['0', 'Just once'], ['365', 'Every year (perfect for birthdays)'], ['30', 'Every month'], ['7', 'Every week']].map(([v, t]) => `<option value="${v}" ${SEAL.repeat === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div></div></section>
        <section class="seal-step" ${SEAL.when === 'link' ? 'hidden' : ''} id="seal-who"><span class="seal-n" aria-hidden="true">II</span><div class="seal-body">
          <h2>Who is it going to?</h2>
          <label for="recipient">${d.to ? esc(d.to) + '’s' : 'Their'} email address</label><input id="recipient" type="email" autocomplete="email" placeholder="them@example.com" value="${esc(SEAL.email)}" oninput="SEAL.email=this.value.trim()">
          <p class="small">Writing to your future self? Use your own email.</p></div></section>
        <section class="seal-step"><span class="seal-n" aria-hidden="true">${SEAL.when === 'link' ? 'II' : 'III'}</span><div class="seal-body">
          <h2>Sign the envelope</h2>
          <label for="seal-from">Your name, as it appears on the envelope</label><input id="seal-from" value="${esc(d.from)}" placeholder="Your name" oninput="draft.from=this.value;save()">
          <p class="seal-art-label">Envelope artwork <span class="small">(painted at the top of the email)</span></p>
          <div class="seal-arts" role="radiogroup" aria-label="Envelope artwork">${Object.entries(EMAIL_SCENES).map(([k, n]) => `<button type="button" role="radio" data-k="${k}" aria-checked="${sealScene() === k}" class="seal-art ${sealScene() === k ? 'on' : ''}" onclick="sealArt('${k}')"><img src="/email-art/${k}.jpg" alt="" loading="lazy"><span>${n}${k === sealSuggested() ? ' <em>suggested</em>' : ''}</span></button>`).join('')}</div>
                    <details class="seal-more"><summary>More options</summary>
            <label for="seal-pin">Access code <span class="small">(they’ll need it to open the letter)</span></label><input id="seal-pin" value="${esc(d.pin)}" autocomplete="off" oninput="draft.pin=this.value;save()">
            <label for="seal-exp">Stop working after <span class="small">(optional)</span></label><input id="seal-exp" type="datetime-local" value="${esc(d.expires)}" onchange="draft.expires=this.value;save()">
          </details></div></section>
        ${session ? '' : `<section class="seal-signin"><h2>Sign in to send</h2><p class="small">Your letter is safe on this device. Sign in or create a free account so we can deliver it.</p>
          <div class="seal-signin-row"><input id="email" type="email" autocomplete="email" placeholder="Your email"><input id="pw" type="password" autocomplete="current-password" placeholder="Password (8+ characters)"></div>
          <div class="seal-signin-row"><button class="primary" onclick="sealLogin('login')">Sign in</button><button onclick="sealLogin('register')">Create account</button></div></section>`}
        <div class="seal-go-row"><button class="primary big seal-go" id="seal-go" onclick="sealGo()" ${session ? '' : 'disabled'}>${sealLabel()}</button><p id="notice" class="notice" role="status" aria-live="polite"></p></div>
        <div class="seal-back"><button class="desk-link" onclick="studio()">← Back to editing</button><button class="desk-link" onclick="jrPreviewFrom(draft,delivery)">Read it as they will</button></div>
      </div>
      <aside class="seal-mail" aria-label="Email preview"><p class="desk-label">What lands in their inbox</p>
        <div class="jr-inbox"><span class="jr-inbox-dot">✳</span><div><b id="mail-from">Dearloom</b><span id="mail-subject"></span><small id="mail-pre"></small></div></div>
        <iframe id="mail-frame" title="Email preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></aside>
    </div></div>`;
  app.querySelector('#seal-from').addEventListener('input', () => { clearTimeout(JR.mt); JR.mt = setTimeout(jrMailPreview, 350); });
  jrMailPreview(); scrollTo(0, 0);
};
function sealLabel() { return SEAL.when === 'now' ? 'Seal &amp; send now ✉' : SEAL.when === 'date' ? 'Seal &amp; schedule ◷' : 'Seal &amp; create my link'; }
function sealWhen(k) { SEAL.email = document.querySelector('#recipient')?.value.trim() ?? SEAL.email; SEAL.when = k; delivery(); }
async function sealLogin(mode) {
  try {
    session = await api(mode, {email: document.querySelector('#email').value, password: document.querySelector('#pw').value});
    localStorage.setItem('unfoldSession', JSON.stringify(session)); account(); delivery(); notice('Signed in. You’re ready to send.');
  } catch (e) { notice(e.message); }
}
async function sealGo() {
  if (!session) return notice('Sign in first so we can deliver it.');
  const email = (document.querySelector('#recipient')?.value || '').trim();
  if (SEAL.when !== 'link' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { document.querySelector('#recipient')?.focus(); return notice('Add their email address.'); }
  let due = Date.now() / 1000;
  if (SEAL.when === 'date') { const v = document.querySelector('#due').value; if (!v) { document.querySelector('#due').focus(); return notice('Pick a date and time.'); } due = new Date(v).getTime() / 1000; if (due < Date.now() / 1000 - 60) return notice('That time has already passed. Pick a future date.'); }
  const btn = document.querySelector('#seal-go'); btn.disabled = true; btn.textContent = 'Sealing…';
  const r = await persist(SEAL.when === 'link' ? 'published' : 'scheduled', {recipient: SEAL.when === 'link' ? '' : email, due, repeat: SEAL.when === 'date' ? Number(SEAL.repeat) || 0 : 0});
  if (!r) { btn.disabled = false; btn.innerHTML = sealLabel(); return; }
  sealDone(r, email, due);
}
function sealDone(r, email, due) {
  const url = sealUrl(r), d = draft;
  const what = SEAL.when === 'now' ? `It’s on its way to <b>${esc(email)}</b>. It should arrive in a minute or two.` : SEAL.when === 'date' ? `It will arrive in <b>${esc(email)}</b>’s inbox on <b>${esc(new Date(due * 1000).toLocaleString([], {dateStyle: 'full', timeStyle: 'short'}))}</b>${SEAL.repeat !== '0' ? ', and again every ' + ({365: 'year', 30: 'month', 7: 'week'}[SEAL.repeat]) : ''}.` : 'Here’s your private link. Anyone with it can open the letter' + (d.pin ? ' (with the access code).' : '.');
  app.innerHTML = `<div class="seal-done"><div class="seal-stamp" aria-hidden="true"><span>✳</span></div>
    <p class="lib-kicker">Sealed</p><h1 class="seal-done-title">${SEAL.when === 'link' ? 'Your letter is sealed.' : 'Your letter is on its way.'}</h1>
    <p class="desk-lead">${what}</p>
    <div class="seal-link"><input id="seal-url" value="${esc(url)}" readonly aria-label="Letter link" onclick="this.select()"><button class="primary" onclick="sealCopy()">Copy link</button></div>
    <div class="desk-done-cta"><button onclick="library()">See my letters</button><button onclick="AS.view='intro';AS.a={};askSave();askStart()">Write another letter</button><button onclick="home()">Back home</button></div></div>`;
  scrollTo(0, 0);
}
async function sealCopy() {
  const i = document.querySelector('#seal-url');
  try { await navigator.clipboard.writeText(i.value); } catch (e) { i.select(); document.execCommand?.('copy'); }
  const b = i.nextElementSibling; b.textContent = 'Copied ✓'; setTimeout(() => { b.textContent = 'Copy link'; }, 1800);
}
