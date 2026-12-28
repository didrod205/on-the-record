import { closeLook, closeLookMessage, clipWindow, stamp } from './rules.js';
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
  check: 'Watch your signing. Then watch the avatar sign the English. If the meaning is the same, confirm it. If it is wrong, sign it again.',
  done: 'Download your comment. You send it yourself. We do not send it for you.',
};
const S = { live: false, room: false, rec: null, hint: '', cur: 0, backs: new Map(), sample: null, agreed: false, form: {} };
let cleanup = () => {};

function show(step, guide, html) {
  cleanup(); cleanup = () => {};
  main.innerHTML = `<div class="sheet">${html}</div>`;
  const ol = $('#steps'); ol.hidden = step < 0;
  ol.innerHTML = STEPS.map((s, i) => `<li${i === step ? ' aria-current="step"' : i < step ? ' class="done"' : ''}>${i + 1}. ${s}</li>`).join('');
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
$('#homeLink').onclick = (e) => { e.preventDefault(); if (!S.rec || S.rec.saved || confirm('Leave this comment? Your video and lines will be gone.')) { S.rec = null; home(); } };
addEventListener('beforeunload', (e) => { if (S.rec && !S.rec.sample && !S.rec.saved) e.preventDefault(); });

const sample = async () => (S.sample ||= await (await fetch('assets/sample/sample.json')).json());

function home() {
  const el = show(-1, 'home', `
  <section class="home"><div><h1>Sign your public comment. Keep your ASL on the record.</h1>
  <p class="lead">A public comment is open to everyone who can write English. Sign yours instead. Every English sentence stays tied to the moment you signed it, and nothing is final until you say so.</p>
  <div class="row"><button class="main" id="go">Sign my comment</button><button id="try">Try the sample</button></div>
  <p class="fine" style="margin-top:14px">The sample needs no camera and no ASL.</p></div>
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
  $('#try', el).onclick = startSample;
  fetch('assets/measured.json').then((r) => r.json()).then((m) => { $('#facts', el).innerHTML = m.html; }).catch(() => {});
}

function gate() {
  const el = show(-1, 'home', `<h1>Live signing is open to contest judges only</h1>
  <p class="lead">Sign-Speak's API terms ask for its approval before the public can send video. Until then, live signing needs a judge link.</p>
  <form class="f" id="f"><div><label class="l" for="c">Judge code</label><input id="c" type="text" autocomplete="off" required></div><p class="note bad" id="m" role="alert" hidden></p><div class="row"><button class="main">Use this code</button><button type="button" id="try">Try the sample</button></div></form>`);
  $('#f', el).onsubmit = async (e) => { e.preventDefault(); api.setCode($('#c', el).value); await check(); if (S.live) where(); else { $('#m', el).hidden = false; $('#m', el).textContent = S.down ? 'The live service did not answer. Try again, or use the sample.' : 'That code does not work. Check it, or use the sample.'; } };
  $('#try', el).onclick = startSample;
}

const BODIES = ['City or county council', 'School board', 'Parks, library or transit board', 'State agency', 'Federal agency', 'Another public body'];
function where() {
  const f = S.form;
  const el = show(0, 'where', `<h1>Who will get your comment?</h1>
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
  const el = show(1, 'privacy', `<h1>Before you sign: where your video goes</h1>
  <ul class="terms"><li>Your video goes to Sign-Speak, a company in Rochester, New York. Its AI reads your signing.</li>
  <li>Your face is in the video. Sign-Speak's terms let it keep and share your video and use it to train its AI.</li>
  <li>We ask Sign-Speak to delete the uploaded file when the English is ready. It says it can hold deleted files for up to 14 days, and results for 30 days.</li>
  <li>We do not keep your video. It stays in this tab until you download it.</li>
  <li>Your finished comment may be made public by the agency that gets it.</li></ul>
  <form id="f" class="f"><div class="agree"><input type="checkbox" id="a" required><label for="a">I am 18 or older. Only I am in the video. I agree to the <a href="https://sign-speak.com/legal/customer" target="_blank" rel="noopener">Sign-Speak user agreement</a> and <a href="https://sign-speak.com/legal/privacy" target="_blank" rel="noopener">privacy policy</a>, and to this use of my video.</label></div>
  <div class="row"><button class="main">I agree. Next</button><button type="button" id="no">No, use the sample</button></div></form>`);
  $('#f', el).onsubmit = (e) => { e.preventDefault(); S.agreed = true; sign(); };
  $('#no', el).onclick = startSample;
}

function sign(err) {
  const el = show(1, 'sign', `<h1>Sign your comment</h1><div id="err"></div><p class="lead">Head and both hands inside the frame. Pause a little between sentences.</p>
  <div id="cam"><div class="row acts"><button class="main" id="open">Open my camera</button><label class="btn" for="file">Use a video file</label><input class="sr" type="file" id="file" accept="video/mp4,video/webm,video/quicktime"></div><p class="fine" style="margin-top:12px">Up to 90 seconds. MP4, MOV or WebM, up to 60 MB. Only you in the video.</p></div>`);
  if (err) problem($('#err', el), err);
  const cam = $('#cam', el);
  $('#open', el).onclick = async () => { cleanup = await recorder(cam, { onDone: (b) => review(b), onFail: () => sign({ title: 'The camera did not open', what: 'Allow the camera in your browser, close other apps that use it, then try again. You can also use a video file.' }) }); $('[data-go]', cam)?.focus(); };
  $('#file', el).onchange = async (e) => { const b = e.target.files[0]; if (b) await take(b); };
}
async function take(b) {
  if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(b.type)) return sign(api.explain({ code: 'wrong_type' }));
  if (b.size > 60 * 1048576) return sign(api.explain({ code: 'too_big' }));
  const d = await duration(b); if (!(d > 0)) return sign(api.explain({ code: 'bad_video' })); if (d > 92) return sign(api.explain({ code: 'too_long' }));
  review(b);
}
function review(blob) {
  const url = URL.createObjectURL(blob);
  const el = show(1, 'sign', `<h1>Is this the one?</h1><div class="stage"><video src="${url}" controls playsinline muted loop autoplay aria-label="Your video"></video></div><div class="row acts"><button class="main" id="y">Use this video</button><button id="n">Sign it again</button></div>`);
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
  const el = show(1, 'sign', '<h1>Turning your signing into English</h1><p class="lead" id="st">Sending your video.</p><div class="spin"><i></i></div><p class="fine">This often takes about a minute. Keep this tab open.</p><div id="err" style="margin-top:20px"></div>');
  const t0 = Date.now(); const clock = setInterval(() => { const f = $('.spin + .fine', el); if (f) f.textContent = `${Math.round((Date.now() - t0) / 1000)} seconds. This often takes about a minute. Keep this tab open.`; }, 1000);
  cleanup = () => clearInterval(clock);
  try {
    const r = await api.translate(blob, asSample ? 'Oak Street, city library' : S.hint, (s) => { $('#st', el).textContent = s; say(s); });
    if (!el.isConnected) return;
    S.rec = R.makeRecord(asSample ? { body: 'Example City Council (invented)', topic: 'Library hours on Sundays', sample: true } : { body: `${S.form.name} (${S.form.kind.toLowerCase()})`, topic: S.form.topic });
    S.rec.liveSample = asSample; S.backs = new Map();
    await addVideo('v1', asSample ? 'sample-original' : 'asl-original', blob, url);
    R.setLines(S.rec, 'v1', r.segments); S.rec.lines.forEach((l) => back(l)); S.cur = 0; checkLine();
  } catch (e) {
    clearInterval(clock); $('.spin', el).hidden = true; $('#st', el).textContent = 'It stopped.';
    problem($('#err', el), e, () => read(blob, url, asSample));
    const b = document.createElement('button'); b.className = 'link'; b.style.marginLeft = '16px'; b.textContent = 'Use the saved sample'; b.onclick = startSample; $('#err', el).append(b);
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
    const el = show(-1, 'home', `<h1>The sample comment</h1><p class="lead">An invented person asks an invented city to keep a library open. An avatar signs it. No real person is in the video.</p><div class="stage" style="aspect-ratio:720/512;max-width:560px"><video src="assets/sample/sample.mp4" controls playsinline muted autoplay loop aria-label="Avatar signing the sample comment"></video></div><div class="row acts"><button class="main" id="sv">Use the saved result</button><button id="lv">Send it to IRIS 5 now</button></div><p class="fine" style="margin-top:12px">Both are real API output. The saved one was made on ${s.made}. A live one takes about a minute and may differ.</p>`);
    $('#sv', el).onclick = savedSample;
    $('#lv', el).onclick = async () => { const b = await (await fetch('assets/sample/sample.mp4')).blob(); read(new Blob([b], { type: 'video/mp4' }), URL.createObjectURL(b), true); };
  } else savedSample();
}
async function savedSample() {
  const s = await sample();
  S.rec = R.makeRecord({ body: 'Example City Council (invented)', topic: 'Library hours on Sundays', sample: true });
  S.rec.savedResult = true; S.backs = new Map();
  const b = await (await fetch('assets/sample/sample.mp4')).blob(); const blob = new Blob([b], { type: 'video/mp4' });
  await addVideo('v1', 'sample-original', blob, URL.createObjectURL(blob));
  R.setLines(S.rec, 'v1', s.segments); s.segments.forEach((x) => { S.backs.set(x.text, { url: x.back }); if (x.scriptBack) S.backs.set(x.script, { url: x.scriptBack }); });
  S.rec.lines.forEach((l, i) => { l.script = s.segments[i].script; l.retake = s.segments[i].retake; });
  S.cur = 0; checkLine();
}

function marked(text) {
  let out = ''; let at = 0;
  for (const s of closeLook(text).spans) { out += esc(text.slice(at, s.start)) + `<mark>${esc(text.slice(s.start, s.end))}</mark>`; at = s.end; }
  return out + esc(text.slice(at));
}

function checkLine() {
  const rec = S.rec; const l = rec.lines[S.cur]; const vid = rec.videos.find((v) => v.id === l.videoId);
  const warn = closeLookMessage(closeLook(l.text).kinds); const left = R.openLines(rec).length;
  const stateWord = { open: 'Not confirmed yet.', confirmed: 'Confirmed by the signer.', struck: 'Taken out of the comment.' }[l.state];
  const el = show(2, 'check', `<div class="check"><section>
  <h1 style="font:600 17px/1.4 var(--sans);letter-spacing:0;max-width:none">Line ${S.cur + 1} of ${rec.lines.length}. Does the English mean what ${rec.sample ? 'the signer' : 'you'} signed?</h1>
  <p class="say" lang="en">${marked(l.text)}</p><p class="warn">${esc(warn)}</p>
  <div class="pair"><figure><figcaption><span>${rec.sample ? 'What was signed' : 'What you signed'}</span><time>${stamp(l.start)}</time></figcaption><div id="mine"></div></figure>
  <figure><figcaption><span>The English, signed back</span></figcaption><div id="theirs"></div></figure></div>
  ${l.script ? `<details class="note"><summary>You do not know ASL? Show the script the avatar was given</summary><p style="margin-top:6px">"${esc(l.script)}"</p></details>` : ''}
  ${l.shared > 1 ? `<p class="fine" style="margin-bottom:12px">The AI gave one time for ${l.shared} sentences, so this video moment holds all of them.</p>` : ''}
  <div class="row acts" id="acts">${l.state === 'open' ? `<button class="main" id="yes">${rec.sample ? 'Yes, same meaning' : 'That is what I said'}</button><button id="re">Sign this line again</button><button class="link" id="ed">Change the English</button><button class="link" id="out">Take this line out</button>` : `<span class="note" style="margin:0">${stateWord}</span><button id="reopen">Check it again</button>${left ? '<button class="main" id="next">Next open line</button>' : ''}`}</div>
  <div id="redo"></div></section>
  <aside class="side"><p style="font-weight:600;margin-bottom:8px">${left ? `${left} ${left === 1 ? 'line' : 'lines'} to check` : 'Every line is checked'}</p>
  <ol class="lines">${rec.lines.map((x, i) => `<li><button type="button" data-i="${i}"${i === S.cur ? ' aria-current="true"' : ''}><span class="num">${i + 1}</span><span class="${x.state === 'struck' ? 'struck' : ''}">${esc(x.text)}</span><span>${x.state === 'confirmed' ? TICK + '<span class="sr">confirmed</span>' : ''}</span></button></li>`).join('')}</ol>
  <button class="main" id="fin" style="width:100%;margin-top:18px"${R.isComplete(rec) ? '' : ' disabled'}>Make my copy</button>
  <p class="fine" style="margin-top:10px">${R.isComplete(rec) ? 'You can still open any line again.' : 'This opens when every line is checked.'}</p>
  ${rec.sample ? `<p class="fine" style="margin-top:14px">Sample, signed by an avatar. ${rec.savedResult ? 'Saved result from the real API.' : 'Read live by IRIS 5.'}</p>` : ''}</aside></div>`);
  $('#mine', el).append(clip(vid.url, clipWindow(l, vid.seconds), `Signing for line ${S.cur + 1}`));
  theirs($('#theirs', el), l);
  el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { S.cur = +b.dataset.i; checkLine(); }; });
  $('#fin', el).onclick = finish;
  const on = (id, fn) => { const b = $(id, el); if (b) b.onclick = fn; };
  on('#yes', () => { R.confirm(rec, l.id); say(`Line ${S.cur + 1} confirmed.`); next(); });
  on('#re', () => redo(el, l)); on('#ed', () => editLine(el, l));
  on('#out', () => { R.strike(rec, l.id); say('Line taken out.'); next(); });
  on('#reopen', () => { R.reopen(rec, l.id); checkLine(); }); on('#next', next);
}
function next() { const L = S.rec.lines; for (let k = 1; k <= L.length; k++) { const i = (S.cur + k) % L.length; if (L[i].state === 'open') { S.cur = i; checkLine(); return; } } finish(); }

