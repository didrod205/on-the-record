import { clipWindow, stamp } from './clip.js';
import { differs, tokens } from './compare.js';
import * as R from './record.js';
import { makeZip, sha256 } from './zip.js';
import * as api from './api.js';
import { clip, recorder, duration } from './video.js';

api.takeCode();
const $ = (s, el = document) => el.querySelector(s);
const main = $('#main');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const say = (t) => { $('#live').textContent = t; };
const TICK = '<svg class="tick" viewBox="0 0 22 20" aria-hidden="true"><path d="M2 11l6 6L20 2"/></svg>';
const STEPS = ['Who gets it', 'Sign', 'Check each line', 'Your copy'];
const GUIDE = {
  home: 'Sign your comment in ASL. We turn it into English. You check every line.',
  where: 'Choose who will get your comment.',
  privacy: 'Your video goes to a company named Sign-Speak. Sign-Speak may keep it and use it to train AI. You can say no.',
  sign: 'Keep your head and both hands inside the frame. Press the button. Start signing after the countdown.',
  check: 'Watch both videos. Is the meaning the same? Look for missing names, numbers and days. If the English is wrong, sign the line again.',
  done: 'Download your comment. You send it yourself. We do not send it for you.',
};
const S = { live: false, room: false, rec: null, hint: '', cur: 0, backs: new Map(), sample: null, agreed: false, form: {}, script: false, busy: false };
let cleanup = () => {};

/* Each screen is one step in the browser history, so the Back button moves inside the app. */
let here = null; let skip = 0;
const VIEWS = { home, gate, where, agree, sign, check: checkLine, finish, intro: startSample };
const IN_COMMENT = ['check', 'finish'];
const unsaved = () => S.busy || (S.rec && !S.rec.saved);
const mayLeave = () => !unsaved() || confirm(S.busy ? 'Stop the translation?' : S.rec.sample ? 'Leave the sample? Your checks will be gone.' : 'Leave this comment? Your video and lines will be gone.');
function at(name) {
  if (here === name) return;
  if (here === 'finish' && name === 'check') { here = name; skip += 1; history.back(); return; } // check, copy, check is one step back, not a new page
  history[here === null ? 'replaceState' : 'pushState']({ name }, ''); here = name;
}
addEventListener('popstate', (e) => {
  if (skip) { skip -= 1; return; }
  const name = e.state?.name || 'home';
  if (IN_COMMENT.includes(name) && S.rec) { here = name; VIEWS[name](); return; }
  if (!mayLeave()) { history.pushState({ name: here }, ''); return; }
  S.rec = null; S.busy = false; here = IN_COMMENT.includes(name) ? 'home' : name; VIEWS[here]();
});

function show(name, step, guide, html) {
  at(name); cleanup(); cleanup = () => {};
  main.innerHTML = `<div class="sheet">${html}</div>`;
  const ol = $('#steps'); ol.hidden = step < 0;
  ol.innerHTML = STEPS.map((s, i) => `<li${i === step ? ' aria-current="step"' : i < step ? ' class="done"' : ''}>${i + 1}. ${s}<span class="of"> (step ${i + 1} of ${STEPS.length})</span></li>`).join('');
  aslClose(); $('#aslBtn').dataset.g = guide;
  const h = $('h1', main); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  scrollTo(0, 0);
  return main.firstElementChild;
}
const aslClose = () => { $('#aslBox').hidden = true; $('#aslBtn').setAttribute('aria-expanded', 'false'); $('#aslVid').pause(); };
$('#aslBtn').onclick = () => {
  if (!$('#aslBox').hidden) { aslClose(); return; }
  const g = $('#aslBtn').dataset.g; const v = $('#aslVid'); v.src = `assets/guide/${g}.mp4`; $('#aslCap').textContent = GUIDE[g];
  $('#aslBox').hidden = false; $('#aslBtn').setAttribute('aria-expanded', 'true'); v.play().catch(() => {});
};
$('#aslClose').onclick = () => { aslClose(); $('#aslBtn').focus(); };
$('#homeLink').onclick = (e) => { e.preventDefault(); if (mayLeave()) { S.rec = null; S.busy = false; home(); } };
addEventListener('beforeunload', (e) => { if (unsaved()) e.preventDefault(); });

const sample = async () => (S.sample ||= await (await fetch('assets/sample/sample.json')).json());

