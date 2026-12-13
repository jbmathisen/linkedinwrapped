// Pictures made of one-bit dots, drawn from numbers instead of photos. Same grammar as the dithered artwork.
import { W, H, clamp } from '../core/util.mjs';
import { png } from '../core/png.mjs';

const BAYER = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// tone(x, y) in slide pixels -> 0 (dark) to 1 (light). Each dot is 4 slide pixels.
// top: leave out everything above it, for a picture that only fills the lower part of a card.
export function dither(tone, { dark, light, dot = 4, top = 0 }) {
  const w = Math.ceil(W / dot), h = Math.ceil((H - top) / dot), [d, l] = [rgb(dark), rgb(light)];
  const bits = Array.from({ length: w * h }, (_, i) => tone((i % w + 0.5) * dot, top + (Math.floor(i / w) + 0.5) * dot) > (BAYER[Math.floor(i / w) % 8][i % w % 8] + 0.5) / 64);
  return `<img class="bg" src="${png(W, H - top, (x, y) => (bits[Math.floor(y / dot) * w + Math.floor(x / dot)] ? l : d))}">`;
}

// One ball per thing counted, lit from the upper left, filling everything below `top`.
export function balls(n, top, ground) {
  let cols = 1, r = 0;
  for (let c = 1; c <= n; c++) { const cell = Math.min(W / c, (H - top) / Math.ceil(n / c)); if (cell > r) { r = cell; cols = c; } }
  const cell = r, rows = Math.ceil(n / cols), x0 = (W - cols * cell) / 2, y0 = H - rows * cell, R = cell * 0.46;
  return (x, y) => {
    const c = Math.floor((x - x0) / cell), q = Math.floor((y - y0) / cell);
    if (y < y0 || c < 0 || c >= cols || q * cols + c >= n) return ground;
    const dx = (x - x0 - (c + 0.5) * cell) / R, dy = (y - y0 - (q + 0.5) * cell) / R, z2 = 1 - dx * dx - dy * dy;
    return z2 < 0 ? ground : clamp((-0.55 * dx - 0.6 * dy + 0.58 * Math.sqrt(z2)) ** 1.15 || 0, 0.03, 0.97);
  };
}

// One column per value; bright at the top edge, dissolving toward the bottom.
export function pillars(values, top, ground) {
  const max = Math.max(...values, 1), step = W / values.length;
  return (x, y) => {
    const v = values[Math.min(values.length - 1, Math.floor(x / step))], edge = H - 30 - (H - top - 30) * (v / max);
    if (y < edge) return ground;
    const t = clamp((y - edge) / Math.max(H - edge, 1));
    return ground < 0.5 ? 1 - t * 0.95 : t * 0.95;
  };
}
