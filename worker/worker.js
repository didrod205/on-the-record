// Relay between the page and the Sign-Speak API. It holds the secret key, meters spending,
// refuses long clips, and deletes every uploaded video once it has been read.
import { DurableObject } from 'cloudflare:workers';

const API = 'https://api.sign-speak.com/v1';
const SLR = 'iris.5.gaze';
const SECOND = 'iris.5.glance';     // second reading of the same video, to mark where the two differ
const TIMER = 'slr.4.md';          // second reading, used only for its segment times
const SLG = 'slg.3.md';
const AVATAR = 'v2-subject-1';
const MAX_BYTES = 60 * 1024 * 1024;
const MAX_SECONDS = 95;            // the page stops recording at 90
const RATE = { slr: 0.30 / 60, slg: 0.40 / 60, timer: 0.125 / 60, second: 0.125 / 60 }; // US dollars per second, portal price list, 2026-12-28
const TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const ID = /^[a-z]+_[A-Za-z0-9_-]{4,80}$/;

class Refuse extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }

const cors = (req, env) => {
  const o = req.headers.get('Origin') || '';
  const ok = (env.ORIGINS || '').split(',').includes(o);
  return { 'Access-Control-Allow-Origin': ok ? o : 'null', Vary: 'Origin', 'Access-Control-Allow-Headers': 'content-type,x-judge-code', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Cache-Control': 'no-store' };
};

async function ss(env, method, path, body, headers = {}) {
  const r = await fetch(API + path, { method, body, headers: { Authorization: `Bearer ${env.SIGN_SPEAK_API_KEY}`, ...headers } });
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const code = j.error?.code || 'upstream_error';
  if (r.status === 401 || r.status === 402 || code === 'quota_exceeded' || /credit|payment|billing/.test(code)) throw new Refuse(503, 'no_credit', 'The live service has no credit left.');
  if (r.status === 429) throw new Refuse(429, 'busy', 'The service is busy. Wait a minute and try again.');
  throw new Refuse(r.status >= 500 ? 502 : r.status, code, j.error?.message || 'The sign language service returned an error.');
}

const json = (body, headers) => ({ body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID(), ...headers } });
async function readJson(req) { const t = await req.text(); if (t.length > 4000) throw new Refuse(413, 'too_long', 'Too much text.'); try { return JSON.parse(t); } catch { throw new Refuse(400, 'bad_json', 'Bad request.'); } }

async function codeOk(given, env) {
  const h = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s || '')));
  const [a, b] = await Promise.all([h(given), h(env.JUDGE_CODE)]);
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0 && !!env.JUDGE_CODE;
}