function home() {
  const el = show('home', -1, 'home', `
  <section class="home"><div><h1>Sign your public comment. Keep your ASL on the record.</h1>
  <p class="lead">A public comment is open to everyone who can write English. Sign yours instead. Every English sentence stays tied to the moment you signed it, and nothing is final until you say so.</p>
  <div class="row"><button class="main" id="go">Sign my comment</button><button id="try">Try the sample</button></div>
  <div id="door">${door()}</div></div>
  <figure><video src="assets/guide/home.mp4" playsinline muted loop ${matchMedia('(prefers-reduced-motion: reduce)').matches ? 'controls' : 'autoplay'} aria-label="Avatar signing: ${esc(GUIDE.home)}"></video><figcaption class="fine">In ASL: ${GUIDE.home} Signed by an avatar.</figcaption></figure></section>
  <section class="below">
  <div><h2>Why every line gets checked</h2><p>This is the sample on this site. An avatar signed a script. The AI read it back and got two lines wrong. We did not plan these mistakes.</p>
  <dl class="slip"><dt>Script</dt><dd>I take my two children there every Sunday.</dd><dt>What the AI wrote</dt><dd>I took my two children there <mark>last month</mark>.</dd></dl>
  <p>You cannot see that mistake in good English. You can see it when the English is signed back to you, next to your own signing.</p></div>
  <div id="facts"></div>
  <div><h2>What this is based on</h2><p>The Federal Communications Commission takes comments as sign language video, and says "Providing a print copy will expedite processing." <a href="https://www.fcc.gov/general/formal-comments-proceedings">FCC, Formal Comments on Proceedings</a></p>
  <p>Deaf Equality and other groups told the Census Bureau in March 2026: "for many Deaf individuals, written English is a second language." <a href="https://www.acb.org/sites/default/files/FINAL_Deaf%20Equality%20et%20al_Census%20Bureau%20Comments_March%202026.docx.pdf">Comments, docket USBC-2026-0034</a></p></div>
  <div><h2>What it does not do</h2><p>It does not file your comment. You do. It does not replace an interpreter, and it can be wrong. No Deaf signer has tested it yet. Do not use it for police or other law enforcement, emergencies, health diagnosis, or loans.</p></div>
  </section>`);
  $('#go', el).onclick = () => (S.live ? where() : gate());
  $('#try', el).onclick = (e) => opening(e, S.live ? savedSample : startSample); wireDoor(el);
  fetch('assets/measured.json').then((r) => r.json()).then((m) => { $('#facts', el).innerHTML = m.html; }).catch(() => {});
}

const door = () => (S.live && S.room
  ? '<div class="note"><strong>Live signing is open for you.</strong> No camera? Send our sample video to IRIS 5 and get a new reading.<br><button type="button" id="lvh" style="margin-top:10px">Send the sample video to IRIS 5</button></div>'
  : S.live ? '<div class="note bad"><strong>Your judge link works, but today\'s live limit is used up.</strong> It opens again at 00:00 UTC. The sample works now.</div>'
    : '<p class="fine" style="margin-top:14px">The sample needs no camera and no ASL.</p>');
function wireDoor(el) { const b = $('#lvh', el); if (b) b.onclick = (e) => opening(e, liveSample); }
/** Says at once that something is loading. */
async function opening(e, fn) {
  const b = e.currentTarget; const was = b.textContent; b.disabled = true; b.textContent = 'Opening the sample video'; say('Opening the sample video.');
  try { await fn(); } catch { if (b.isConnected) { b.disabled = false; b.textContent = was; b.insertAdjacentHTML('afterend', '<p class="note bad" role="alert"><strong>The sample did not load.</strong> Check your internet, then try again.</p>'); } }
}

function gate() {
  const el = show('gate', -1, 'home', `<h1>Live signing is open to contest judges only</h1>
  <p class="lead">Sign-Speak's API terms ask for its approval before the public can send video. Until then, live signing needs a judge link.</p>
  <form class="f" id="f"><div><label class="l" for="c">Judge code</label><input id="c" type="text" autocomplete="off" required></div><p class="note bad" id="m" role="alert" hidden></p><div class="row"><button class="main">Use this code</button><button type="button" id="try">Try the sample</button></div></form>`);
  $('#f', el).onsubmit = async (e) => { e.preventDefault(); api.setCode($('#c', el).value); await check(); if (S.live) where(); else { $('#m', el).hidden = false; $('#m', el).textContent = S.down ? 'The live service did not answer. Try again, or use the sample.' : 'That code does not work. Check it, or use the sample.'; } };
  $('#try', el).onclick = (e) => opening(e, startSample);
}

