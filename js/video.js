import { stamp } from './rules.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays only one moment of a longer video, again and again. */
export function clip(src, win, label) {
  const box = document.createElement('div');
  box.innerHTML = '<div class="vid"><video playsinline muted preload="auto"></video></div><div class="tools"><button type="button" class="link" data-play>Pause</button><button type="button" class="link" data-slow aria-pressed="false">Slow</button></div>';
  const v = box.querySelector('video'); const play = box.querySelector('[data-play]'); const slow = box.querySelector('[data-slow]');
  v.muted = true; v.setAttribute('aria-label', label); v.src = src;
  const start = win ? win.start : 0;
  if (win) {
    v.addEventListener('loadedmetadata', () => { v.currentTime = start; });
    const tick = () => { if (!v.isConnected) return; if (v.currentTime >= win.end || v.currentTime < start - 0.3) v.currentTime = start; requestAnimationFrame(tick); };
    v.addEventListener('ended', () => { v.currentTime = start; v.play().catch(() => {}); });
    requestAnimationFrame(() => requestAnimationFrame(tick));
  } else v.loop = true;
  const label2 = () => { play.textContent = v.paused ? 'Play' : 'Pause'; };
  v.addEventListener('play', label2); v.addEventListener('pause', label2); label2();
  play.onclick = () => (v.paused ? v.play().catch(() => {}) : v.pause());
  slow.onclick = () => { const on = v.playbackRate === 1; v.playbackRate = on ? 0.5 : 1; slow.setAttribute('aria-pressed', on); slow.textContent = on ? 'Normal speed' : 'Slow'; };
  if (!calm) v.autoplay = true;
  return box;
}

const FRAME = '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="22 16" opacity=".85"><ellipse cx="800" cy="270" rx="118" ry="150"/><path d="M420 890V560q0-70 90-92l170-40M1180 890V560q0-70-90-92l-170-40"/><path d="M230 60h-90v90M1370 60h90v90M230 840h-90v-90M1370 840h90v-90" stroke-dasharray="none" stroke-width="8"/></g></svg>';

/** Camera recorder with a visual countdown, a visual time bar and no sound track. */
export async function recorder(host, { max = 90, onDone, onFail }) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 }, facingMode: 'user' } }); } catch (e) { onFail(e); return () => {}; }
  host.innerHTML = `<div class="stage cam"><video playsinline muted autoplay></video>${FRAME}<div class="count" hidden></div></div><div class="bar" aria-hidden="true"><i></i></div><div class="row acts"><button type="button" class="main" data-go>Start signing</button><span class="fine" data-t>Up to ${max} seconds. No sound is recorded.</span></div>`;
  const v = host.querySelector('video'); v.muted = true; v.srcObject = stream;
  const go = host.querySelector('[data-go]'); const t = host.querySelector('[data-t]'); const bar = host.querySelector('.bar i'); const count = host.querySelector('.count'); const stage = host.querySelector('.stage');
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((x) => window.MediaRecorder && MediaRecorder.isTypeSupported(x));
  let rec = null; let timer = 0; let closed = false;
  const close = () => { closed = true; clearInterval(timer); if (rec && rec.state !== 'inactive') { rec.onstop = null; rec.stop(); } stream.getTracks().forEach((x) => x.stop()); };
  if (!type) { close(); onFail(new Error('no recorder')); return () => {}; }
  go.onclick = () => {
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    go.disabled = true; let n = 3; count.hidden = false; count.textContent = n;
    const c = setInterval(() => {
      if (closed) { clearInterval(c); return; }
      n -= 1; if (n > 0) { count.textContent = n; return; }
      clearInterval(c); count.hidden = true; begin();
    }, 1000);
  };
  function begin() {
    const parts = []; rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000 });
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    const t0 = performance.now();
    rec.onstop = () => { const sec = (performance.now() - t0) / 1000; close(); onDone(new Blob(parts, { type: type.split(';')[0] }), sec); };
    rec.start(); stage.classList.add('rec'); go.disabled = false; go.textContent = 'Stop'; go.focus();
    timer = setInterval(() => { const s = (performance.now() - t0) / 1000; bar.style.width = `${Math.min(100, (s / max) * 100)}%`; t.textContent = `Recording ${stamp(s)} of ${stamp(max)}`; if (s >= max) rec.stop(); }, 200);
  }
  return close;
}

export function duration(blob) {
  return new Promise((ok) => {
    const v = document.createElement('video'); const u = URL.createObjectURL(blob); v.preload = 'metadata'; v.muted = true;
    const end = (d) => { URL.revokeObjectURL(u); ok(d); };
    v.onloadedmetadata = () => { if (Number.isFinite(v.duration)) end(v.duration); else { v.currentTime = 1e6; v.ondurationchange = () => Number.isFinite(v.duration) && end(v.duration); } };
    v.onerror = () => end(0); v.src = u;
  });
}
