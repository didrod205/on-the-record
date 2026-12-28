// Talks to our relay, never to Sign-Speak directly. The judge code comes from the link and stays in this tab.
import { toLines } from './record.js';
import { needsTiming, retime } from './timing.js';
import { compareReadings } from './compare.js';

export const RELAY = 'https://on-the-record.gdode2080.workers.dev';
const KEY = 'otr-code';
export function takeCode() {
  const u = new URL(location.href); const c = u.searchParams.get('code');
  if (c) { sessionStorage.setItem(KEY, c); u.searchParams.delete('code'); history.replaceState(null, '', u.pathname + u.search + u.hash); }
}
export const setCode = (c) => sessionStorage.setItem(KEY, c.trim());

export class ApiError extends Error { constructor(code, message) { super(message); this.code = code; } }
async function call(method, path, body, type) {
  let r;
  try {
    r = await fetch(RELAY + path, { method, body, headers: { 'x-judge-code': sessionStorage.getItem(KEY) || '', ...(type ? { 'content-type': type } : {}) } });
  } catch { throw new ApiError('offline', 'No connection to the translation service.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(j.error?.code || 'relay_error', j.error?.message || 'Something broke.');
  return j;
}
const nap = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function poll(fn, done, limit = 240000) {
  const t = Date.now(); let slips = 0;
  for (;;) {
    let r = null;
    try { r = await fn(); slips = 0; } catch (e) { if (++slips > 3 || !['offline', 'busy'].includes(e.code)) throw e; }
    if (r && done(r)) return r;
    if (Date.now() - t > limit) throw new ApiError('slow', 'This is taking too long.');
    await nap(2000);
  }
}
export const status = () => call('GET', '/status');

/** Video in, timed English lines out. The relay deletes the uploaded video when the job ends. */
export async function translate(blob, hint, onStep = () => {}) {
  onStep('Sending your video.');
  const f = await call('POST', '/files', blob, (blob.type || 'video/mp4').split(';')[0]);
  const ready = await poll(() => call('GET', `/files/${f.id}`), (r) => r.status !== 'processing');
  if (ready.status !== 'ready') throw new ApiError('bad_video', ready.error || 'The video could not be read.');
  const isDone = (x) => ['completed', 'failed', 'canceled'].includes(x.status);
  const forget = (id) => call('GET', `/translations/${id}?file=${f.id}`).catch(() => {}); // a missed delete is caught by the relay's timer
  const t = await call('POST', '/translations', JSON.stringify({ file: f.id, hint }), 'application/json');
  onStep('Two AI models are reading your signing.');
  const second = (async () => {
    const q = await call('POST', '/translations', JSON.stringify({ file: f.id, hint, use: 'second' }), 'application/json');
    const g = await poll(() => call('GET', `/translations/${q.id}`), isDone, 150000);
    return g.status === 'completed' ? toLines(g.segments).map((l) => l.text) : null;
  })().catch(() => null); // without a second reading the lines simply have no marks, and the page says so
  const r = await poll(() => call('GET', `/translations/${t.id}`), isDone);
  if (r.status !== 'completed') { await second; await forget(t.id); throw new ApiError('failed', r.error || 'The signing could not be read.'); }
  let segments = toLines(r.segments);
  if (needsTiming(segments)) {
    onStep('Finding the time of each line.');
    try {
      const q = await call('POST', '/translations', JSON.stringify({ file: f.id, use: 'timing' }), 'application/json');
      const g = await poll(() => call('GET', `/translations/${q.id}`), isDone, 120000);
      if (g.status === 'completed') segments = retime(segments, g.segments);
    } catch { /* keep the shared time; the page says so */ }
  }
  const other = await second;
  await forget(t.id);
  if (!segments.length) throw new ApiError('empty', 'No signing was found in this video.');
  return { ...r, segments: withMarks(segments, other), seconds: ready.seconds };
}

/** Adds the differences to each line. `diff` is null when there was no second reading. */
export function withMarks(segments, other) {
  const d = other && compareReadings(segments.map((s) => s.text), other);
  return segments.map((s, i) => ({ ...s, diff: d ? d[i] : null }));
}

/** One line of English in, a video of the avatar signing it out. */
export async function signBack(text) {
  const g = await call('POST', '/generations', JSON.stringify({ text }), 'application/json');
  const r = await poll(() => call('GET', `/generations/${g.id}`), (x) => ['completed', 'failed', 'canceled'].includes(x.status), 180000);
  if (r.status !== 'completed' || !r.url) throw new ApiError('failed', 'The avatar video could not be made.');
  return r.url;
}

/** What went wrong, and the one thing to do next. */
export function explain(e) {
  const m = {
    offline: ['No connection', 'Check your internet, then try again. Your video is still here.'],
    busy: ['The service is busy', 'Wait one minute, then try again. Your video is still here.'],
    slow: ['This is taking too long', 'The line may be long right now. Try again, or sign a shorter video.'],
    day_limit: ['Today\'s live limit is used up', 'Live signing opens again at 00:00 UTC. The saved sample still works from start to end.'],
    no_credit: ['Live translation has stopped', 'The project has no credit left. The saved sample still works from start to end.'],
    code_needed: ['This needs a judge link', 'Open the link from the contest entry, or type the code. The saved sample needs no code.'],
    empty: ['No signing was found', 'Move back so your head and both hands show. Face a light. Then sign again.'],
    too_long: ['The video is too long', 'Keep it under 90 seconds. Sign one part at a time.'],
    too_big: ['The file is too big', 'Keep it under 60 MB and 90 seconds.'],
    wrong_type: ['This file type does not work', 'Use an MP4, MOV or WebM video.'],
    bad_video: ['This video could not be opened', 'Use an MP4, MOV or WebM video, or record here with your camera.'],
  };
  return m[e.code] || ['That did not work', 'Try again. If it fails again, sign a shorter video.'];
}
