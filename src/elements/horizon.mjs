// The horizon: one edge, crisp on top and dissolving below, drawn from the year's own numbers.
import { W, H, clamp, once } from '../core/util.mjs';
import { mix, rgb } from '../core/color.mjs';
import { png } from '../core/png.mjs';

// Weekly counts -> a smooth height from 0 to 1 at any point u (0 to 1) of the year.
export function yearLine(weekly = []) {
  const v = weekly.some(Boolean) ? weekly : Array.from({ length: 52 }, (_, i) => 1 + Math.sin(i / 5) + 0.5 * Math.sin(i / 2.3));
  const at = (u) => { const c = u * (v.length - 1); let s = 0, n = 0; v.forEach((x, i) => { const g = Math.exp(-((i - c) ** 2) / 2.2); s += x * g; n += g; }); return s / n; };
  const all = Array.from({ length: 200 }, (_, i) => at(i / 199)), lo = Math.min(...all), hi = Math.max(...all);
  return (u) => (at(clamp(u)) - lo) / (hi - lo || 1);
}

// edge(x) -> y. stops: colours from the edge downward. end: where the last colour is reached.
export function horizon({ edge, stops, end = 1225, thin = 0.16, step, id }) {
  const S = 2, w = W / S, h = H / S, lut = Array.from({ length: 1024 }, (_, i) => rgb(mix(stops, (i / 1023) ** 0.85)));
  const top = Array.from({ length: w }, (_, x) => edge(x * S + S / 2));
  // Light comes from the left: the colour falls off slowly where the edge climbs and fast where it drops, so it folds.
  const reach = top.map((y, x) => { const lean = step ? 0 : (edge(x * S - 30) - edge(x * S + 30)) / 60; return (end - y) * (thin + (1 - thin) * (0.5 + 0.5 * Math.tanh(0.5 + 2.2 * lean))); });
  const src = once(['horizon', top, reach, stops], () => png(w, h, (x, y) => lut[Math.round(clamp((y * S - top[x]) / reach[x]) * 1023)]));
  return `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="${id}"><path d="${shape(edge, step)}"/></clipPath></defs><image href="${src}" width="${W}" height="${H}" preserveAspectRatio="none" clip-path="url(#${id})"/></svg>`;
}
// Grain that lightens as much as it darkens, so it never shifts the palette.
export const evenGrain = (opacity) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='2.6 0 0 0 -.8 2.6 0 0 0 -.8 2.6 0 0 0 -.8 0 0 0 0 1'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return `<div class="fill" style="background-image:url('data:image/svg+xml;utf8,${svg.replace(/%/g, '%25').replace(/#/g, '%23').replace(/'/g, '%27')}');mix-blend-mode:overlay;opacity:${opacity};pointer-events:none"></div>`;
};
export const flatHorizon = (edge, color) => `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${shape(edge)}" fill="${color}"/></svg>`;

function shape(edge, step) {
  const pts = step ? Array.from({ length: Math.round(W / step) }, (_, i) => `L${(i * step).toFixed(1)} ${edge((i + 0.5) * step).toFixed(1)}H${((i + 1) * step).toFixed(1)}`).join('')
    : Array.from({ length: 136 }, (_, i) => `L${i * 8} ${edge(i * 8).toFixed(1)}`).join('');
  return `M0 ${H}${pts}V${H}Z`;
}
