// Data poetry: data humanism. Big bold words on clean paper, and under them a drawing where every mark is something counted.
import { esc, num, rng, fitLines, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { svg } from '../elements/charts.mjs';

const M = 64, END = H - 104; // the caption keeps its own strip, so no mark is ever covered
const em = (c) => (/[.,:'iIl ]/.test(c) ? 0.33 : /[mwMW]/.test(c) ? 0.98 : /[A-Z+]/.test(c) ? 0.76 : /\d/.test(c) ? 0.66 : 0.61);
const fit = (text, max) => Math.min(max, Math.floor((W - 2 * M) / [...String(text)].reduce((s, c) => s + em(c), 0)));
const title = (text, max) => fitLines(text, { max, lines: 3, width: W - 2 * M, em: (c) => em(c) * 0.9 });
const f1 = (n) => n.toFixed(1);

// n dots, exactly, spiralling out until they fill the page below `top`. Spacing tightens until every one fits.
export function bloom(n, top, colors, s = Math.sqrt((W * (END - top)) / (Math.PI * n))) {
  const r = rng(11), cx = W * 0.5, cy = top + (END - top) * 0.52, far = Math.hypot(W / 2, END - top), out = [];
  for (let i = 0; out.length < n; i++) {
    const a = i * 2.39996, d = s * Math.sqrt(i + 0.5), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, R = s * (0.5 + r() * 0.34);
    if (d > far) return bloom(n, top, colors, s * 0.985);
    if (x < R || x > W - R || y < top + R || y > END - R) continue;
    const p = d / (W * 0.62) + (r() - 0.5) * 0.75;
    out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${colors[p < 0.36 ? 0 : p < 0.66 ? 1 : 2]}"/>`);
  }
  return out.join('');
}

// Every day of the year, 27 weeks to a row. A quiet day is a dot; a day with posts is a filled circle, bigger for more.
function calendar(days, top, t) {
  const cw = (W - 2 * M) / 26.4, ch = (END - top) / 14;
  return days.map((c, i) => { const w = Math.floor(i / 7), x = M + 8 + (w % 27) * cw, y = top + (Math.floor(w / 27) * 7 + (i % 7) + 0.5) * ch;
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${c ? f1(Math.min(13 + c * 5, 36)) : 4.5}" fill="${c ? [t.red, t.ochre, t.blue][Math.min(c, 3) - 1] : t.ink}"${c ? ' style="mix-blend-mode:multiply"' : ''}/>`; }).join('');
}

// Petals round a circle, one per value.
function flower(values, { cx, cy, r0, len, color, hot, width }) {
  const max = Math.max(...values, 1), top = values.indexOf(max);
  return values.map((v, i) => { const a = (i / values.length) * Math.PI * 2 - Math.PI / 2, l = 14 + Math.sqrt(v / max) * len, c = i === top ? hot : color;
    const p = (d) => `${f1(cx + Math.cos(a) * d)} ${f1(cy + Math.sin(a) * d)}`;
    return `<path d="M${p(r0)}L${p(r0 + l)}" stroke="${c}" stroke-width="${width}" stroke-linecap="round"/>${v ? `<circle cx="${p(r0 + l).split(' ')[0]}" cy="${p(r0 + l).split(' ')[1]}" r="${width * 1.35}" fill="${c}"/>` : ''}`; }).join('');
}
// The same weeks as rings, like a tree: thicker means more.
const rings = (values, { cx, cy, r0, len, color, hot }) => { const max = Math.max(...values, 1), gap = len / values.length;
  return values.map((v, i) => `<circle cx="${cx}" cy="${cy}" r="${f1(r0 + i * gap)}" fill="none" stroke="${v === max ? hot : color}" stroke-width="${f1(2 + (v / max) * gap * 0.8)}"/>`).join(''); };
const byFour = (w = []) => Array.from({ length: Math.ceil(w.length / 4) }, (_, i) => w.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0));
const weekly = (ctx) => (ctx.story.weekly?.some(Boolean) ? ctx.story.weekly : null);

const page = (sc, { t, story }, art, text, note) => L.color(t.paper) + L.image(bg('paper.cotton'), { blend: 'luminosity', opacity: 0.4 }) + svg(`<defs><clipPath id="art${sc.n}"><rect width="${W}" height="${note ? END : H}"/></clipPath></defs><g clip-path="url(#art${sc.n})">${art}</g>`) +
  `${sc.type === 'cover' ? `<div class="top">${esc(story.person?.name)}, ${story.year}</div>` : ''}<div class="text">${text}</div>${note ? `<div class="note">${note}</div>` : ''}`;
const h = (text, size, color) => `<div class="h" style="font-size:${size}px${color ? `;color:${color}` : ''}">${text}</div>`;

function number(sc, ctx, { value, label, sub }, art, note) {
  const { t } = ctx, n = Number(String(value).replace(/[+,]/g, '')), size = fit(value, 420);
  const top = Math.max(616, 76 + size * 0.86 + 120 + 52 * Math.ceil(String(sub ?? '').length / 40) + 40);
  const dots = n > 0 && n <= 6000;
  return page(sc, ctx, art ? art(top) : dots ? bloom(n, top, [t.red, t.ochre, t.ink]) : weekly(ctx) ? flower(weekly(ctx), { cx: W / 2, cy: 1060, r0: 90, len: 260, color: t.ink, hot: t.red, width: 9 }) : '',
    h(esc(value), size, t.red) + `<div class="label">${esc(label)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}`, note ?? (dots && !art ? `${num(n)} dots, one for each` : ''));
}

export default {
  id: 'data-poetry',
  name: 'Data poetry',
  fonts: ['Newsreader:ital,opsz,wght@0,6..72,800;1,6..72,800'],
  deck: ['cover', 'network', 'rhythm', 'builder', 'closing'],
  tokens: { paper: '#F3ECDD', ink: '#211C17', red: '#D23A0E', ochre: '#D99A1C', blue: '#2F4C8F' },
  css: (t) => `.slide { background: ${t.paper}; color: ${t.ink}; font-family: 'Newsreader', serif; font-weight: 800; font-optical-sizing: auto; }
    .top { position: absolute; left: ${M}px; right: ${M}px; top: 44px; font-size: 32px; letter-spacing: -.01em; }
    .text { position: absolute; left: ${M}px; right: ${M}px; top: 76px; } .s-cover .text { top: 108px; }
    .h { letter-spacing: -.04em; line-height: .9; text-wrap: balance; margin-left: -.02em; }
    .label { font-size: 84px; letter-spacing: -.035em; line-height: 1; margin-top: .14em; } .sub { font-size: 46px; letter-spacing: -.015em; line-height: 1.13; margin-top: 18px; max-width: 900px; }
    .what { font-size: 62px; letter-spacing: -.025em; line-height: 1.04; margin-top: 26px; } .proof { font-size: 42px; font-style: italic; letter-spacing: -.01em; line-height: 1.12; margin-top: 22px; color: ${t.red}; }
    .note { position: absolute; left: ${M}px; right: ${M}px; bottom: 38px; font-size: 34px; letter-spacing: -.01em; line-height: 1.2; }`,

  scenes: {
    cover: (sc, ctx) => { const { t } = ctx, size = title(sc.title, 144), posted = ctx.derived.days.some(Boolean);
      return page(sc, ctx, posted ? calendar(ctx.derived.days, 700, t) : '', h(esc(sc.title), size) + `<div class="sub">${esc(sc.kicker)}</div>`, posted ? `One dot per day of ${ctx.story.year}. Colour means I posted.` : ''); },

    project: (sc, ctx) => {
      const { t } = ctx, w = weekly(ctx), at = { cx: [860, 250, 600][sc.art % 3], cy: 1120, color: t.ink };
      const art = !w ? '' : [() => flower(w, { ...at, r0: 120, len: 300, hot: t.red, color: t.red, width: 10 }), () => rings(w, { ...at, r0: 30, len: 420, color: t.ochre, hot: t.red }), () => flower(w, { ...at, r0: 60, len: 330, color: t.blue, hot: t.red, width: 12 })][sc.art % 3]();
      return page(sc, ctx, art, h(esc(sc.name), fit(sc.name, 240)) + `<div class="what">${esc(sc.what)}</div>${sc.proof ? `<div class="proof">${esc(sc.proof)}</div>` : ''}`, w ? 'Drawn from my year of posts, week by week' : '');
    },

    posts: (sc, ctx) => number(sc, ctx, sc.fallback, (top) => calendar(ctx.derived.days, top, ctx.t), `One dot per day of ${ctx.story.year}. Colour means I posted.`),

    rhythm: (sc, ctx) => number(sc, ctx, { value: `${sc.weekday}s`, label: `around ${sc.hour}`, sub: sc.fallback.sub },
      () => flower(Array.from({ length: 24 }, (_, hr) => sc.hourWeek.reduce((s, d) => s + (d[hr] ?? 0), 0)), { cx: W / 2, cy: 960, r0: 80, len: 210, color: ctx.t.ink, hot: ctx.t.red, width: 18 }), 'A day as a clock: 24 hours, midnight at the top'),

    topPost: (sc, ctx) => page(sc, ctx, weekly(ctx) ? flower(weekly(ctx), { cx: 820, cy: 1120, r0: 100, len: 260, color: ctx.t.ochre, hot: ctx.t.red, width: 10 }) : '', h(`“${esc(sc.hook)}”`, 92) + `<div class="proof">${esc(sc.tally.join(', '))}</div>`),

    closing: (sc, ctx) => { const { t } = ctx, w = weekly(ctx);
      return page(sc, ctx, w ? flower(w, { cx: 830, cy: 880, r0: 80, len: 210, color: t.ink, hot: t.red, width: 8 }) : '', h(esc(sc.title), title(sc.title, 112)) + `<div class="sub">${sc.chapters.map(esc).join('<br>')}</div>`) +
        (sc.cta ? `<div style="position:absolute;left:0;right:0;bottom:0;background:${t.red};color:${t.paper};padding:34px ${M}px 46px;font-size:50px;line-height:1.08;letter-spacing:-.02em">${esc(sc.cta)}</div>` : ''); },

    stat: (sc, ctx) => number(sc, ctx, sc.fallback),
  },
};
