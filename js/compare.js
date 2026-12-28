// Two IRIS 5 models read the same video. Where their words differ, the line gets a mark.
// Plain word comparison, no model. The words shown to the signer always come from the first reading.
const NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
const SAME = { dr: 'doctor', mr: 'mister', mom: 'mother', cant: 'cannot', wont: 'willnot', im: 'i', ive: 'i', id: 'i', ill: 'i', theyre: 'they', shes: 'she', hes: 'he', };
// Small grammar words where a difference seldom changes the meaning. Words like not, no, he, she, they stay in.
const SKIP = new Set('a an the and so that which but is are was were be been being am has have had do does did will would to of in at on for from with by it its this there i me my you your we us our about also just as would like'.split(' '));

function norm(raw) {
  let w = raw.toLowerCase().replace(/[’']/g, '');
  if (/^(do|does|did|is|are|was|were|has|have|had|ca|wo|would|should|could)nt$/.test(w)) return 'not';
  if (w === 'cannot') return 'not';
  if (SAME[w]) w = SAME[w];
  if (NUM.includes(w)) return String(NUM.indexOf(w));
  w = w.replace(/^(\d+)(?:st|nd|rd|th)$/, '$1');
  if (w === 'never' || w === 'no') return 'not';
  if (w.length > 3 && /[^s]s$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) { w = w.slice(0, -3); if (/([^aeiousl])\1$/.test(w)) w = w.slice(0, -1); }
  return w;
}
export function tokens(text) {
  const out = [];
  for (const m of text.matchAll(/\d+(?:[:.,]\d+)*(?:st|nd|rd|th)?|[A-Za-z]+(?:[’'][A-Za-z]+)*/g)) {
    const w = norm(m[0]); if (!SKIP.has(w)) out.push({ w, start: m.index, end: m.index + m[0].length });
  }
  return out;
}

// "road work" and "roadwork" are the same word.
function glue(X, Y) {
  const whole = new Set(Y.map((t) => t.w));
  for (let k = 0; k + 1 < X.length; k++) {
    const w = X[k].w + X[k + 1].w;
    if (whole.has(w) && X[k].i === X[k + 1].i) { X[k] = { ...X[k], w, end: X[k + 1].end, raw: X[k].raw && `${X[k].raw} ${X[k + 1].raw}` }; X.splice(k + 1, 1); }
  }
}

/** @returns for each line: {spans:[{start,end}], missing:[words only the second reading has]} */
export function compareReadings(lines, second) {
  const A = []; lines.forEach((text, i) => tokens(text).forEach((t) => A.push({ ...t, i })));
  const B = second.flatMap((text) => tokens(text).map((t) => ({ ...t, raw: text.slice(t.start, t.end) })));
  glue(A, B); glue(B, A);
  const n = A.length; const m = B.length; const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i].w === B[j].w ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = lines.map(() => ({ spans: [], missing: [] }));
  let i = 0; let j = 0; let at = 0; // `at` is the line an extra word of the second reading belongs to
  while (i < n || j < m) {
    if (i < n && j < m && A[i].w === B[j].w) { at = A[i].i; i++; j++; } else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) { at = A[i].i; out[at].spans.push({ start: A[i].start, end: A[i].end }); i++; } else {
      // an extra word at the end of a line may open the next one: leave it with the line of the nearest difference
      out[at].missing.push(B[j].raw); j++;
    }
  }
  return out;
}
export const differs = (d) => d.spans.length > 0 || d.missing.length > 0;