const BODIES = ['City or county council', 'School board', 'Parks, library or transit board', 'State agency', 'Federal agency', 'Another public body'];
function where() {
  const f = S.form;
  const el = show('where', 0, 'where', `<h1>Who will get your comment?</h1>
  <form class="f" id="f"><div><label class="l" for="b">Kind of public body</label><select id="b">${BODIES.map((b) => `<option${b === f.kind ? ' selected' : ''}>${b}</option>`).join('')}</select></div>
  <div><label class="l" for="n">Its name</label><input id="n" type="text" maxlength="120" required value="${esc(f.name)}"></div>
  <div><label class="l" for="t">What is it about?</label><p class="fine" id="th">A few words, or the docket number.</p><input id="t" type="text" maxlength="160" required aria-describedby="th" value="${esc(f.topic)}"></div>
  <div><label class="l" for="h">Names you will fingerspell (you can skip this)</label><p class="fine" id="hh">People, streets, places. This gives the AI a hint.</p><input id="h" type="text" maxlength="200" aria-describedby="hh" value="${esc(f.hint)}"></div>
  <p class="fine">Not for police or other law enforcement, emergencies, health diagnosis, or loans.</p>
  <div class="row"><button class="main">Next</button></div></form>`);
  $('#f', el).onsubmit = (e) => {
    e.preventDefault(); S.form = { kind: $('#b', el).value, name: $('#n', el).value.trim(), topic: $('#t', el).value.trim(), hint: $('#h', el).value.trim() };
    if (!S.form.name || !S.form.topic) return;
    S.hint = [S.form.name, S.form.topic, S.form.hint].filter(Boolean).join(', ');
    S.agreed ? sign() : agree();
  };
}

function agree() {
  const el = show('agree', 1, 'privacy', `<h1>Before you sign: where your video goes</h1>
  <ul class="terms"><li>Your video goes to Sign-Speak, a company in Rochester, New York. Its AI reads your signing.</li>
  <li>Your face is in the video. Sign-Speak's terms let it keep and share your video and use it to train its AI.</li>
  <li>We ask Sign-Speak to delete the uploaded file when the English is ready. It says it can hold deleted files for up to 14 days, and results for 30 days.</li>
  <li>We do not keep your video. It stays in this tab until you download it.</li>
  <li>Your finished comment may be made public by the agency that gets it.</li></ul>
  <form id="f" class="f"><div class="agree"><input type="checkbox" id="a" required><label for="a">I am 18 or older. Only I am in the video. I agree to the <a href="https://sign-speak.com/legal/customer" target="_blank" rel="noopener">Sign-Speak user agreement</a> and <a href="https://sign-speak.com/legal/privacy" target="_blank" rel="noopener">privacy policy</a>, and to this use of my video.</label></div>
  <div class="row"><button class="main">I agree. Next</button><button type="button" id="no">No, use the sample</button></div></form>`);
  $('#f', el).onsubmit = (e) => { e.preventDefault(); S.agreed = true; sign(); };
  $('#no', el).onclick = (e) => opening(e, startSample);
}

function sign(err) {
  if (!S.agreed) return agree();
  const el = show('sign', 1, 'sign', `<h1>Sign your comment</h1><div id="err"></div><p class="lead">Head and both hands inside the frame. Pause a little between sentences.</p>
  <div id="cam"><div class="row acts"><button class="main" id="open">Open my camera</button><label class="btn" for="file">Use a video file</label><input class="sr" type="file" id="file" accept="video/mp4,video/webm,video/quicktime"></div><p class="fine" style="margin-top:12px">Up to 90 seconds. MP4, MOV or WebM, up to 60 MB. Only you in the video.</p></div>`);
  if (err) problem($('#err', el), err);
  const cam = $('#cam', el);
  $('#open', el).onclick = async () => { cleanup = await recorder(cam, { onDone: (b) => review(b), onFail: () => sign({ title: 'The camera did not open', what: 'Allow the camera in your browser, close other apps that use it, then try again. You can also use a video file.' }) }); $('[data-go]', cam)?.focus(); };
  $('#file', el).onchange = async (e) => { const b = e.target.files[0]; if (b) await take(b); };
}
async function unfit(b, max) {
  if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(b.type)) return 'wrong_type';
  if (b.size > 60 * 1048576) return 'too_big';
  const d = await duration(b); return !(d > 0) ? 'bad_video' : d > max ? 'too_long' : null;
}
async function take(b) { const bad = await unfit(b, 92); if (bad) sign(api.explain({ code: bad })); else review(b); }
function review(blob) {
  const url = URL.createObjectURL(blob);
  const el = show('sign', 1, 'sign', `<h1>Is this the one?</h1><div class="stage"><video src="${url}" controls playsinline muted loop autoplay aria-label="Your video"></video></div><div class="row acts"><button class="main" id="y">Use this video</button><button id="n">Sign it again</button></div>`);
  $('#y', el).onclick = () => read(blob, url); $('#n', el).onclick = () => { URL.revokeObjectURL(url); sign(); };
}
function problem(host, e, again) {
  const [title, what] = Array.isArray(e) ? e : e.title ? [e.title, e.what] : api.explain(e);
  host.innerHTML = `<div class="note bad" role="alert"><strong>${esc(title)}.</strong> ${esc(what)}</div>`;
  if (again) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Try again'; b.onclick = again; host.append(b); }
}
const ext = (b) => (/webm/.test(b.type) ? 'webm' : /quicktime/.test(b.type) ? 'mov' : 'mp4');
async function addVideo(id, base, blob, url) {
  const buf = await blob.arrayBuffer();
  const v = { id, fileName: `${base}.${ext(blob)}`, blob, url, sha256: await sha256(buf), seconds: await duration(blob) };
  S.rec.videos.push(v); return v;
}

