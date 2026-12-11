// Data marks. Each returns an HTML or SVG fragment; positions are in slide pixels (1080 x 1350).
import { W, H, rng, ramp, num } from '../core/util.mjs';

export const svg = (inner, extra = '') => `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${extra}>${inner}</svg>`;

// Vertical bars, one per value. Peak gets its own color.
export function bars(values, { x, y, w, h, color = '#111', peak = color, glow, min = 4, barRatio = 0.65 }) {
  const max = Math.max(...values, 1), step = w / values.length, bw = step * barRatio;
  return `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px">${values
    .map((v, i) => {
      const isP = v === max, hh = Math.max(min, Math.round((v / max) * h));
      const shadow = glow ? `;box-shadow:0 0 ${isP ? 30 : 10}px ${isP ? peak : glow}` : '';
      return `<div style="position:absolute;bottom:0;left:${(i * step).toFixed(1)}px;width:${bw.toFixed(1)}px;height:${hh}px;background:${isP ? peak : color}${shadow}"></div>`;
    })
    .join('')}</div>`;
}

// Diagonal bars as clip shapes (use with layers.imageClip). Length follows the values.
export const diagonalBarShapes = (values, { x0 = -200, y0 = 980, dx = 36, dy = -4, unit = 210, base = 60, width = 22, angle = -38 } = {}) =>
  values.map((v, i) => {
    const x = x0 + i * dx, y = y0 + i * dy;
    return `<rect x="${x}" y="${y}" width="${width}" height="${base + v * unit}" transform="rotate(${angle} ${x} ${y})"/>`;
  }).join('');

// Spokes around a circle, one per value (sqrt scale). Returns { svg, peak: {x, y, i} }.
export function radial(values, { cx, cy, r0 = 150, len = 290, ink, accent, guide = true }) {
  const max = Math.max(...values, 1), peakI = values.indexOf(max);
  let out = guide ? `<circle cx="${cx}" cy="${cy}" r="${r0 - 8}" fill="none" stroke="${ink}" stroke-width=".8" stroke-dasharray="2 5"/>` : '';
  values.forEach((v, i) => {
    const a = (i / values.length) * Math.PI * 2 - Math.PI / 2, l = 10 + Math.sqrt(v / max) * len, isP = i === peakI;
    const [x1, y1, x2, y2] = [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * (r0 + l), cy + Math.sin(a) * (r0 + l)].map((n) => n.toFixed(1));
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isP ? accent : ink}" stroke-width="${isP ? 5 : 2}" stroke-linecap="round"/>`;
    if (v) out += `<circle cx="${x2}" cy="${y2}" r="${isP ? 9 : 3}" fill="${isP ? accent : ink}"/>`;
  });
  const a = (peakI / values.length) * Math.PI * 2 - Math.PI / 2;
  return { svg: out, peak: { i: peakI, x: cx + Math.cos(a) * (r0 + len + 10), y: cy + Math.sin(a) * (r0 + len + 10) } };
}

// One mark per day in two half-year bands: a stroke when active, a dot when quiet.
export function dayStrokes(days, { x = 70, y = 560, ink, accent, mute, seed = 11 }) {
  const r = rng(seed), cw = 17.2 * 2.1, ch = 46;
  return days.map((c, i) => {
    const wk = Math.floor(i / 7), d = i % 7;
    const px = x + (wk % 26) * cw + d * 4.6, py = y + Math.floor(wk / 26) * 330 + d * ch;
    if (!c) return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="1.6" fill="${mute}" opacity=".5"/>`;
    const l = 18 + c * 12, a = ((-60 + (r() - 0.5) * 30) * Math.PI) / 180;
    return `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${(px + Math.cos(a) * l).toFixed(1)}" y2="${(py + Math.sin(a) * l).toFixed(1)}" stroke="${accent}" stroke-width="${1.4 + c * 0.6}" stroke-linecap="round"/>`;
  }).join('');
}

// Sunflower spiral of n dots, colored from a list.
export const spiral = (n, { cx, cy, spacing = 15, colors, seed = 11, size = [3.5, 6.5] }) => {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = i * 2.39996, rad = spacing * Math.sqrt(i);
    return `<circle cx="${(cx + Math.cos(a) * rad).toFixed(1)}" cy="${(cy + Math.sin(a) * rad).toFixed(1)}" r="${(size[0] + r() * (size[1] - size[0])).toFixed(1)}" fill="${colors[Math.floor(r() * colors.length)]}" opacity=".85"/>`;
  }).join('');
};

