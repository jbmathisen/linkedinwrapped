// Small, dependency-free helpers shared by every element and theme.

export const W = 1080; // LinkedIn carousel slide, 4:5
export const H = 1350;

// Escape anything that came from the user's data before it goes into HTML.
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Missing numbers (a field the export did not have) print as a dash instead of NaN.
export const num = (n) => (n === null || n === undefined || n === '' || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('en-US'));

// 214380 -> "214k", 1840 -> "1.8k"
export const k = (n) => {
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'm';
  if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k';
  return String(n);
};

// Font size for a big number: the given size, or smaller when the number is too long for maxW pixels.
// Widths are in em for the heavy display faces (digits about .66, commas and points about .32).
export const fitSize = (text, size, maxW) => {
  const em = [...String(text)].reduce((w, c) => w + (/[.,]/.test(c) ? 0.32 : 0.66), 0);
  return Math.min(size, Math.floor(maxW / em));
};

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Deterministic random, so renders are identical between runs.
export function rng(seed = 7) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a color from a list of stops: ramp(['#fff', '#000'], 0.5)
export function ramp(stops, t) {
  t = clamp(t);
  const p = t * (stops.length - 1), i = Math.min(Math.floor(p), stops.length - 2), f = p - i;
  const a = hex(stops[i]), b = hex(stops[i + 1]);
  return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * f).toString(16).padStart(2, '0')).join('');
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// Film-grain texture as an inline SVG data URI.
export function grainUri({ opacity = 0.5, freq = 0.85, size = 260 } = {}) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${opacity} 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`;
  // Single-quoted and with inner quotes encoded, so it is safe inside an inline style="" attribute.
  return `url('data:image/svg+xml;utf8,${svg.replace(/#/g, '%23').replace(/'/g, '%27')}')`;
}

// Google Fonts <link> for a list of family specs, e.g. ['Inter Tight:wght@400;900'].
export const googleFonts = (families) =>
  `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?${families
    .map((f) => 'family=' + f.replace(/ /g, '+'))
    .join('&')}&display=block" rel="stylesheet">`;

// Largest size at which a title fits in `lines` lines. em(char) -> that character's width in em.
export function fitLines(text, { lines = 3, max, min = 72, width, em }) {
  const words = String(text ?? '').split(/\s+/).map((w) => [...w].reduce((s, c) => s + em(c), 0)), space = em(' ');
  for (let size = max; size > min; size -= 2) {
    let n = 1, x = 0;
    for (const w of words) { if (x && x + space + w > width / size) { n++; x = w; } else x += (x ? space : 0) + w; }
    if (n <= lines && Math.max(...words) <= width / size) return size;
  }
  return min;
}

// Painting a picture takes a moment, so the last few hundred are kept: the same request gives the same picture at once.
const kept = new Map();
export function once(key, make) {
  const k = JSON.stringify(key), v = kept.get(k) ?? make();
  kept.delete(k); kept.set(k, v);
  if (kept.size > 200) kept.delete(kept.keys().next().value);
  return v;
}