async function read(blob, url, asSample = false) {
  const el = show('sign', 1, 'sign', '<h1>Turning your signing into English</h1><p class="lead" id="st">Sending your video.</p><div class="spin"><i></i></div><p class="fine">This often takes about a minute. Keep this tab open.</p><div id="err" style="margin-top:20px"></div>');
  S.busy = true; const t0 = Date.now(); const clock = setInterval(() => { const f = $('.spin + .fine', el); if (f) f.textContent = `${Math.round((Date.now() - t0) / 1000)} seconds. This often takes about a minute. Keep this tab open.`; }, 1000);
  cleanup = () => clearInterval(clock);
  try {
    const r = await api.translate(blob, asSample ? 'Oak Street, city library' : S.hint, (s) => { $('#st', el).textContent = s; say(s); });
    if (!el.isConnected) return;
    S.busy = false; S.rec = R.makeRecord(asSample ? { body: 'Example City Council (invented)', topic: 'Library hours on Sundays', sample: true } : { body: `${S.form.name} (${S.form.kind.toLowerCase()})`, topic: S.form.topic });
    S.rec.liveSample = asSample; S.backs = new Map();
    await addVideo('v1', asSample ? 'sample-original' : 'asl-original', blob, url);
    R.setLines(S.rec, 'v1', r.segments); S.rec.lines.forEach((l) => back(l)); S.cur = 0; checkLine();
  } catch (e) {
    if (!el.isConnected) return;
    S.busy = false; clearInterval(clock); $('.spin', el).hidden = true; $('#st', el).textContent = 'It stopped.';
    problem($('#err', el), e, () => read(blob, url, asSample));
    const b = document.createElement('button'); b.className = 'link'; b.style.marginLeft = '16px'; b.textContent = 'Use the saved sample'; b.onclick = (ev) => opening(ev, savedSample); $('#err', el).append(b);
  }
}

/* the avatar signs the English back; one request per distinct English line */
function back(l) {
  const key = l.text;
  if (!S.backs.has(key)) {
    const job = { url: null, error: null };
    job.promise = api.signBack(key).then((u) => { job.url = u; }, (e) => { job.error = e; });
    S.backs.set(key, job);
  }
  return S.backs.get(key);
}

async function startSample() {
  const s = await sample();
  if (S.live && S.room) {
    const el = show('intro', -1, 'home', `<h1>The sample comment</h1><p class="lead">An invented person asks an invented city to keep a library open. An avatar signs it. No real person is in the video.</p><div class="stage" style="aspect-ratio:720/512;max-width:560px"><video src="assets/sample/sample.mp4" controls playsinline muted autoplay loop aria-label="Avatar signing the sample comment"></video></div><div class="row acts"><button class="main" id="sv">Use the saved result</button><button id="lv">Send it to IRIS 5 now</button></div><p class="fine" style="margin-top:12px">Both are real API output. The saved one was made on ${s.made}. A live one takes about a minute and may differ.</p>`);
    $('#sv', el).onclick = (e) => opening(e, savedSample);
    $('#lv', el).onclick = (e) => opening(e, liveSample);
  } else savedSample();
}
async function liveSample() { await sample(); const b = await (await fetch('assets/sample/sample.mp4')).blob(); read(new Blob([b], { type: 'video/mp4' }), URL.createObjectURL(b), true); }
async function savedSample() {
  const s = await sample();
  S.rec = R.makeRecord({ body: 'Example City Council (invented)', topic: 'Library hours on Sundays', sample: true });
  S.rec.savedResult = true; S.backs = new Map();
  const b = await (await fetch('assets/sample/sample.mp4')).blob(); const blob = new Blob([b], { type: 'video/mp4' });
  await addVideo('v1', 'sample-original', blob, URL.createObjectURL(blob));
  R.setLines(S.rec, 'v1', api.withMarks(R.toLines(s.segments), s.other)); s.segments.forEach((x) => { S.backs.set(x.text, { url: x.back }); if (x.scriptBack) S.backs.set(x.script, { url: x.scriptBack }); });
  S.rec.lines.forEach((l, i) => { l.script = s.segments[i].script; l.retake = s.segments[i].retake; });
  S.rec.wrong = new Set(s.wrong);
  S.cur = 0; checkLine();
}

