// A small PNG writer and reader, so decks need no image library and no script in the page.
import { deflateSync, inflateSync } from 'node:zlib';

const CRC = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4);
  return out;
}
// pixel(x, y) -> [r, g, b]. Returns a data URI.
export function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const o = y * (w * 3 + 1); raw[o] = 1; // filter "sub": smooth gradients compress well
    let p = [0, 0, 0];
    for (let x = 0; x < w; x++) { const c = pixel(x, y); for (let i = 0; i < 3; i++) raw[o + 1 + x * 3 + i] = (c[i] - p[i]) & 255; p = c; }
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

// Reads the 8-bit RGB or RGBA pictures a browser screenshot gives. at(x, y) -> [r, g, b]
export function readPng(buf) {
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), n = { 2: 3, 6: 4 }[buf[25]], data = [];
  if (buf[24] !== 8 || !n || buf[28]) throw new Error('Unsupported PNG.');
  for (let p = 8; p < buf.length;) { const len = buf.readUInt32BE(p); if (buf.toString('latin1', p + 4, p + 8) === 'IDAT') data.push(buf.subarray(p + 8, p + 8 + len)); p += len + 12; }
  const raw = inflateSync(Buffer.concat(data)), row = w * n, out = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const type = raw[y * (row + 1)], o = y * row;
    for (let x = 0; x < row; x++) {
      const a = x >= n ? out[o + x - n] : 0, b = y ? out[o + x - row] : 0, c = x >= n && y ? out[o + x - row - n] : 0, p = a + b - c;
      const guess = [0, a, b, (a + b) >> 1, Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c][type];
      out[o + x] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  return { w, h, at: (x, y) => { const i = y * row + x * n; return [out[i], out[i + 1], out[i + 2]]; } };
}