// Tally marks in groups of five.
export function tally(n, { x, y, color, seed = 2 }) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), j = i % 5, px = x + g * 46 + j * 8;
    out += j === 4
      ? `<line x1="${px - 34}" y1="${y + 34}" x2="${px + 2}" y2="${y + 4}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`
      : `<line x1="${px}" y1="${y + 2}" x2="${(px + (r() - 0.5) * 3).toFixed(1)}" y2="${y + 38}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`;
  }
  return out;
}

// Year line with month ticks and pinned events. events: [{ when: 'Mar 2026', what }]
export function yearLine(events, { x = 90, y = 420, w = 900, ink, accent, mute, font }) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mx = (m) => x + (m / 11) * w;
  let out = `<path d="M${x} ${y} ${months.map((_, i) => `L${mx(i).toFixed(0)} ${(y + Math.sin(i * 1.7) * 6).toFixed(0)}`).join(' ')}" fill="none" stroke="${ink}" stroke-width="1.6"/>`;
  out += months.map((m, i) => `<text x="${mx(i)}" y="${y + 40}" text-anchor="middle" font-family="${font}" font-size="14" fill="${mute}">${m.toUpperCase()}</text>`).join('');
  const pins = events.map((e, i) => ({ ...e, i, m: Math.max(0, months.indexOf(String(e.when).slice(0, 3))) }));
  out += pins.map((p) => `<circle cx="${mx(p.m)}" cy="${y}" r="9" fill="${accent}"/><line x1="${mx(p.m)}" y1="${y - 12}" x2="${mx(p.m)}" y2="${y - 90 - p.i * 50}" stroke="${accent}" stroke-width="1"/>`).join('');
  return { svg: out, pins: pins.map((p) => ({ ...p, x: mx(p.m), y: y - 120 - p.i * 50 })) };
}

// Grid of square tiles, one per value, color picked from a palette by value.
export const quilt = (values, { x, y, cols = 8, cell = 115, gap = 4, fill }) =>
  `<div style="position:absolute;left:${x}px;top:${y}px">${values
    .map((v, i) => `<div style="position:absolute;left:${(i % cols) * (cell + gap)}px;top:${Math.floor(i / cols) * (cell + gap)}px;width:${cell}px;height:${cell}px;${fill(v, i)}"></div>`)
    .join('')}</div>`;

// Heat grid: rows x cols matrix of values colored along a ramp.
// matrix[row][col]; returns an SVG fragment.
export function heatGrid(matrix, { x, y, cell, gap = 3, stops, radius = 3, highlight, highlightColor, empty }) {
  const flat = matrix.flat(), max = Math.max(...flat, 1);
  let out = '';
  matrix.forEach((row, ri) => row.forEach((v, ci) => {
    const fill = v === 0 && empty ? empty : ramp(stops, Math.sqrt(v / max));
    const px = x + ci * (cell + gap), py = y + ri * (cell + gap);
    out += `<rect x="${px}" y="${py}" width="${cell}" height="${cell}" rx="${radius}" fill="${fill}"/>`;
    if (highlight?.(v, ri, ci)) out += `<rect x="${px - 3}" y="${py - 3}" width="${cell + 6}" height="${cell + 6}" rx="${radius + 2}" fill="none" stroke="${highlightColor}" stroke-width="3"/>`;
  }));
  return out;
}

// Calendar layout: days -> 7 rows x weeks columns.
export const calendarMatrix = (days) => {
  const weeks = Math.ceil(days.length / 7);
  return Array.from({ length: 7 }, (_, d) => Array.from({ length: weeks }, (_, w) => days[w * 7 + d] ?? 0));
};

// Legend strip for a ramp.
export const rampLegend = (stops, { x, y, w = 220, h = 14, ink, font, lo = 'less', hi = 'more' }) => {
  const n = 5, cw = w / n;
  return Array.from({ length: n }, (_, i) => `<rect x="${x + i * cw}" y="${y}" width="${cw - 3}" height="${h}" rx="2" fill="${ramp(stops, i / (n - 1))}"/>`).join('') +
    `<text x="${x - 10}" y="${y + h - 2}" text-anchor="end" font-family="${font}" font-size="15" fill="${ink}">${lo}</text>` +
    `<text x="${x + w + 8}" y="${y + h - 2}" font-family="${font}" font-size="15" fill="${ink}">${hi}</text>`;
};

export { num };
