// IRIS 5 sometimes gives one time span for a whole comment. Then a second model (slr.4.md) reads the
// same video, only for its timing. Each IRIS 5 sentence takes the time of the second model's segments
// that share its content words. The words shown to the signer always come from IRIS 5.
const STOP = new Set('a an and are as at be but by do for from had has have he her his i if in is it its me my not of on or our she so that the their them there they this to was we were will with you your'.split(' '));
const words = (t) => (t.toLowerCase().replace(/['’]/g, '').match(/[a-z]+|\d+/g) || []).filter((w) => !STOP.has(w));

export const needsTiming = (lines) => lines.some((l) => l.shared >= 3 || (l.shared === 2 && l.end - l.start > 8));

export function retime(lines, guide) {
  const A = []; const B = [];
  lines.forEach((l, i) => words(l.text).forEach((w) => A.push([w, i])));
  guide.forEach((g, j) => words(g.text).forEach((w) => B.push([w, j])));
  const n = A.length; const m = B.length; const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i][0] === B[j][0] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const hit = lines.map(() => new Set());
  for (let i = 0, j = 0; i < n && j < m;) {
    if (A[i][0] === B[j][0]) { hit[A[i][1]].add(B[j][1]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  const out = lines.map((l, i) => {
    if (l.shared < 2 || !hit[i].size) return { ...l };
    const g = [...hit[i]].map((j) => guide[j]);
    return { ...l, start: Math.min(...g.map((x) => x.start)), end: Math.max(...g.map((x) => x.end)), timed: 'second' };
  });
  for (const l of out) l.shared = out.filter((x) => x.start === l.start && x.end === l.end).length;
  return out;
}