async function theirs(host, l) {
  let job = S.backs.get(l.text);
  if (!job && S.rec.savedResult) { host.innerHTML = '<div class="vid"><p class="wait">The saved sample has no avatar video for English you typed. Live signing makes one.</p></div>'; return; }
  if (!job) job = back(l);
  if (!job.url && !job.error) { host.innerHTML = '<div class="vid"><div class="wait"><span>The avatar is signing this line.</span><span class="fine">Often 10 to 40 seconds.</span></div></div>'; await job.promise; if (!host.isConnected) return; }
  if (job.error) {
    host.innerHTML = '<div class="vid"><div class="wait"><span>The avatar video did not arrive.</span><span class="fine">Read the English, or ask for it again.</span><button type="button">Try again</button></div></div>';
    $('button', host).onclick = () => { S.backs.delete(l.text); back(l); theirs(host, l); }; return;
  }
  host.replaceChildren(clip(job.url, null, `Avatar signing the English: ${l.text}`));
}

function redo(el, l) {
  const box = $('#redo', el); const n = S.cur + 1; const rec = S.rec;
  if (rec.savedResult) {
    if (!l.retake) { box.innerHTML = `<div class="redo"><p>${l.redone ? 'The saved sample has no third take. You can change the English instead.' : 'The saved sample has a second take only for the two lines the AI got wrong. With live signing you can redo any line.'}</p></div>`; return; }
    box.innerHTML = '<div class="redo"><h2>Sign only this line again</h2><p class="fine" style="margin:6px 0 14px">In the sample, the avatar has a second take ready.</p><div style="max-width:380px" id="rt"></div><div class="row" style="margin-top:14px"><button class="main" id="use">Use this take</button></div></div>';
    $('#rt', box).append(clip(l.retake.video, null, 'Second take')); $('#use', box).focus();
    $('#use', box).onclick = async () => {
      const b = await (await fetch(l.retake.video)).blob(); const blob = new Blob([b], { type: 'video/mp4' }); const id = `v${rec.videos.length + 1}`;
      await addVideo(id, `sample-line-${n}-again`, blob, URL.createObjectURL(blob));
      const g = l.retake.segments; const text = g.map((x) => x.text).join(' '); S.backs.set(text, { url: l.retake.back });
      R.resign(rec, l.id, { videoId: id, start: g[0].start, end: g[g.length - 1].end, text }); l.retake = null; l.redone = true; say('New English for this line. Check it.'); checkLine();
    }; box.scrollIntoView({ block: 'nearest' }); return;
  }
  box.innerHTML = `<div class="redo"><h2>Sign only this line again</h2><div id="cam2" style="margin-top:12px"><div class="row acts"><button class="main" id="o2">Open my camera</button><label class="btn" for="f2">Use a video file</label><input class="sr" type="file" id="f2" accept="video/mp4,video/webm,video/quicktime"></div></div><div id="e2"></div></div>`;
  const cam = $('#cam2', box); const er = $('#e2', box);
  const go = async (blob) => {
    cam.innerHTML = '<p id="s2">Sending your video.</p><div class="spin"><i></i></div>'; er.innerHTML = '';
    try {
      const r = await api.translate(blob, S.hint, (s) => { const p = $('#s2', cam); if (p) p.textContent = s; });
      if (!box.isConnected) return;
      const id = `v${rec.videos.length + 1}`; await addVideo(id, `${rec.sample ? 'sample' : 'asl'}-line-${n}-again-${id}`, blob, URL.createObjectURL(blob));
      const g = r.segments; R.resign(rec, l.id, { videoId: id, start: g[0].start, end: g[g.length - 1].end, text: g.map((x) => x.text).join(' ') }); back(l); say('New English for this line. Check it.'); checkLine();
    } catch (e) { cam.innerHTML = ''; problem(er, e, () => go(blob)); }
  };
  $('#o2', box).onclick = async () => { cleanup = await recorder(cam, { max: 30, onDone: go, onFail: () => problem(er, { title: 'The camera did not open', what: 'Allow the camera in your browser, or use a video file.' }) }); $('[data-go]', cam)?.focus(); };
  $('#f2', box).onchange = (e) => { const b = e.target.files[0]; if (b) go(b); };
  $('#o2', box).focus(); box.scrollIntoView({ block: 'nearest' });
}

