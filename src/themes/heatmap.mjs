// Body heat: your year as a thermal reading. Photos and data are both grayscale "heat" recolored
// through an SVG gradient map, so any palette works. Big type melts through a heat-shimmer filter.
import { esc, num, k, W, H, ramp } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { box } from '../elements/type.mjs';
import { calendarMatrix } from '../elements/charts.mjs';

const COND = "'Big Shoulders Display'", MONO = "'JetBrains Mono', monospace", SERIF = "'Instrument Serif', serif";
const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

// --- filters ----------------------------------------------------------------------------------
const table = (stops, c) => Array.from({ length: 24 }, (_, i) => ramp(stops, i / 23))
  .map((h) => (parseInt(h.slice(1 + 2 * c, 3 + 2 * c), 16) / 255).toFixed(3)).join(' ');
const gradientMap = (stops) => `<feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"/>
  <feComponentTransfer><feFuncR type="table" tableValues="${table(stops, 0)}"/><feFuncG type="table" tableValues="${table(stops, 1)}"/><feFuncB type="table" tableValues="${table(stops, 2)}"/></feComponentTransfer>`;
const full = `filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB"`;

// Ids are prefixed per slide: filters inside a hidden slide can't be referenced from another one.
const defs = (t, p) => `<defs>
  <filter id="${p}gm" ${full}>${gradientMap(t.stops)}</filter>
  <filter id="${p}field" ${full}><feGaussianBlur stdDeviation="30"/>${gradientMap(t.stops)}</filter>
  <filter id="${p}band" ${full}><feGaussianBlur stdDeviation="13 7"/>${gradientMap(t.stops)}</filter>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<filter id="${p}melt${i}" x="-5%" y="-40%" width="110%" height="180%"><feTurbulence type="turbulence" baseFrequency="0.002 ${(0.018 + i * 0.006).toFixed(3)}" numOctaves="2" seed="${4 + i}"/><feDisplacementMap in="SourceGraphic" scale="${4 + i * 13}" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')}
  <filter id="${p}glow" ${full}><feGaussianBlur stdDeviation="12"/></filter>
  <linearGradient id="${p}scale" x1="0" y1="1" x2="0" y2="0">${t.stops.map((c, i) => `<stop offset="${i / (t.stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>
