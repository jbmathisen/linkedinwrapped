// Sprayed colour that bleeds: each blob has one dense side and dissolves into the paper on the other.
// Blobs sit on one long strip behind the whole deck, so a shape that leaves one card arrives on the next.
import { W, H, clamp, rng, once } from '../core/util.mjs';
import { png } from '../core/png.mjs';

const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// blobs: [{ x, y, r, angle, colors: [dense, middle, thin] }] in slide pixels, x counted from the first card.
export function bleed(blobs, { n, paper, grain = 0.16 }) {
  const S = 2, base = lin(paper), noise = rng(n * 97 + 5), x0 = (n - 1) * W;
  const list = blobs.filter((b) => b.x + b.r * 2.1 > x0 && b.x - b.r * 2.1 < x0 + W)
    .map((b) => ({ ...b, c: b.colors.map(lin), cos: Math.cos((b.angle * Math.PI) / 180), sin: Math.sin((b.angle * Math.PI) / 180) }));
  return once(['bleed', list, n, paper, grain], () => `<img class="bg" src="${png(W / S, H / S, (px, py) => {
    const X = x0 + px * S, Y = py * S, g = noise() + noise() - 1;
    let out = base;
    for (const b of list) {
      const dx = X - b.x + 70 * Math.sin(Y / 190 + b.x), dy = Y - b.y + 60 * Math.sin(X / 230 + b.y);
      const u = (dx * b.cos + dy * b.sin) / b.r, v = (-dx * b.sin + dy * b.cos) / b.r; // u points where the colour bleeds
      const d = Math.hypot(u > 0 ? u * 0.56 : u, v * (u > 0 ? 1 - 0.18 * Math.min(u, 1) : 1));
      const soft = 0.07 + 0.8 * smooth(-0.9, 0.9, u);
      const a = clamp(1 - smooth(1 - soft, 1.02, d) + g * grain * (d < 1 ? 1 : 0) * (0.35 + smooth(-0.6, 1, u)));
      if (a <= 0) continue;
      const t = clamp((u + 0.95) / 2.1 + g * grain * 0.7) * 2, i = t < 1 ? 0 : 1, f = t - i;
      out = out.map((o, k) => o + (b.c[i][k] + (b.c[i + 1][k] - b.c[i][k]) * f - o) * a);
    }
    return out.map((o) => Math.round(255 * clamp(o * (1 + g * 0.05)) ** (1 / 2.2)));
  })}">`);
}
