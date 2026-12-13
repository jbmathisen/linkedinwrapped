// Dither: big type straight on the colour, one-bit pictures bleeding off the page below it.
// Photos are black/white PNGs recoloured per palette; counts are drawn in the same dots (elements/dots.mjs).
import { esc, fitLines, once, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import { dither, balls, pillars } from '../elements/dots.mjs';

const M = 64;
// Average letter widths in em, so a name or number runs from margin to margin.
const FACES = {
  serif: { family: "'EB Garamond', serif", weight: 800, ls: '-.025em', lh: 0.92, em: (c) => (/[.,:'iIl ]/.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.9 : /[A-Z+]/.test(c) ? 0.68 : 0.54) },
  grotesk: { family: "'Space Grotesk', sans-serif", weight: 700, ls: '-.045em', lh: 0.96, em: (c) => (/[.,:'iIl ]/.test(c) ? 0.27 : /[rtfj1]/.test(c) ? 0.4 : /[mwMW]/.test(c) ? 0.85 : /[A-Z+]/.test(c) ? 0.63 : 0.57) },
};
const fit = (t, text, max) => Math.min(max, Math.floor((W - 2 * M) / [...String(text)].reduce((s, c) => s + FACES[t.face].em(c), 0)));
const title = (t, text, max, lines) => fitLines(text, { max, lines, width: W - 2 * M, em: (c) => FACES[t.face].em(c) * (t.face === 'serif' ? 0.9 : 0.96) });
const ch = (hex, i) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);

// A dithered photo. It lives in the space the text leaves over, so the two can never meet.
// ink: where the subject starts in the picture. It begins GAP under the text, or lower if it would otherwise end before the card does.
const GAP = 44;
// Only the dots are painted, light ones on a colour card and dark ones on paper. The card shows through, so there is no seam and no letter is cut.
const photo = (id, t, n, paper, { ink = 0, x = 0, s = 1, cut = 0 } = {}) => `<svg class="photo" style="top:max(${GAP - ink * s}px, calc(100% - ${H * s}px))" width="${W}" height="${H * s}" viewBox="0 0 ${W} ${H * s}">
  <filter id="duo${n}" color-interpolation-filters="sRGB"><feColorMatrix values="${[0, 1, 2].map((i) => `0 0 0 0 ${ch(paper ? t.dark : t.light, i)}`).join(' ')} ${paper ? '-1 0 0 1 0' : '1 0 0 0 0'}"/></filter>
  <image href="${bg(id)}" x="${x}" y="0" width="${W * s}" height="${H * s}" style="image-rendering:pixelated${cut || s < 1 ? `;clip-path:inset(${cut}px ${s < 1 ? 4 : 0}px 0)` : ''}" filter="url(#duo${n})"/></svg>`;

// paper: a light card instead of a dark one.
const card = (sc, { story }, paper, art, text, foot) => `<div class="fill card ${paper ? 'paper' : ''}">${sc.type === 'cover' ? `<div class="top">${esc(story.person?.name)}, ${story.year}</div>` : ''}<div class="text">${text}</div><div class="art">${art}</div>${foot ? `<div class="foot">${esc(foot)}</div>` : ''}</div>`;
const h = (text, size) => `<div class="h" style="font-size:${size}px">${text}</div>`;
const mark = (text) => (text ? `<div><span class="mark">${esc(text)}</span></div>` : '');

const HORSE = ['dither.horse', { ink: 650, s: 0.82, x: 97 }, true]; // the whole animal, hooves included
const PHOTOS = { network: ['dither.audience', { ink: 690 }], milestone: ['dither.audience', { ink: 690 }], reach: ['dither.audience', { ink: 690 }], conversation: ['dither.herakles', { ink: 446 }], topPost: ['dither.herakles-sliced', { ink: 80, x: -60, s: 1.1 }], outreach: HORSE };
const PROJECTS = [['dither.kouros-profile', { ink: 52 }], ['dither.capital', { ink: 148, cut: 148 }, true], ['dither.celestial', { ink: 354 }]];

// Dots fill everything under `top`, and shrink if the text turns out longer.
const dots = (draw, data, top, t) => { const y = Math.ceil(top / 32) * 32; return once(['dots', draw.name, data, t.dark, t.light, y], () => dither(draw(data, y, 1), { ...t, top: y })); };

function number(sc, ctx, { value, label, sub }, values) {
  const { t } = ctx, n = Number(String(value).replace(/[+,]/g, '')), [id, at, light] = PHOTOS[sc.type] ?? [];
  const size = fit(t, value, 560), top = 60 + size * 0.96 + 150 + 54 * Math.ceil(String(sub ?? '').length / 40);
  const text = h(esc(value), size) + `<div class="label">${esc(label)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}`;
  if (values) return card(sc, ctx, true, dots(pillars, values, Math.max(top, 700), t), text);
  if (!id && n > 0 && n <= 80) return card(sc, ctx, true, dots(balls, n, Math.max(top, 680), t), text);
  const [pid, pat, plight] = id ? [id, at, light] : HORSE;
  return card(sc, ctx, plight, photo(pid, t, sc.n, plight, pat), text);
}

export default {
  id: 'dither',
  name: 'Dither',
  fonts: ['EB Garamond:wght@800', 'Space Grotesk:wght@400;500;700'],
  deck: ['cover', 'posts', 'rhythm', 'network', 'builder', 'closing'],
  tokens: {},
  variants: {
    // Blue ink on paper, bold book serif.
    cobalt: { face: 'serif', dark: '#1630D8', light: '#F1EEE6', mark: '#F1EEE6', onMark: '#1630D8' },
    // Deep blue, cool white and one acid highlight, bold grotesk.
    acid: { face: 'grotesk', dark: '#1C2BA4', light: '#F4F6FF', mark: '#C3FF01', onMark: '#10154F' },
    // Classic one-bit screen.
    mac: { face: 'serif', dark: '#0E0E0E', light: '#ECE9DF', mark: '#FF4A1C', onMark: '#0E0E0E' },
    // Green phosphor terminal.
    phosphor: { face: 'grotesk', dark: '#050A05', light: '#8CFF6E', mark: '#8CFF6E', onMark: '#050A05' },
  },
  css: (t) => { const f = FACES[t.face]; return `
    .slide { background: ${t.dark}; font-family: ${f.family}; font-weight: ${f.weight}; color: ${t.light}; }
    .paper { background: ${t.light}; color: ${t.dark}; }
    .card { display: flex; flex-direction: column; } .text { flex: none; position: relative; z-index: 1; padding: 60px ${M}px 0; } .top { padding: 44px ${M}px 0; font-size: 32px; letter-spacing: -.01em; } .top + .text { padding-top: 24px; }
    .art { flex: 1; min-height: 0; position: relative; overflow: hidden; } .photo { position: absolute; left: 0; } .art .bg { object-fit: scale-down; object-position: center bottom; }
    .h { letter-spacing: ${f.ls}; line-height: ${f.lh}; text-wrap: balance; margin-left: -.03em; }
    .label { font-size: 84px; letter-spacing: -.03em; line-height: 1; margin-top: .12em; } .sub { font-size: 46px; letter-spacing: -.015em; line-height: 1.14; margin-top: 18px; max-width: 900px; }
    .what { font-size: 64px; letter-spacing: -.025em; line-height: 1.04; margin-top: 26px; }
    .what.low { margin-top: ${t.face === 'serif' ? 66 : 44}px; }
    .mark { display: inline-block; background: ${t.mark}; color: ${t.onMark}; font-size: ${t.face === 'serif' ? 38 : 34}px; letter-spacing: -.01em; line-height: 1.15; padding: 12px 18px 14px; margin-top: 26px; }
    .paper .mark { background: ${t.mark === t.light ? t.dark : t.mark}; color: ${t.mark === t.light ? t.light : t.onMark}; }
    .foot { position: absolute; left: 0; right: 0; bottom: 0; padding: 30px ${M}px 44px; background: ${t.dark}; box-shadow: 0 6px ${t.dark}; break-inside: avoid; font-size: 44px; letter-spacing: -.015em; line-height: 1.14; }`; },

  scenes: {
    cover: (sc, ctx) => card(sc, ctx, false, photo('dither.herakles', ctx.t, sc.n, false, { ink: 446 }),
      h(esc(sc.title), title(ctx.t, sc.title, 156, 3)), sc.kicker),

    project: (sc, ctx) => {
      const { t } = ctx, [id, at, paper] = PROJECTS[sc.art % 3];
      return card(sc, ctx, paper, photo(id, t, sc.n, paper, at), h(esc(sc.name), fit(t, sc.name, 260)) + `<div class="what ${/[gjpqyQ]/.test(sc.name) ? 'low' : ''}">${esc(sc.what)}</div>` + mark(sc.proof));
    },

    posts: (sc, ctx) => number(sc, ctx, sc.fallback, Array.from({ length: Math.ceil((sc.weekly?.length ?? 0) / 4) }, (_, i) => sc.weekly.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0))),

    rhythm: (sc, ctx) => number(sc, ctx, { value: `${sc.weekday}s`, label: `around ${sc.hour}`, sub: sc.fallback.sub }, Array.from({ length: 24 }, (_, hr) => sc.hourWeek.reduce((s, d) => s + (d[hr] ?? 0), 0))),

    topPost: (sc, ctx) => card(sc, ctx, false, photo(PHOTOS.topPost[0], ctx.t, sc.n, false, PHOTOS.topPost[1]), h(`“${esc(sc.hook)}”`, 96) + mark(sc.tally.join(', '))),

    closing: (sc, ctx) => card(sc, ctx, false, photo('dither.polyhedron', ctx.t, sc.n, false, { ink: 264 }),
      h(esc(sc.title), title(ctx.t, sc.title, 116, 3)) + `<div class="sub">${sc.chapters.map(esc).join('<br>')}</div>`, sc.cta),

    stat: (sc, ctx) => number(sc, ctx, sc.fallback),
  },
};
