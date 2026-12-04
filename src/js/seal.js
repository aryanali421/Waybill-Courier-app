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
