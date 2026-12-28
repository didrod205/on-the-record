// The record: a list of lines, each tied to a moment in an ASL video.
// Nothing can be exported until the signer has confirmed every line.
import { stamp } from './clip.js';

export function makeRecord({ body, topic, sample = false }) {
  return { body, topic, sample, videos: [], lines: [], contact: {}, createdAt: new Date().toISOString() };
}

const TITLE = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|St|Prof)\.$/;
/** One sentence per line. Joins a title cut from its name ("Dr." + "Chen spoke"). When one timed
 *  segment holds several sentences, they share its time span: we never invent a finer time. */
export function toLines(segments) {
  const joined = [];
  for (const s of segments) {
    const text = (s.text || '').trim(); if (!text) continue;
    const prev = joined[joined.length - 1];
    if (prev && TITLE.test(prev.text)) { prev.text += ` ${text}`; prev.end = s.end; } else joined.push({ start: s.start, end: s.end, text });
  }
  const out = [];
  for (const s of joined) {
    const parts = [];
    for (const piece of s.text.split(/(?<=[.!?])\s+(?=[A-Z"])/)) {
      if (parts.length && TITLE.test(parts[parts.length - 1])) parts[parts.length - 1] += ` ${piece}`; else parts.push(piece);
    }
    for (const text of parts) out.push({ start: s.start, end: s.end, text, shared: parts.length });
  }
  return out;
}

export function setLines(rec, videoId, segments) {
  // Lines that already went through toLines (and maybe retime) carry `shared`; keep them as they are.
  rec.lines = (segments.every((s) => s.shared) ? segments : toLines(segments))
    .map((s, i) => ({ id: `l${i + 1}`, videoId, start: s.start, end: s.end, text: s.text.trim(), machine: s.text.trim(), state: 'open', how: 'machine', shared: s.shared, diff: s.diff ?? null, tries: [] }));
}

const find = (rec, id) => {
  const l = rec.lines.find((x) => x.id === id);
  if (!l) throw new Error(`No line ${id}`);
  return l;
};

export function confirm(rec, id) { find(rec, id).state = 'confirmed'; }
export function reopen(rec, id) { find(rec, id).state = 'open'; }

/** Signing a line again replaces its video moment and its English. It must be confirmed again. */
export function resign(rec, id, { videoId, start, end, text, diff = null }) {
  const l = find(rec, id);
  if (!text || !text.trim()) throw new Error('Empty line');
  l.tries.push({ videoId: l.videoId, start: l.start, end: l.end, text: l.text, how: l.how });
  Object.assign(l, { videoId, start, end, text: text.trim(), machine: text.trim(), how: 'resigned', shared: 1, diff, state: 'open' });
}

export function edit(rec, id, text) {
  const l = find(rec, id);
  const t = text.trim();
  if (!t) throw new Error('Empty line');
  if (t === l.text) return;
  l.tries.push({ videoId: l.videoId, start: l.start, end: l.end, text: l.text, how: l.how });
  Object.assign(l, { text: t, how: 'edited', diff: null, state: 'open' });
}

export function strike(rec, id) { find(rec, id).state = 'struck'; }

export const kept = (rec) => rec.lines.filter((l) => l.state !== 'struck');
export const openLines = (rec) => rec.lines.filter((l) => l.state === 'open');
export function isComplete(rec) { return kept(rec).length > 0 && openLines(rec).length === 0; }

function mustBeComplete(rec) {
  if (!isComplete(rec)) throw new Error('Every line must be confirmed before the record can be made.');
}

const HOW = { machine: 'machine translation, confirmed by the signer', resigned: 'signed again, then confirmed by the signer', edited: 'English changed by the signer, then confirmed' };
export const TAKEN_OUT = 'in the ASL video, taken out of the English by the signer';
export const howLabel = (l) => (l.state === 'struck' ? TAKEN_OUT : HOW[l.how]);
export const fileFor = (rec, videoId) => (rec.videos.find((v) => v.id === videoId) || {}).fileName || '';

const csv = (v) => `"${String(v ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`;

export function timestampsCsv(rec) {
  mustBeComplete(rec);
  const rows = [['line', 'video file', 'start (seconds)', 'end (seconds)', 'English', 'how', 'first machine English']];
  rec.lines.forEach((l, i) => { const out = l.state === 'struck'; rows.push([i + 1, fileFor(rec, l.videoId), l.start.toFixed(2), l.end.toFixed(2), out ? '' : l.text, howLabel(l), out ? '' : l.tries.length ? l.tries[0].text : l.machine]); });
  return rows.map((r) => r.map(csv).join(',')).join('\r\n') + '\r\n';
}

export const STATEMENT = 'The ASL video is the original statement. This English text is a translation of it, made by AI (Sign-Speak IRIS 5) and confirmed line by line by the person who signed it. If the two differ, the ASL video is what was said.';
export const SAMPLE_STATEMENT = STATEMENT.replace('by the person who signed it', 'by a visitor trying the sample');
export const statement = (rec) => (rec.sample ? SAMPLE_STATEMENT : STATEMENT);
export const SAMPLE_NOTE = 'SAMPLE. Invented comment, signed by an avatar. Do not file this.';

export function commentText(rec) {
  mustBeComplete(rec);
  const c = rec.contact || {};
  const head = [];
  if (rec.sample) head.push(SAMPLE_NOTE, '');
  head.push('PUBLIC COMMENT', `To: ${rec.body}`, `About: ${rec.topic}`);
  if (c.name) head.push(`From: ${c.name}`);
  if (c.address) head.push(`Address: ${c.address}`);
  if (c.phone) head.push(`Phone or videophone: ${c.phone}`);
  if (c.email) head.push(`Email: ${c.email}`);
  head.push('', statement(rec), '');
  const body = rec.lines.map((l, i) => `${String(i + 1).padStart(2)}  [${stamp(l.start)} ${fileFor(rec, l.videoId)}] ${l.state === 'struck' ? `(${TAKEN_OUT})` : l.text}`);
  const vids = ['', 'ASL video files and their SHA-256 fingerprints:'].concat(rec.videos.map((v) => `${v.fileName}  ${v.sha256 || ''}`));
  return head.concat(body, vids).join('\n') + '\n';
}
