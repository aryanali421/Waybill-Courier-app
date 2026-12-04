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
