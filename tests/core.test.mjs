import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { clipWindow, stamp } from '../js/clip.js';
import { compareReadings, differs } from '../js/compare.js';
import * as R from '../js/record.js';
import { needsTiming, retime } from '../js/timing.js';
import { makeZip, crc32 } from '../js/zip.js';

test('short clips are padded, inside the video', () => { const w = clipWindow({ start: 19.36, end: 19.46 }, 19.57); assert.ok(w.end <= 19.57 && w.end - w.start >= 0.5 && w.start < 19); });
test('stamp', () => assert.equal(stamp(75.4), '01:15'));

const rec = () => { const r = R.makeRecord({ body: 'City council', topic: 'Library hours' }); r.videos = [{ id: 'v1', fileName: 'asl-original.mp4', sha256: 'ab' }]; R.setLines(r, 'v1', [{ start: 0, end: 2, text: 'I live here.' }, { start: 2, end: 4, text: 'Please close it.' }, { start: 4, end: 5, text: ' ' }]); return r; };
test('empty segments are dropped', () => assert.equal(rec().lines.length, 2));
test('nothing is exported before every line is confirmed', () => { const r = rec(); assert.throws(() => R.commentText(r)); R.confirm(r, 'l1'); assert.throws(() => R.timestampsCsv(r)); R.confirm(r, 'l2'); assert.match(R.commentText(r), /Please close it/); });
test('signing again needs a new confirmation and keeps the first English', () => { const r = rec(); R.confirm(r, 'l1'); R.confirm(r, 'l2'); r.videos.push({ id: 'v2', fileName: 'asl-line-2.mp4' }); R.resign(r, 'l2', { videoId: 'v2', start: 0.2, end: 2, text: "Please don't close it." }); assert.equal(R.isComplete(r), false); R.confirm(r, 'l2'); const c = R.timestampsCsv(r); assert.match(c, /asl-line-2\.mp4/); assert.match(c, /"Please close it\."/); });
test('editing needs a new confirmation', () => { const r = rec(); R.confirm(r, 'l1'); R.confirm(r, 'l2'); R.edit(r, 'l1', 'I live there.'); assert.equal(R.isComplete(r), false); });
test('a record with every line struck is not complete', () => { const r = rec(); R.strike(r, 'l1'); R.strike(r, 'l2'); assert.equal(R.isComplete(r), false); });
test('the text says the ASL video is the original; samples say do not file', () => { const r = rec(); r.sample = true; R.confirm(r, 'l1'); R.confirm(r, 'l2'); const t = R.commentText(r); assert.match(t, /ASL video is the original statement/); assert.match(t, /Do not file/); });
test('spreadsheet formulas are neutralised', () => { const r = rec(); R.edit(r, 'l1', '=1+1'); R.confirm(r, 'l1'); R.confirm(r, 'l2'); assert.match(R.timestampsCsv(r), /"'=1\+1"/); });
test('zip opens with the system unzip', async () => { assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); const z = makeZip([{ name: 'a.txt', data: 'hello' }, { name: 'b.bin', data: new Uint8Array([1, 2, 3]) }]); const p = `${tmpdir()}/otr-test.zip`; writeFileSync(p, new Uint8Array(await z.arrayBuffer())); assert.match(execFileSync('unzip', ['-t', p]).toString(), /No errors/); });
test('a title stays with its name', () => { const l = R.toLines([{ start: 0, end: 1, text: 'Dr.' }, { start: 1, end: 2, text: 'Chen spoke.' }]); assert.deepEqual(l.map((x) => [x.start, x.end, x.text]), [[0, 2, 'Dr. Chen spoke.']]); assert.equal(R.toLines([{ start: 0, end: 1, text: 'I want Mr. Harris to build.' }]).length, 1); });
test('one long segment becomes one line per sentence with the same time', () => { const l = R.toLines([{ start: 0.3, end: 13, text: 'It closes at 7 p.m. Many families work until 6 p.m. We never swim.' }]); assert.equal(l.length, 3); assert.ok(l.every((x) => x.start === 0.3 && x.end === 13 && x.shared === 3)); });
test('a second reading gives times to sentences that shared one', () => {
  const lines = R.toLines([{ start: 0, end: 13.27, text: 'The city pool closes at 7 p.m. Many families work until 6 p.m. We never get to swim during the week. Please keep it open until 8 p.m. on Monday and Thursday. My family will pay extra.' }]);
  assert.equal(needsTiming(lines), true);
  const guide = [{ start: 0.3, end: 4.4, text: 'The community pool closes at 5 and many families work until 6.' }, { start: 4.433, end: 6.8, text: 'We never get to swim during the week.' }, { start: 6.967, end: 10.933, text: 'Please keep it open until 8 on Mondays and Thursdays.' }, { start: 11.1, end: 13.2, text: 'My family will pay extra.' }];
  const o = retime(lines, guide); assert.deepEqual(o.map((l) => [l.start, l.end, l.shared]), [[0.3, 4.4, 2], [0.3, 4.4, 2], [4.433, 6.8, 1], [6.967, 10.933, 1], [11.1, 13.2, 1]]);
  assert.equal(o[0].text, 'The city pool closes at 7 p.m.');
});
test('a sentence with no match keeps the whole span', () => { const lines = R.toLines([{ start: 0, end: 9, text: 'Alpha beta. Gamma delta. Zulu yankee.' }]); const o = retime(lines, [{ start: 0, end: 3, text: 'alpha beta' }, { start: 3, end: 6, text: 'gamma' }]); assert.deepEqual([o[2].start, o[2].end], [0, 9]); });

const d = (a, b) => compareReadings(a, b);
test('two readings that agree give no mark, even with different grammar words', () => { assert.ok(!differs(d(["I'm Deaf and I use ASL."], ['I am Deaf and I use ASL.'])[0])); assert.ok(!differs(d(['There were 12 meetings.'], ['There were twelve meetings.'])[0])); assert.ok(!differs(d(['Roadwork starts today.'], ['Road work starts today.'])[0])); });
test('a different name or number is marked at the right words', () => { const l = 'I support the new park on Windermere.'; const x = d([l], ['I support the new park on the river.'])[0]; assert.deepEqual(x.spans.map((s) => l.slice(s.start, s.end)), ['Windermere']); assert.deepEqual(x.missing, ['river']); });
test('a word like "not" in only one reading is marked', () => assert.ok(differs(d(['Please close it.'], ["Please don't close it."])[0])));
test('the readings may cut sentences at different places', () => { const x = d(['The city said yes, but no interpreter came.', 'I sat there for two hours.'], ['The city said yes.', 'But no interpreter came, and I sat there for two hours.']); assert.ok(x.every((y) => !differs(y))); });
test('only the line that differs is marked', () => { const x = d(['The pool closes at 7.', 'We never swim.'], ['The pool closes at 5.', 'We never swim.']); assert.deepEqual(x.map(differs), [true, false]); });
test('a line taken out stays in the copy and the table, without its words', () => { const r = rec(); R.confirm(r, 'l1'); R.strike(r, 'l2'); for (const t of [R.commentText(r), R.timestampsCsv(r)]) { assert.match(t, /taken out of the English by the signer/); assert.ok(!t.includes('Please close it')); } });
test('typing English clears the marks', () => { const r = rec(); r.lines[0].diff = { spans: [{ start: 0, end: 1 }], missing: [] }; R.edit(r, 'l1', 'I live there.'); assert.equal(r.lines[0].diff, null); });