function editLine(el, l) {
  const box = $('#redo', el);
  box.innerHTML = `<form class="redo"><label class="l" for="tx">English for this line</label><textarea id="tx" rows="3" maxlength="400">${esc(l.text)}</textarea><p class="fine" style="margin:8px 0 14px">Your copy will say that you changed the English.</p><div class="row"><button class="main">Save and see it signed</button>${l.script && S.backs.has(l.script) ? '<button type="button" id="fill">Use the English from the script</button>' : ''}</div></form>`;
  $('#tx', box).focus(); if ($('#fill', box)) $('#fill', box).onclick = () => { $('#tx', box).value = l.script; $('#tx', box).focus(); };
  $('form', box).onsubmit = (e) => { e.preventDefault(); const t = $('#tx', box).value.trim(); if (!t) return; R.edit(S.rec, l.id, t); checkLine(); };
}

function paper(rec) {
  const c = rec.contact; const row = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
  const tag = { resigned: 'signed again', edited: 'English changed by the signer' };
  return `${rec.sample ? `<p class="stampline">${R.SAMPLE_NOTE}</p>` : ''}<h2>Public Comment</h2><dl>${row('To', rec.body)}${row('About', rec.topic)}${row('From', c.name)}${row('Address', c.address)}${row('Phone', c.phone)}${row('Email', c.email)}</dl><p class="orig">${R.statement(rec)}</p>
  <ol>${R.kept(rec).map((l) => `<li>${esc(l.text)}<small>${esc(R.fileFor(rec, l.videoId))} at ${stamp(l.start)}${tag[l.how] ? `, ${tag[l.how]}` : ''}</small></li>`).join('')}</ol>
  <p class="fp">ASL video files, SHA-256:<br>${rec.videos.filter(used(rec)).map((v) => `${esc(v.fileName)} ${v.sha256}`).join('<br>')}</p>`;
}
const used = (rec) => (v) => v.id === 'v1' || R.kept(rec).some((l) => l.videoId === v.id);