export default {
  async fetch(req, env) {
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const send = (status, body) => Response.json(body, { status, headers: h });
    try {
      const url = new URL(req.url); const p = url.pathname.split('/').filter(Boolean);
      const meter = env.METER.get(env.METER.idFromName('v1'));
      const ip = req.headers.get('CF-Connecting-IP') || 'none';
      if (p[0] === 'status') {
        const live = await codeOk(req.headers.get('x-judge-code'), env);
        return send(200, { live, room: live ? await meter.room(ip) : false, maxSeconds: 90 });
      }
      if (!(await codeOk(req.headers.get('x-judge-code'), env))) throw new Refuse(403, 'code_needed', 'Live signing needs a judge link.');
      const id = p[1];
      if (id && !ID.test(id)) throw new Refuse(400, 'bad_id', 'Bad request.');

      if (req.method === 'POST' && p[0] === 'files') {
        const type = (req.headers.get('content-type') || '').split(';')[0];
        const len = Number(req.headers.get('content-length') || 0);
        if (!TYPES.includes(type)) throw new Refuse(415, 'wrong_type', 'Use an MP4, MOV or WebM video.');
        if (!len || len > MAX_BYTES) throw new Refuse(413, 'too_big', 'The video is too big. Keep it under 60 MB and 90 seconds.');
        if (!(await meter.room(ip))) throw new Refuse(429, 'day_limit', 'Today\'s live limit is used up.');
        const b = `otr${crypto.randomUUID()}`; const e = new TextEncoder();
        const head = e.encode(`--${b}\r\nContent-Disposition: form-data; name="purpose"\r\n\r\ninput\r\n--${b}\r\nContent-Disposition: form-data; name="file"; filename="clip"\r\nContent-Type: ${type}\r\n\r\n`);
        const tail = e.encode(`\r\n--${b}--\r\n`);
        const pipe = new FixedLengthStream(head.length + len + tail.length);
        const pump = (async () => {
          const w = pipe.writable.getWriter(); await w.write(head); w.releaseLock();
          await req.body.pipeTo(pipe.writable, { preventClose: true });
          const w2 = pipe.writable.getWriter(); await w2.write(tail); await w2.close();
        })();
        pump.catch(() => {});
        const f = await ss(env, 'POST', '/files', pipe.readable, { 'Content-Type': `multipart/form-data; boundary=${b}` });
        await meter.remember(f.id);
        return send(200, { id: f.id, status: f.status });
      }
      if (req.method === 'GET' && p[0] === 'files') {
        const f = await ss(env, 'GET', `/files/${id}`);
        if (f.status === 'rejected') await meter.forget(id);
        return send(200, { id, status: f.status, seconds: f.duration_sec ?? null, error: f.error?.message });
      }
      if (req.method === 'POST' && p[0] === 'translations') {
        const { file, hint, use } = await readJson(req);
        const [model, rate] = use === 'timing' ? [TIMER, RATE.timer] : use === 'second' ? [SECOND, RATE.second] : [SLR, RATE.slr];
        if (!ID.test(file || '')) throw new Refuse(400, 'bad_id', 'Bad request.');
        const f = await ss(env, 'GET', `/files/${file}`);
        const sec = f.duration_sec;
        if (!(sec > 0) || sec > MAX_SECONDS) { await meter.forget(file); throw new Refuse(413, 'too_long', 'The video is longer than 90 seconds. Sign a shorter part.'); }
        if (!(await meter.charge(ip, sec * rate))) { await meter.forget(file); throw new Refuse(429, 'day_limit', 'Today\'s live limit is used up.'); }
        const q = json({ model, input: { file_id: file }, ...(hint ? { hint: String(hint).slice(0, 300) } : {}) });
        const t = await ss(env, 'POST', '/sign/translations', q.body, q.headers);
        return send(202, { id: t.id, status: t.status });
      }
      if (req.method === 'GET' && p[0] === 'translations') {
        const t = await ss(env, 'GET', `/sign/translations/${id}`);
        const file = url.searchParams.get('file');
        const done = ['completed', 'failed', 'canceled'].includes(t.status);
        let deleted = false;
        if (done && file && ID.test(file)) deleted = await meter.forget(file);
        return send(200, { id, status: t.status, model: t.model, confidence: t.confidence, deleted, segments: (t.segments || []).map(({ start, end, text }) => ({ start, end, text })), error: t.error?.message });
      }
      if (req.method === 'POST' && p[0] === 'generations') {
        const { text } = await readJson(req); const s = String(text || '').trim();
        if (!s || s.length > 400) throw new Refuse(400, 'too_long', 'Keep one line under 400 characters.');
        if (!(await meter.charge(ip, Math.max(2, s.length / 12) * RATE.slg))) throw new Refuse(429, 'day_limit', 'Today\'s live limit is used up.');
        const q = json({ model: SLG, avatar: AVATAR, input: { text: s } });
        const g = await ss(env, 'POST', '/sign/generations', q.body, q.headers);
        return send(202, { id: g.id, status: g.status });
      }
      if (req.method === 'GET' && p[0] === 'generations') {
        const g = await ss(env, 'GET', `/sign/generations/${id}`);
        return send(200, { id, status: g.status, url: g.output?.url, error: g.error?.message });
      }
      throw new Refuse(404, 'not_found', 'Not found.');
    } catch (e) {
      if (e instanceof Refuse) return send(e.status, { error: { code: e.code, message: e.message } });
      return send(500, { error: { code: 'relay_error', message: 'Something broke on our side. Try again.' } });
    }
  },
};

export class Meter extends DurableObject {
  day() { return new Date().toISOString().slice(0, 10); }
  async ipKey(ip) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|${this.day()}|${this.env.JUDGE_CODE}`)); return `ip:${this.day()}:${[...new Uint8Array(d)].slice(0, 8).join('.')}`; }
  async sums(ip) { const k = await this.ipKey(ip); const m = await this.ctx.storage.get([`d:${this.day()}`, 'all', k]); return { k, day: m.get(`d:${this.day()}`) || 0, all: m.get('all') || 0, mine: m.get(k) || 0 }; }
  fits(s, usd) { return s.day + usd <= Number(this.env.DAY_USD) && s.all + usd <= Number(this.env.ALL_USD) && s.mine + usd <= Number(this.env.IP_USD); }
  async room(ip) { return this.fits(await this.sums(ip), 0.02); }
  async charge(ip, usd) { const s = await this.sums(ip); if (!this.fits(s, usd)) return false; await this.ctx.storage.put({ [`d:${this.day()}`]: s.day + usd, all: s.all + usd, [s.k]: s.mine + usd }); return true; }
  // Any upload still here after 20 minutes is deleted by the alarm, even if the visitor closed the page.
  async remember(id) { await this.ctx.storage.put(`f:${id}`, Date.now() + 20 * 60e3); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 21 * 60e3); }
  async forget(id) {
    if (!(await this.ctx.storage.get(`f:${id}`))) return true;
    const r = await fetch(`${API}/files/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${this.env.SIGN_SPEAK_API_KEY}` } });
    if (r.ok || r.status === 404) { await this.ctx.storage.delete(`f:${id}`); return true; }
    return false;
  }
  async alarm() {
    const all = await this.ctx.storage.list({ prefix: 'f:' }); let left = 0;
    for (const [k, due] of all) { if (due <= Date.now()) { if (!(await this.forget(k.slice(2)))) left++; } else left++; }
    if (left) await this.ctx.storage.setAlarm(Date.now() + 10 * 60e3);
  }
}
