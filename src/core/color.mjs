// Colour logic: one seed hue in, a whole palette out. Works in OKLCH, where equal lightness looks equally light.
//
//   1. Light turns warm, shadow turns cool: highlights lean toward yellow (100°), shadows toward blue-violet (275°).
//   2. Colour is strongest in the middle of the ramp and quiet at both ends, so text always has a calm place to sit.
//   3. Flat card colours share one lightness and differ only in hue, so one ink reads on all of them.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const arc = (from, to) => ((to - from + 540) % 360) - 180; // shortest way round the hue circle
const lean = (h, target, max) => h + clamp(arc(h, target), -max, max);

function linear(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

// OKLCH -> [r, g, b]. A colour the screen cannot show keeps its lightness and hue and gives up strength.
export function rgb([L, C, H]) {
  let c = linear(L, C, H);
  if (c.some((v) => v < -1e-4 || v > 1.0001)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 14; i++) { const mid = (lo + hi) / 2; if (linear(L, mid, H).some((v) => v < -1e-4 || v > 1.0001)) hi = mid; else lo = mid; }
    c = linear(L, lo, H);
  }
  return c.map((v) => { v = clamp(v); return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)); });
}
export const hex = (lch) => '#' + rgb(lch).map((v) => v.toString(16).padStart(2, '0')).join('');

// Walk through colour stops; the hue takes the short way round.
export function mix(stops, t) {
  const p = clamp(t) * (stops.length - 1), i = Math.min(Math.floor(p), stops.length - 2), f = p - i, [a, b] = [stops[i], stops[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + arc(a[2], b[2]) * f];
}

// WCAG contrast between two hex colours.
export function contrast(a, b) {
  const lum = (h) => { const [r, g, bl] = h.match(/\w\w/g).map((x) => { const v = parseInt(x, 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// seed: a hue, 0 to 360. spread: how far the flat card colours step away from it.
export function palette(seed, spread = 42) {
  const warm = (d) => lean(seed, 100, d), cool = (d) => lean(seed, 275, d);
  const ramp = { paper: [0.955, 0.022, warm(50)], light: [0.87, 0.1, warm(42)], mid: [0.7, 0.2, seed], deep: [0.42, 0.17, cool(38)], ground: [0.2, 0.065, cool(52)] };
  return { ramp, ...Object.fromEntries(Object.entries(ramp).map(([key, v]) => [key, hex(v)])),
    flats: [0, spread, -spread].map((d) => ({ base: hex([0.83, 0.15, seed + d]), body: hex([0.74, 0.17, seed + d]) })) };
}