function marked(l) {
  let out = ''; let at = 0;
  for (const s of l.diff ? l.diff.spans : []) { out += esc(l.text.slice(at, s.start)) + `<mark>${esc(l.text.slice(s.start, s.end))}</mark>`; at = s.end; }
  return out + esc(l.text.slice(at));
}
function readings(l) {
  if (l.how === 'edited') return '<p class="warn">You typed this English. Check that it means what was signed.</p>';
  if (!l.diff) return '<p class="fine">The second AI reading did not arrive. Check every word.</p>';
  if (!differs(l.diff)) return '<p class="fine">No mark, because two AI readings agree. Both can be wrong: in our test, 8 of 21 wrong sentences had no mark. Look for missing names, numbers and days.</p>';
  const miss = l.diff.missing.map((w) => `"${esc(w)}"`).join(', ');
  return `<p class="warn">Two readings differ here.${miss ? ` The second AI has ${miss}.` : ' The second AI does not have the marked words.'}</p><p class="fine">Other words can be wrong too. Look for missing names, numbers and days.</p>`;
}
const same = (a, b) => tokens(a).map((x) => x.w).join(' ') === tokens(b).map((x) => x.w).join(' ');
function sampleNote(rec) {
  if (rec.savedResult) return `<div class="note"><strong>The AI got two of these nine lines wrong. Can you find them?</strong> The avatar already signed, so the sample starts here.</div>`;
  return '<div class="note"><strong>IRIS 5 read this just now, so nobody has checked it.</strong> Look for lines that differ from the script.</div>';
}
function scriptBox(l) {
  const all = !l.script && S.rec.sample; if (!l.script && !all) return '';
  const body = l.script ? `"${esc(l.script)}"` : S.sample.segments.map((x) => esc(x.script)).join(' ');
  return `<details class="note" id="script"${S.script ? ' open' : ''}><summary>You do not know ASL? Show the script the avatar was given</summary><p style="margin-top:6px">${body}</p></details>`;
}

function checkLine() {
  const rec = S.rec; if (!rec) return home();
  const l = rec.lines[S.cur]; const vid = rec.videos.find((v) => v.id === l.videoId);
  const left = R.openLines(rec).length; const ready = R.isComplete(rec);
  const stateWord = { open: 'Not confirmed yet.', confirmed: 'Confirmed.', struck: 'Taken out of the English. Your copy will say so.' }[l.state];
  const el = show('check', 2, 'check', `${rec.sample ? sampleNote(rec) : ''}<div class="check"><section>
  <h1 class="ask">Line ${S.cur + 1} of ${rec.lines.length}. Does the English mean what ${rec.sample ? 'the signer' : 'you'} signed?</h1>
  <p class="say" lang="en">${marked(l)}</p><div class="read">${readings(l)}</div><div id="edit"></div>
  <div class="pair" id="pair"><figure><figcaption><span>${rec.sample ? 'What was signed' : 'What you signed'}</span><time>${stamp(l.start)}</time></figcaption><div id="mine"></div></figure>
  <figure><figcaption><span id="rcap">The English, signed back</span></figcaption><div id="theirs"></div></figure></div>
  ${l.shared > 1 ? `<p class="fine" style="margin-bottom:12px">The AI gave one time for ${l.shared} sentences, so this video moment holds all of them.</p>` : ''}
  <div class="row acts" id="acts">${l.state === 'open' ? `<button class="main" id="yes">${rec.sample ? 'Yes, same meaning' : 'That is what I said'}</button><button id="re">Sign this line again</button><button class="link" id="ed">Change the English</button><button class="link" id="out">Take this line out</button>` : `<span class="note" style="margin:0">${stateWord}</span><button id="reopen">Check it again</button>${left ? '<button class="main" id="next">Next open line</button>' : ready ? '<button class="main" id="fin2">Make my copy</button>' : ''}`}</div>
  ${scriptBox(l)}<p class="fine">The avatar is made by AI. It can sign a line in a wrong or odd way.</p></section>
  <aside class="side"><p style="font-weight:600;margin-bottom:8px">${left ? `${left} ${left === 1 ? 'line' : 'lines'} to check` : 'Every line is checked'}</p>
  <ol class="lines">${rec.lines.map((x, i) => `<li><button type="button" data-i="${i}"${i === S.cur ? ' aria-current="true"' : ''}><span class="num">${i + 1}</span><span class="${x.state === 'struck' ? 'struck' : ''}">${esc(x.text)}</span><span>${x.state === 'confirmed' ? TICK + '<span class="sr">confirmed</span>' : ''}</span></button></li>`).join('')}</ol>
  <button class="main" id="fin" style="width:100%;margin-top:18px"${ready ? '' : ' disabled'}>Make my copy</button>
  <p class="fine" style="margin-top:10px">${ready ? 'You can still open any line again.' : 'This opens when every line is checked.'}</p>
  ${rec.sample ? `<p class="fine" style="margin-top:14px">Sample, signed by an avatar. ${rec.savedResult ? 'Saved result from the real API.' : 'Read live by IRIS 5.'}</p>` : ''}</aside></div>`);
  $('#mine', el).append(clip(vid.url, clipWindow(l, vid.seconds), `Signing for line ${S.cur + 1}`));
  theirs($('#theirs', el), l);
  el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { S.cur = +b.dataset.i; checkLine(); }; });
  $('#fin', el).onclick = finish;
  const on = (id, fn) => { const b = $(id, el); if (b) b.onclick = fn; };
  const sc = $('#script', el); if (sc) sc.ontoggle = () => { S.script = sc.open; };
  on('#yes', () => { R.confirm(rec, l.id); say(`Line ${S.cur + 1} confirmed.`); next(); });
  on('#re', () => redo(el, l)); on('#ed', () => editLine(el, l));
  on('#out', () => { R.strike(rec, l.id); say('Line taken out. Your copy will say so.'); next(); });
  on('#reopen', () => { R.reopen(rec, l.id); checkLine(); }); on('#next', next); on('#fin2', finish);
}
function next() { const L = S.rec.lines; for (let k = 1; k <= L.length; k++) { const i = (S.cur + k) % L.length; if (L[i].state === 'open') { S.cur = i; checkLine(); return; } } if (R.isComplete(S.rec)) finish(); else checkLine(); }

