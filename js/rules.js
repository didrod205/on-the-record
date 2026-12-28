// Which lines need a slow second look. Plain rules, no model: the parts of a sentence
// where one wrong sign turns the meaning around.
const NUM_WORDS = 'zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|half|dozen|once|twice|first|second|third|percent';
const NUMBER = new RegExp(`(?:\\$\\s?)?\\b\\d[\\d,.:]*(?:\\s?%|(?:st|nd|rd|th)\\b)?|\\b(?:${NUM_WORDS})\\b`, 'gi');
const DATE = /\b(?:January|February|March|April|June|July|August|September|October|November|December|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|today|tomorrow|yesterday|(?:last|next|this|every)\s+(?:day|week|month|year|night|spring|summer|fall|winter)|spring|summer|winter|a\.m\.|p\.m\.)(?!\w)|\bMay(?=\s+\d|[.,]|$)|\b(?:in|since|by|until|last|next|this)\s+May\b/g;
const NOT = /\b(?:not|no|never|none|nobody|nothing|neither|nor|nowhere|without|cannot|against|refuse[sd]?|stop(?:s|ped)?|only|(?:do|does|did|is|are|was|were|has|have|had|ca|wo|would|should|could|must)n['’]t)\b/gi;
const NOT_NAMES = new Set(('I I\'m I\'ve I\'ll I\'d ASL English American Sign Language Deaf DeafBlind Hard Hearing God Internet OK TV Please Thank Hello Hi Yes No My The').split(' '));
const COMMON_DATE = /^(?:January|February|March|April|May|June|July|August|September|October|November|December|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?)$/;

function matches(re, text) {
  const out = [];
  for (const m of text.matchAll(re)) out.push([m.index, m.index + m[0].length]);
  return out;
}

function names(text) {
  const out = [];
  let sentenceStart = true;
  for (const m of text.matchAll(/[A-Za-z][A-Za-z'’-]*\.?|[.!?]/g)) {
    const raw = m[0];
    if (/^[.!?]$/.test(raw)) { sentenceStart = true; continue; }
    const title = /^(?:Mr|Mrs|Ms|Dr|St)\.$/.test(raw);
    const word = raw.replace(/\.$/, '').replace(/['’]s$/, '');
    if (/^[A-Z]/.test(word) && !sentenceStart && !NOT_NAMES.has(word) && !COMMON_DATE.test(word)) {
      const prev = out[out.length - 1];
      if (prev && /^\s+$/.test(text.slice(prev[1], m.index))) prev[1] = m.index + word.length;
      else out.push([m.index, m.index + word.length]);
    }
    sentenceStart = raw.endsWith('.') && !title;
  }
  return out;
}

/** @returns {{kinds: string[], spans: {start:number,end:number,kind:string}[]}} */
export function closeLook(text) {
  const spans = [];
  const add = (kind, list) => {
    for (const [start, end] of list) {
      if (!spans.some((s) => start < s.end && end > s.start)) spans.push({ start, end, kind });
    }
  };
  add('not', matches(NOT, text));
  add('date', matches(DATE, text));
  add('number', matches(NUMBER, text));
  add('name', names(text));
  spans.sort((a, b) => a.start - b.start);
  const kinds = ['number', 'date', 'name', 'not'].filter((k) => spans.some((s) => s.kind === k));
  return { kinds, spans };
}

export const KIND_LABEL = { number: 'a number', date: 'a date or time', name: 'a name', not: 'a word like "not"' };

export function closeLookMessage(kinds) {
  const l = kinds.map((k) => KIND_LABEL[k]);
  if (!l.length) return '';
  const list = l.length === 1 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
  return `Check this one closely. It has ${list}.`;
}

/** Pad very short segments so the signer can see the whole sign. */
export function clipWindow(seg, duration) {
  const pad = 0.35;
  let start = Math.max(0, seg.start - pad);
  let end = seg.end + pad;
  if (end - start < 1.6) { const more = (1.6 - (end - start)) / 2; start = Math.max(0, start - more); end += more; }
  if (duration) { end = Math.min(end, duration); start = Math.min(start, Math.max(0, end - 0.5)); }
  return { start, end };
}

export function stamp(sec) {
  const t = Math.max(0, sec);
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
