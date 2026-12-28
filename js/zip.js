// Minimal ZIP writer (stored, no compression). Video is already compressed.
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export function makeZip(files, date = new Date()) {
  const enc = new TextEncoder();
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const parts = []; const central = []; let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const head = new DataView(new ArrayBuffer(26));
    head.setUint16(0, 20, true); head.setUint16(2, 0x0800, true); head.setUint16(4, 0, true);
    head.setUint16(6, time, true); head.setUint16(8, day, true); head.setUint32(10, crc, true);
    head.setUint32(14, data.length, true); head.setUint32(18, data.length, true);
    head.setUint16(22, name.length, true); head.setUint16(24, 0, true);
    const h = new Uint8Array(head.buffer);
    parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), h, name, data);
    const c = new Uint8Array(46 + name.length); const cv = new DataView(c.buffer);
    c.set([0x50, 0x4b, 1, 2]); cv.setUint16(4, 20, true); c.set(h, 6); cv.setUint32(42, offset, true); c.set(name, 46);
    central.push(c); offset += 30 + name.length + data.length;
  }
  const size = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

export async function sha256(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