async function theirs(host, l) {
  let job = S.backs.get(l.text);
  if (!job && S.rec.savedResult) { host.innerHTML = '<div class="vid"><p class="wait">The saved sample has no avatar video for English you typed. Live signing makes one.</p></div>'; return; }
  if (!job) job = back(l);
  if (!job.url && !job.error) { host.innerHTML = '<div class="vid"><div class="wait"><span>The avatar is signing this line.</span><span class="fine">Often 10 to 40 seconds.</span></div></div>'; await job.promise; if (!host.isConnected || host.dataset.redo) return; } // the camera may be open here now
  if (job.error) {
    host.innerHTML = '<div class="vid"><div class="wait"><span>The avatar video did not arrive.</span><span class="fine">Read the English, or ask for it again.</span><button type="button">Try again</button></div></div>';
    $('button', host).onclick = () => { S.backs.delete(l.text); back(l); theirs(host, l); }; return;
  }
  host.replaceChildren(clip(job.url, null, `Avatar signing the English: ${l.text}`));
}

/* The new take replaces the avatar video, so the first signing stays in view beside it. */
function redo(el, l) {
  const rec = S.rec; const n = S.cur + 1; const box = $('#theirs', el); const acts = $('#acts', el);
  $('#edit', el).innerHTML = '';
  if (rec.savedResult && !l.retake) {
    $('#edit', el).innerHTML = `<p class="note">${l.redone ? 'The saved sample has no third take. You can change the English instead.' : 'The saved sample has a second take only for the two lines the AI got wrong. With live signing you can redo any line.'}</p>`;
    return;
  }
  box.dataset.redo = '1'; $('#pair', el).classList.add('redoing'); $('#rcap', el).textContent = 'Sign only this line again';
  const back2 = '<button type="button" class="link" id="stop">Keep the first signing</button>';
  const wireStop = () => { const b = $('#stop', el); if (b) b.onclick = checkLine; };
  if (rec.savedResult) {
    box.replaceChildren(clip(l.retake.video, null, 'Second take'));
    acts.innerHTML = `<button class="main" id="use">Use this second take</button>${back2}<span class="fine">The avatar signed this line a second time.</span>`; wireStop(); $('#use', acts).focus({ preventScroll: true });
    $('#pair', el).scrollIntoView({ block: 'nearest' });
    $('#use', acts).onclick = async (ev) => {
      ev.currentTarget.disabled = true;
      const b = await (await fetch(l.retake.video)).blob(); const blob = new Blob([b], { type: 'video/mp4' }); const id = `v${rec.videos.length + 1}`;
      await addVideo(id, `sample-line-${n}-again`, blob, URL.createObjectURL(blob));
      const g = l.retake.segments; const text = g.map((x) => x.text).join(' '); S.backs.set(text, { url: l.retake.back });
      const diff = l.retake.other ? api.withMarks([{ text }], l.retake.other)[0].diff : null;
      R.resign(rec, l.id, { videoId: id, start: g[0].start, end: g[g.length - 1].end, text, diff }); l.retake = null; l.redone = true; say('New English for this line. Check it.'); checkLine();
    }; return;
  }
  const start = (err) => {
    box.innerHTML = '<div class="row"><button class="main" id="o2">Open my camera</button><label class="btn" for="f2">Use a video file</label><input class="sr" type="file" id="f2" accept="video/mp4,video/webm,video/quicktime"></div><div id="e2"></div>';
    acts.innerHTML = back2; wireStop(); if (err) problem($('#e2', box), err);
    $('#o2', box).onclick = async () => { cleanup = await recorder(box, { max: 30, onDone: go, onFail: () => start({ title: 'The camera did not open', what: 'Allow the camera in your browser, or use a video file.' }) }); $('[data-go]', box)?.focus({ preventScroll: true }); $('#pair', el).scrollIntoView({ block: 'nearest' }); };
    $('#f2', box).onchange = async (e) => { const b = e.target.files[0]; if (!b) return; const bad = await unfit(b, 32); if (bad) start(api.explain({ code: bad })); else go(b); };
    $('#o2', box).focus({ preventScroll: true });
  };
  const go = async (blob) => {
    const url = URL.createObjectURL(blob);
    box.replaceChildren(clip(url, null, 'Your new take')); acts.innerHTML = '<div style="width:100%"><p id="s2">Sending your video.</p><div class="spin" style="margin:12px 0"><i></i></div><div id="e3"></div></div>'; S.busy = true;
    try {
      const r = await api.translate(blob, S.hint, (s) => { const p = $('#s2', acts); if (p) p.textContent = s; });
      S.busy = false; if (!box.isConnected || S.rec !== rec) return;
      const id = `v${rec.videos.length + 1}`; await addVideo(id, `${rec.sample ? 'sample' : 'asl'}-line-${n}-again-${id}`, blob, url);
      const g = r.segments; const text = g.map((x) => x.text).join(' ');
      R.resign(rec, l.id, { videoId: id, start: g[0].start, end: g[g.length - 1].end, text, diff: joinMarks(g) }); back(l); say('New English for this line. Check it.'); checkLine();
    } catch (e) { S.busy = false; if (!box.isConnected) return; acts.innerHTML = `<div id="e3"></div>${back2}`; wireStop(); problem($('#e3', acts), e, () => go(blob)); }
  };
  start();
}
/** A new take may come back as several sentences. They become one line, so their marks move along. */
function joinMarks(g) {
  if (!g[0].diff) return null;
  const spans = []; const missing = []; let at = 0;
  for (const x of g) { x.diff.spans.forEach((s) => spans.push({ start: s.start + at, end: s.end + at })); missing.push(...x.diff.missing); at += x.text.length + 1; }
  return { spans, missing };
}

