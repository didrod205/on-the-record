// Which part of the video belongs to a line, and how a time is written.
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