</defs>`;

// --- pieces -----------------------------------------------------------------------------------
const svg = (inner, style = '') => `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="${style}">${inner}</svg>`;
const crowd = (p, transform = '') => `<g transform="${transform}"><image href="${bg('thermal.crowd')}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" filter="url(#${p}gm)"/></g>`;
const gray = (v, max) => { const g = Math.round(255 * Math.pow(v / max, 0.75)); return `rgb(${g},${g},${g})`; };

// Grayscale cells, blurred and recolored: data that reads as heat, not as a chart.
function heat(matrix, p, { x, y, w, h, filter = 'field', pad = 60 }) {
  const rows = matrix.length, cols = matrix[0].length, max = Math.max(...matrix.flat(), 1), cw = w / cols, ch = h / rows;
  return `<g filter="url(#${p}${filter})"><rect x="${x - pad}" y="${y - pad}" width="${w + pad * 2}" height="${h + pad * 2}" fill="#000"/>${matrix.map((r, ri) => r.map((v, ci) =>
    `<rect x="${(x + ci * cw).toFixed(1)}" y="${(y + ri * ch).toFixed(1)}" width="${(cw + 0.6).toFixed(1)}" height="${(ch + 0.6).toFixed(1)}" fill="${gray(v, max)}"/>`).join('')).join('')}</g>`;
}

const melt = (text, p, { x, y, size, fill, level = 2, fit, anchor = 'start', rotate, opacity = 1, stroke }) =>
  `<text x="${x}" y="${y}" font-family="${COND}" font-weight="900" font-size="${size}" ${fit ? `textLength="${fit}" lengthAdjust="spacingAndGlyphs"` : ''} text-anchor="${anchor}"
    fill="${stroke ? 'none' : fill}" ${stroke ? `stroke="${fill}" stroke-width="${stroke}"` : ''} opacity="${opacity}" filter="url(#${p}melt${level})" ${rotate ? `transform="rotate(${rotate} ${x} ${y})"` : ''}>${text}</text>`;

const mono = (text, x, y, fill, { size = 15, anchor = 'start', opacity = 1 } = {}) =>
  `<text x="${x}" y="${y}" font-family="JetBrains Mono" font-size="${size}" fill="${fill}" text-anchor="${anchor}" opacity="${opacity}" letter-spacing=".04em">${text}</text>`;

// Viewfinder brackets with a readout.
const target = (x, y, w, h, c, label, sub = '', chip = '#000') => {
  const l = 22, s = `stroke="${c}" stroke-width="3" fill="none"`;
  return `<path d="M${x} ${y + l}V${y}H${x + l}M${x + w - l} ${y}H${x + w}V${y + l}M${x + w} ${y + h - l}V${y + h}H${x + w - l}M${x + l} ${y + h}H${x}V${y + h - l}" ${s}/>` +
    `<rect x="${x}" y="${y - 62}" width="${String(label).length * 23 + 20}" height="56" fill="${chip}"/><text x="${x + 10}" y="${y - 16}" font-family="${COND}" font-weight="900" font-size="46" fill="${c}">${label}</text>` +
    (sub ? `<rect x="${x}" y="${y + h + 6}" width="${sub.length * 10 + 16}" height="26" fill="${chip}"/>` + mono(sub, x + 8, y + h + 25, c, { size: 15 }) : '');
};

// Thermometer-style scale bar.
const scaleBar = (p, t, { x = 1018, y = 300, h = 620, top = 'HOT', bottom = 'COLD', ticks = [] }) =>
  `<rect x="${x}" y="${y}" width="14" height="${h}" fill="url(#${p}scale)" stroke="${t.ink}" stroke-width="1"/>` +
  mono(top, x + 7, y - 14, t.ink, { size: 13, anchor: 'middle' }) + mono(bottom, x + 7, y + h + 26, t.ink, { size: 13, anchor: 'middle' }) +
  ticks.map(([f, lab]) => `<line x1="${x - 10}" x2="${x}" y1="${y + h - f * h}" y2="${y + h - f * h}" stroke="${t.ink}"/>` + mono(lab, x - 16, y + h - f * h + 5, t.ink, { size: 13, anchor: 'end' })).join('');

// The line that explains a slide: big enough to read on a phone.
const small = (text) => (text ? `<div style="font-family:${MONO};font-style:normal;font-size:33px;line-height:1.4;letter-spacing:0;margin-top:24px">${esc(text)}</div>` : '');

const finish = (t) => `<div class="fill" style="background:repeating-linear-gradient(0deg, ${t.scan} 0 1px, transparent 1px 4px)"></div>` +
  L.grain({ opacity: 0.32, blend: t.dark ? 'overlay' : 'multiply' });

const foot = (sc, t, label) => box(`LINKEDIN WRAPPED&nbsp;&nbsp;/&nbsp;&nbsp;FIG.${String(sc.n).padStart(2, '0')}&nbsp;&nbsp;${label}`, { x: 40, bottom: 34, family: MONO, size: 14, color: t.ink, ls: '.06em', style: `background:${t.stops[0]};padding:4px 8px` }) +
  box(`${String(sc.n).padStart(2, '0')}—${String(sc.count).padStart(2, '0')}`, { right: 40, bottom: 34, family: MONO, size: 14, color: t.ink, style: `background:${t.stops[0]};padding:4px 8px` });

// --- abstract moves ---------------------------------------------------------------------------
const img = (id) => `<image href="${bg(id)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice"/>`;

// The crowd seen only through letterforms.
const crowdInText = (p, lines, { size, fit, x = 30, ys, transform }) =>
  `<clipPath id="${p}txt">${lines.map((l, i) => `<text x="${x}" y="${ys[i]}" font-family="${COND}" font-weight="900" font-size="${size}" textLength="${fit}" lengthAdjust="spacingAndGlyphs">${l}</text>`).join('')}</clipPath>
   <g clip-path="url(#${p}txt)"><g filter="url(#${p}gm)"><rect width="${W}" height="${H}" fill="#000"/><g transform="${transform}">${img('thermal.crowd')}</g></g></g>`;

// Data deforms the photo: one slice per week, the crowd stands taller where reach was higher.
function crowdBars(p, values, { src = 'thermal.crowd', lo = 0.45, hi = 1.4 } = {}) {
  const n = values.length, w = W / n, max = Math.max(...values, 1);
  return `<g filter="url(#${p}gm)">` + values.map((v, i) => {
    const s = lo + Math.pow(v / max, 0.8) * (hi - lo);
    return `<clipPath id="${p}sl${i}"><rect x="${(i * w).toFixed(2)}" y="0" width="${(w + 0.6).toFixed(2)}" height="${H}"/></clipPath>
      <g clip-path="url(#${p}sl${i})"><g transform="translate(0 ${H}) scale(1 ${s.toFixed(3)}) translate(0 ${-H})">${img(src)}</g></g>`;
  }).join('') + '</g>';
}

// Heat as typography: glyph density, size and color follow the value.
function asciiHeat(m, t, { x, y, w, h, cols = 40, rows = 26 }) {
  const R = m.length, C = m[0].length, max = Math.max(...m.flat(), 1), glyphs = ' .·:;+=xX#%@';
  const at = (r, c) => {
    const r0 = Math.floor(r), c0 = Math.floor(c), r1 = Math.min(r0 + 1, R - 1), c1 = Math.min(c0 + 1, C - 1), fr = r - r0, fc = c - c0;
    return (m[r0][c0] * (1 - fc) + m[r0][c1] * fc) * (1 - fr) + (m[r1][c0] * (1 - fc) + m[r1][c1] * fc) * fr;
  };
  const cw = w / cols, ch = h / rows;
  let out = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = Math.pow(at((r / (rows - 1)) * (R - 1), (c / (cols - 1)) * (C - 1)) / max, 0.5);
    const g = glyphs[Math.round(v * (glyphs.length - 1))];
    if (g === ' ') continue;
    out += `<text x="${(x + c * cw).toFixed(1)}" y="${(y + r * ch).toFixed(1)}" font-family="JetBrains Mono" font-weight="${v > 0.6 ? 600 : 400}" font-size="${(20 + v * 30).toFixed(0)}" fill="${ramp(t.stops, 0.3 + 0.7 * v)}" text-anchor="middle">${g}</text>`;
  }
  return out;
}

// One heat line running through the whole carousel: each slide shows its own stretch of it.
function thread(p, t, sc, values, { y = 1190, amp = 170 } = {}) {
  if (!values?.length) return '';
  const total = sc.count * W, max = Math.max(...values), off = (sc.n - 1) * W;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (total - 120) + 60 - off, y - Math.pow(v / max, 0.7) * amp]);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2; d += ` C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`; }
  const pk = values.indexOf(max), [px, py] = pts[pk];
  return `<path d="${d}" fill="none" stroke="${t.hot}" stroke-width="22" filter="url(#${p}glow)" opacity=".85"/><path d="${d}" fill="none" stroke="${t.ink}" stroke-width="2.5"/>` +
    (px > 0 && px < W ? `<circle cx="${px}" cy="${py}" r="9" fill="${t.ink}"/>` + mono(`PEAK · WK${pk + 1} · ${num(max)}`, px + 16, py - 14, t.ink, { size: 14 }) : '') +
    (sc.n < sc.count ? mono('→', W - 34, y + 8, t.ink, { size: 22 }) : '');
}

// --- theme ------------------------------------------------------------------------------------
export default {
  id: 'heatmap',
  name: 'Body heat',
  fonts: ['Big Shoulders Display:wght@700;900', 'JetBrains Mono:wght@400;600', 'Instrument Serif:ital@0;1'],
  deck: ['cover', 'reach', 'rhythm', 'topPost', 'closing'],
  tokens: {},
  variants: {
    // Ultraviolet to acid: violet, hot pink, chartreuse as the hottest point.
    ultra: { dark: true, stops: ['#0B0614', '#3A0E6B', '#9B3CFF', '#FF7AD9', '#EDFF7A'], ink: '#EDFF7A', hot: '#FF7AD9', scan: 'rgba(0,0,0,.28)', blend: 'difference' },
    // Bioluminescent sea: cold navy to electric blue to mint glow.
    noctiluca: { dark: true, stops: ['#03040C', '#0E1A4A', '#1F5BFF', '#6CF2D6', '#F2FFF8'], ink: '#F2FFF8', hot: '#6CF2D6', scan: 'rgba(0,0,0,.28)', blend: 'difference' },
    // Photo negative on paper: heat prints as ink, one signal-orange for the hottest data.
    negative: { dark: false, stops: ['#EEE8DC', '#CFC4E8', '#6E56CF', '#2A1A7A', '#0A0820'], ink: '#0A0820', hot: '#FF4F1F', scan: 'rgba(0,0,0,.045)', blend: 'multiply' },
  },
  css: (t) => `.slide { background: ${t.stops[0]}; color: ${t.ink}; font-family: ${MONO}; }`,

  scenes: {
    cover: (sc, { t, story }) => {
      const p = `s${sc.n}`;
      return svg(defs(t, p) + `<g opacity=".16" filter="url(#${p}gm)">${img('thermal.crowd')}</g>` +
          crowdInText(p, [String(story.year).slice(0, 2), String(story.year).slice(2)], { size: 530, fit: 1020, ys: [465, 875], transform: 'translate(-460 -1000) scale(1.85)' }) +
          thread(p, t, sc, story.weeklyImpressions)) +
        box(`<i>${esc(sc.title)}</i>${small(sc.kicker)}`, { x: 40, y: 915, w: 1000, family: SERIF, size: 92, lh: 0.98, ls: '-.015em', color: t.ink }) +
        foot(sc, t, esc(story.person?.name).toUpperCase()) + finish(t);
    },

    reach: (sc, { t, story }) => {
      const p = `s${sc.n}`;
      return svg(defs(t, p) + crowdBars(p, sc.weekly) + thread(p, t, sc, story.weeklyImpressions)) +
        svg(defs(t, p + 'b') + melt(num(sc.membersReached), p + 'b', { x: 24, y: 330, size: 330, fill: t.hot, level: 1, fit: 1030, opacity: 0.9 }) +
          melt(num(sc.membersReached), p + 'b', { x: 34, y: 322, size: 330, fill: t.ink, level: 2, fit: 1030 }), 'mix-blend-mode:' + t.blend) +
        box(`people felt your posts.<br>each column is one week: the crowd stands as tall as that week's reach.`, { x: 40, y: 360, w: 640, size: 18, lh: 1.5, upper: true, ls: '.02em' }) +
        foot(sc, t, `REACH · ${num(sc.impressions)} IMPRESSIONS`) + finish(t);
    },

    rhythm: (sc, { t, story }) => {
      const p = `s${sc.n}`, m = sc.hourWeek, max = Math.max(...m.flat());
      const d = m.findIndex((r) => r.includes(max)), h = m[d].indexOf(max), x0 = 110, y0 = 360, w = 900, hh = 700;
      const cx = x0 + (h / 23) * w, cy = y0 + (d / 6) * hh;
      return svg(defs(t, p) + `<g opacity=".55">${heat(m, p, { x: x0, y: y0, w, h: hh, pad: 200 })}</g>` + asciiHeat(m, t, { x: x0, y: y0 + 10, w, h: hh }) +
          DAYS.map((dd, i) => mono(dd, 40, y0 + (i / 6) * hh + 5, t.ink, { size: 14, opacity: 0.8 })).join('') +
          [0, 6, 12, 18, 23].map((x) => mono(String(x).padStart(2, '0') + 'h', x0 + (x / 23) * w, y0 + hh + 44, t.ink, { size: 13, anchor: 'middle', opacity: 0.8 })).join('') +
          `<circle cx="${cx}" cy="${cy}" r="38" fill="none" stroke="${t.hot}" stroke-width="3"/>` + mono(`← ${esc(sc.weekday).toUpperCase()} ${esc(sc.hour)}`, cx + 50, cy + 6, t.ink, { size: 18 }) +
          thread(p, t, sc, story.weeklyImpressions)) +
        svg(defs(t, p + 'b') + melt(`${esc(sc.weekday).toUpperCase()}S`, p + 'b', { x: 30, y: 250, size: 260, fill: t.ink, level: 2, fit: 1020 }), 'mix-blend-mode:' + t.blend) +
        foot(sc, t, 'RHYTHM · 7 DAYS × 24 HOURS') + finish(t);
    },

    topPost: (sc, { t, story }) => {
      const p = `s${sc.n}`;
      return svg(defs(t, p) + `<g filter="url(#${p}gm)"><g transform="translate(-160 -260) scale(1.3)">${img('thermal.crowd.sorted')}</g></g>` +
          target(110, 840, 150, 230, t.hot, num(sc.impressions), 'VIEWERS', t.stops[0]) + target(480, 930, 130, 200, t.ink, num(sc.reactions), 'REACTED', t.stops[0]) + target(820, 820, 140, 240, t.ink, num(sc.comments), 'REPLIED', t.stops[0]) +
          thread(p, t, sc, story.weeklyImpressions)) +
        box('“', { x: 30, y: -10, family: SERIF, size: 520, color: t.hot, lh: 1 }) +
        box(`<i>${esc(sc.hook)}</i>`, { x: 60, y: 250, w: 960, family: SERIF, size: 86, lh: 0.98, ls: '-.015em', color: t.ink }) +
        foot(sc, t, 'THE POST THAT MELTED THE FEED') + finish(t);
    },

    closing: (sc, { t, derived, story }) => {
      const p = `s${sc.n}`, title = esc(sc.title).toUpperCase();
      return svg(defs(t, p) + heat(calendarMatrix(derived.days), p, { x: 0, y: 660, w: W, h: 180, filter: 'band', pad: 40 }) +
          mono('JAN', 40, 875, t.ink, { size: 18 }) + mono(`DEC ${story.year}`, W - 40, 875, t.ink, { size: 18, anchor: 'end' }) +
          thread(p, t, sc, story.weeklyImpressions)) +
        svg(defs(t, p + 'b') + [0, 1, 2, 3, 4].map((i) => melt(title, p + 'b', { x: 30, y: 150 + i * 98, size: 108, fill: t.ink, level: i, fit: 1020, opacity: (1 - i * 0.15).toFixed(2) })).join(''), 'mix-blend-mode:' + t.blend) +
        box(sc.chapters.map((c) => `<div style="margin-bottom:12px"><i>${esc(c)}</i></div>`).join('') + (sc.cta ? `<div style="color:${t.hot}">${small(sc.cta)}</div>` : ''), { x: 40, y: 900, w: 1000, family: SERIF, size: 64, lh: 1, color: t.ink }) +
        foot(sc, t, 'MADE WITH LINKEDINWRAPPED, OPEN SOURCE') + finish(t);
    },

    stat: (sc, { t, derived }) => {
      const p = `s${sc.n}`;
      return svg(defs(t, p) + heat(calendarMatrix(derived.days), p, { x: 0, y: 0, w: W, h: H, pad: 100 })) +
        svg(defs(t, p + 'b') + melt(esc(sc.fallback.value), p + 'b', { x: 30, y: 640, size: 520, fill: t.ink, level: 2, fit: 1020 }), 'mix-blend-mode:' + t.blend) +
        box(`<i>${esc(sc.fallback.label)}</i>${small(sc.fallback.sub)}`, { x: 40, y: 730, w: 1000, family: SERIF, size: 110, lh: 0.98, ls: '-.015em', color: t.ink }) + foot(sc, t, sc.type.toUpperCase()) + finish(t);
    },

    // The name melts over the crowd; what it is stays crisp underneath.
    project: (sc, { t }) => {
      const p = `s${sc.n}`, name = esc(sc.name).toUpperCase(), shift = [[-460, -860], [-60, -800], [-820, -830]][sc.art % 3];
      return svg(defs(t, p) + `<linearGradient id="${p}fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#fff"/><stop offset=".52" stop-color="#000"/></linearGradient><mask id="${p}top"><rect width="${W}" height="${H}" fill="url(#${p}fade)"/></mask>` +
          `<g mask="url(#${p}top)"><g filter="url(#${p}gm)" opacity=".7"><g transform="translate(${shift}) scale(1.85)">${img('thermal.crowd')}</g></g></g>`) +
        svg(defs(t, p + 'b') + melt(name, p + 'b', { x: 30, y: 600, size: 400, fill: t.ink, level: 1, fit: 1020 })) +
        box(`${esc(sc.what)}${sc.proof ? `<div style="font-family:${MONO};font-size:30px;line-height:1.35;letter-spacing:0;margin-top:34px;color:${t.hot}">${esc(sc.proof)}</div>` : ''}`, { x: 40, y: 735, w: 980, family: SERIF, size: 88, lh: 1.02, ls: '-.015em', color: t.ink }) +
        foot(sc, t, 'PROJECT') + finish(t);
    },
  },
};