function editLine(el, l) {
  const box = $('#edit', el);
  box.innerHTML = `<form class="redo"><label class="l" for="tx">English for this line</label><textarea id="tx" rows="2" maxlength="400">${esc(l.text)}</textarea><p class="fine" style="margin:8px 0 14px">Your copy will say that you changed the English.</p><div class="row"><button class="main">Save and see it signed</button>${l.script && S.backs.has(l.script) ? '<button type="button" id="fill">Use the English from the script</button>' : ''}</div></form>`;
  $('#tx', box).focus(); if ($('#fill', box)) $('#fill', box).onclick = () => { $('#tx', box).value = l.script; $('#tx', box).focus(); };
  box.scrollIntoView({ block: 'nearest' });
  $('form', box).onsubmit = (e) => { e.preventDefault(); const t = $('#tx', box).value.trim(); if (!t) return; R.edit(S.rec, l.id, t); checkLine(); };
}

function paper(rec) {
  const c = rec.contact; const row = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
  const tag = { resigned: 'signed again', edited: 'English changed by the signer' };
  return `${rec.sample ? `<p class="stampline">${R.SAMPLE_NOTE}</p>` : ''}<h2>Public Comment</h2><dl>${row('To', rec.body)}${row('About', rec.topic)}${row('From', c.name)}${row('Address', c.address)}${row('Phone', c.phone)}${row('Email', c.email)}</dl><p class="orig">${R.statement(rec)}</p>
  <ol>${rec.lines.map((l) => l.state === 'struck' ? `<li class="gone">[This line is ${R.TAKEN_OUT}.]<small>${esc(R.fileFor(rec, l.videoId))} at ${stamp(l.start)}</small></li>` : `<li>${esc(l.text)}<small>${esc(R.fileFor(rec, l.videoId))} at ${stamp(l.start)}${tag[l.how] ? `, ${tag[l.how]}` : ''}</small></li>`).join('')}</ol>
  <p class="fp">ASL video files, SHA-256:<br>${rec.videos.filter(used(rec)).map((v) => `${esc(v.fileName)} ${v.sha256}`).join('<br>')}</p>`;
}
const used = (rec) => (v) => v.id === 'v1' || rec.lines.some((l) => l.videoId === v.id);

