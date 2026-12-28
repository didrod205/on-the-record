// Compares two ways to mark lines, on 120 invented sentences signed by avatars. Run: node evidence/compare.mjs
import fs from 'node:fs';
import { toLines } from '../js/record.js';
import { compareReadings, differs, tokens } from '../js/compare.js';
import { closeLook } from './old-rule.js';
const at = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url)));
const lines = (r) => toLines(r.segments.map(([start, end, text]) => ({ start, end, text }))).map((l) => l.text);
const labels = at('./labels.json');
export function score(set, second = 'iris.5.glance') {
  const n = { sentences: 0, wrong: 0, right: 0, oldWrong: 0, oldRight: 0, newWrong: 0, newRight: 0, lines: 0, oldLines: 0, newLines: 0, detail: 0, changed: 0 }; const rows = [];
  at(`./${set}.json`).forEach((c, i) => {
    const L = lines(c['iris.5.gaze']); const D = compareReadings(L, lines(c[second])); const old = L.map((t) => closeLook(t).kinds.length > 0); const neu = D.map(differs);
    n.lines += L.length; n.oldLines += old.filter(Boolean).length; n.newLines += neu.filter(Boolean).length;
    c.script.forEach((s, k) => {
      const lab = labels[set][`${i}.${k + 1}`];
      // the line that carries this sentence: named in the label, or the one sharing most of its words
      const ws = tokens(s).map((t) => t.w); const share = L.map((t) => tokens(t).filter((x) => ws.includes(x.w)).length / (ws.length || 1));
      const j = lab ? L.findIndex((t) => t.includes(lab[1])) : share.indexOf(Math.max(...share)); if (j < 0) throw new Error(`${set} ${i}.${k + 1}`);
      n.sentences++; n[lab ? 'wrong' : 'right']++; if (lab) n[lab[0] === 'c' ? 'changed' : 'detail']++;
      if (old[j]) n[lab ? 'oldWrong' : 'oldRight']++; if (neu[j]) n[lab ? 'newWrong' : 'newRight']++;
      rows.push({ id: `${i + 1}.${k + 1}`, script: s, line: L[j], label: lab ? lab[0] : 's', old: old[j], neu: neu[j] });
    });
  });
  return { n, rows };
}
if (process.argv[1]?.endsWith('compare.mjs')) for (const s of ['set1', 'set2']) console.log(s, score(s).n);
