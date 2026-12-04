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