/** Sample only: tells the visitor which confirmed lines still differ from the script. */
function missed(rec) {
  if (!rec.savedResult) return `<details class="note noprint" open><summary>Compare your copy with the script the avatar was given</summary><p style="margin-top:6px">${S.sample.segments.map((x) => esc(x.script)).join(' ')}</p></details>`;
  const bad = rec.lines.map((l, i) => ({ l, i })).filter(({ l }) => l.state === 'confirmed' && rec.wrong.has(l.text));
  const typed = rec.lines.filter((l) => l.state === 'confirmed' && l.how === 'edited' && !same(l.text, l.script) && !rec.wrong.has(l.text)).length;
  if (!bad.length) return `<div class="note noprint"><strong>You did not confirm any of the AI's wrong lines.</strong>${typed ? ' We cannot check English that you typed.' : ''}</div>`;
  return `<div class="note bad noprint"><strong>${bad.length === 1 ? 'One confirmed line does' : `${bad.length} confirmed lines do`} not match the script.</strong>${bad.map(({ l, i }) => `<p style="margin-top:8px">Line ${i + 1}. The copy says "${esc(l.text)}" The script was "${esc(l.script)}" <button type="button" class="link" data-go-line="${i}">Fix line ${i + 1}</button></p>`).join('')}</div>`;
}

function finish() {
  const rec = S.rec; if (!rec) return home(); if (!R.isComplete(rec)) return checkLine();
  const el = show('finish', 3, 'done', `<div class="noprint"><h1>${rec.sample ? 'The sample copy is ready' : 'Your copy is ready to file'}</h1><p class="lead" style="margin-bottom:0">${rec.sample ? 'This is what a signer would take away. The sample is invented, so do not file it.' : 'You send it yourself. Attach the ASL video with the English copy.'}</p></div>
  ${rec.sample ? missed(rec) : ''}<div class="finish"><section class="noprint get"><div style="display:grid;gap:10px"><button class="main" id="zip">Download everything (ZIP)</button><button id="pr">Print or save as PDF</button><button class="link" id="bk" style="text-align:left">Go back to the lines</button></div>
  <p class="fine" style="margin-top:12px">The ZIP has the English copy, the ASL video, and a table that ties each line to its time in the video.</p><p class="note" id="ok" hidden></p></section>
  <form class="f noprint" id="who"><p class="fine" style="margin:0">Agencies often need your contact details. These stay on this device.</p>
  ${[['name', 'Name', 'text', 'name'], ['address', 'Address', 'text', 'street-address'], ['phone', 'Phone or videophone', 'tel', 'tel'], ['email', 'Email', 'email', 'email']].map(([k, t, ty, ac]) => `<div><label class="l" for="c-${k}">${t}</label><input id="c-${k}" data-k="${k}" type="${ty}" autocomplete="${ac}" value="${esc(rec.contact[k])}"></div>`).join('')}</form>
  <article class="paper" id="paper" aria-label="Your comment">${paper(rec)}</article></div>`);
  el.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { rec.contact[i.dataset.k] = i.value.trim(); $('#paper', el).innerHTML = paper(rec); }; });
  $('#who', el).onsubmit = (e) => e.preventDefault();
  $('#pr', el).onclick = () => { rec.saved = true; const t = document.title; document.title = rec.sample ? 'sample-public-comment' : 'public-comment'; print(); document.title = t; };
  $('#bk', el).onclick = () => { S.cur = 0; checkLine(); };
  el.querySelectorAll('[data-go-line]').forEach((b) => { b.onclick = () => { S.cur = +b.dataset.goLine; R.reopen(rec, rec.lines[S.cur].id); checkLine(); }; });
  $('#zip', el).onclick = async () => {
    const css = '@page{margin:18mm}body{font:12pt/1.55 Georgia,serif;max-width:44em;margin:2em auto;padding:0 1em 0 3em}h2{text-align:center}dl{display:grid;grid-template-columns:5em 1fr}dd{margin:0}.orig{font-weight:bold}li{margin-bottom:.5em}small{display:block;color:#555}.fp{font:9pt monospace;overflow-wrap:anywhere}.stampline{border:2px solid;padding:.5em;text-align:center;font-weight:bold}';
    const files = [{ name: 'comment.html', data: `<!doctype html><html lang="en"><meta charset="utf-8"><title>Public comment</title><style>${css}</style>${paper(rec)}</html>` }, { name: 'comment.txt', data: R.commentText({ ...rec, videos: rec.videos.filter(used(rec)) }) }, { name: 'timestamps.csv', data: '\ufeff' + R.timestampsCsv(rec) }];
    for (const v of rec.videos.filter(used(rec))) files.push({ name: v.fileName, data: new Uint8Array(await v.blob.arrayBuffer()) });
    const a = document.createElement('a'); a.href = URL.createObjectURL(makeZip(files)); a.download = rec.sample ? 'sample-comment.zip' : 'my-comment.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    rec.saved = true; const ok = $('#ok', el); ok.hidden = false; ok.textContent = `Saved ${files.length} files in ${a.download}.`; say(ok.textContent);
  };
}

async function check() { try { const s = await api.status(); S.live = s.live; S.room = s.room; S.down = false; } catch { S.live = false; S.down = true; } }
home(); await check();
if (here === 'home') { const d = $('#door'); if (d) { d.innerHTML = door(); wireDoor(main); } }