function finish() {
  const rec = S.rec; if (!R.isComplete(rec)) return checkLine();
  const el = show(3, 'done', `<div class="noprint"><h1>${rec.sample ? 'The sample copy is ready' : 'Your copy is ready to file'}</h1><p class="lead" style="margin-bottom:0">${rec.sample ? 'This is what a signer would take away. The sample is invented, so do not file it.' : 'You send it yourself. Attach the ASL video with the English copy.'}</p></div>
  <div class="finish"><section class="noprint"><form class="f" style="margin:0;gap:14px" id="who"><p class="fine" style="margin:0">Agencies often need your contact details. These stay on this device.</p>
  ${[['name', 'Name', 'text', 'name'], ['address', 'Address', 'text', 'street-address'], ['phone', 'Phone or videophone', 'tel', 'tel'], ['email', 'Email', 'email', 'email']].map(([k, t, ty, ac]) => `<div><label class="l" for="c-${k}">${t}</label><input id="c-${k}" data-k="${k}" type="${ty}" autocomplete="${ac}" value="${esc(rec.contact[k])}"></div>`).join('')}</form>
  <div style="display:grid;gap:10px;margin-top:22px"><button class="main" id="zip">Download everything (ZIP)</button><button id="pr">Print or save as PDF</button><button class="link" id="bk" style="text-align:left">Go back to the lines</button></div>
  <p class="fine" style="margin-top:12px">The ZIP has the English copy, the ASL video, and a table that ties each line to its time in the video.</p><p class="note" id="ok" hidden></p></section>
  <article class="paper" id="paper" aria-label="Your comment">${paper(rec)}</article></div>`);
  el.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { rec.contact[i.dataset.k] = i.value.trim(); $('#paper', el).innerHTML = paper(rec); }; });
  $('#who', el).onsubmit = (e) => e.preventDefault();
  $('#pr', el).onclick = () => { rec.saved = true; const t = document.title; document.title = rec.sample ? 'sample-public-comment' : 'public-comment'; print(); document.title = t; };
  $('#bk', el).onclick = () => { S.cur = 0; checkLine(); };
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
