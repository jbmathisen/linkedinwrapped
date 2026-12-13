// Horizon: the year's posting drawn as one edge that runs through every card. Colour is light falling off that edge.
// The cards take turns: glow on dark, dissolve on light, flat colour for projects. Every palette comes from one hue (core/color.mjs).
import { esc, W } from '../core/util.mjs';
import { palette } from '../core/color.mjs';
import * as L from '../elements/layers.mjs';
import { box } from '../elements/type.mjs';
import { horizon, flatHorizon, evenGrain, yearLine } from '../elements/horizon.mjs';

const M = 72;
// Widths in em of Inter Tight at this tracking, so a name or number fills the card from margin to margin.
const fit = (text, max, w = W - 2 * M) => Math.min(max, Math.floor(w / [...String(text)].reduce((s, c) => s + (/[.,:'iIl ]/.test(c) ? 0.24 : /[rtfj1]/.test(c) ? 0.35 : /[mwMW]/.test(c) ? 0.82 : /[A-Z+]/.test(c) ? 0.64 : 0.54), 0)));
const edgeOf = (sc, story) => { const line = yearLine(story.weekly); return (x) => 1090 - 390 * line((sc.n - 1 + x / W) / sc.count); };
const columns = (values) => { const max = Math.max(...values, 1), step = W / values.length; return { step, edge: (x) => 1120 - 400 * (values[Math.min(values.length - 1, Math.floor(x / step))] / max) }; };

const big = (html, o) => box(html, { x: M, w: W - 2 * M, weight: 500, lh: 0.98, ls: '-.045em', ...o });
const read = (html, o) => box(html, { x: M, w: W - 2 * M - 20, size: 40, weight: 500, lh: 1.22, ls: '-.015em', ...o });
// Only the cover carries the name.
const foot = (sc, story, left = sc.type === 'cover' ? `${esc(story.person?.name)}, ${story.year}` : '') => (left ? `<div class="foot">${left}</div>` : '');
const grain = () => evenGrain(0.34);
const highest = (edge) => Math.min(...Array.from({ length: 55 }, (_, i) => edge(i * 20)));

const dark = ({ ramp: r, ground, deep }, sc, edge) => L.color(`linear-gradient(${ground} 45%, ${deep} 130%)`) + horizon({ id: `h${sc.n}`, edge, thin: 0.42, stops: [r.light, r.mid, r.deep, r.ground] });
const light = ({ ramp: r, paper, light: l }, sc, edge, step) => L.color(`linear-gradient(${paper} 25%, ${l} 85%)`) + horizon({ id: `h${sc.n}`, edge, step, stops: [r.deep, r.mid, r.light, r.paper] });
const wrap = (tone, body) => `<div class="fill ${tone}">${body}</div>`;

const number = (sc, { t, story }, { value, label, sub, edge = edgeOf(sc, story), step, note }) => {
  // The text block always ends above the highest point of the edge.
  const below = 72 + 26 + 52 * Math.ceil(String(sub ?? '').length / 44) + 50, gap = /[,gjpqy]/.test(value) ? 0.12 : 0.02;
  const size = Math.floor(Math.min(fit(value, 560), (highest(edge) - 30 - below) / (0.95 + gap)));
  return wrap('light', light(t.p, sc, edge, step) + grain() + big(esc(value), { y: 30, size, ls: '-.06em', lh: 0.95, nowrap: true }) +
    box(`<div class="label">${esc(label)}</div><div class="sub">${esc(sub)}</div>`, { x: M, y: 30 + size * (0.95 + gap), w: W - 2 * M }) + foot(sc, story, note));
};

export default {
  id: 'horizon',
  name: 'Horizon',
  fonts: ['Inter Tight:wght@400;500;700'],
  deck: ['cover', 'posts', 'network', 'rhythm', 'closing'],
  tokens: {},
  // One hue each. Change the number and the whole deck follows.
  variants: { clay: { p: palette(28) }, tide: { p: palette(232) }, moss: { p: palette(142) }, iris: { p: palette(318) } },
  css: ({ p }) => `.slide { font-family: 'Inter Tight', sans-serif; background: ${p.ground}; }
    .dark { color: ${p.paper}; } .light, .flat { color: ${p.ground}; }
    .foot { position: absolute; left: ${M}px; right: ${M}px; bottom: 56px; font-size: 28px; font-weight: 500; letter-spacing: -.01em; }
    .label { font-size: 72px; font-weight: 500; letter-spacing: -.035em; line-height: 1; } .sub { font-size: 42px; font-weight: 500; letter-spacing: -.015em; line-height: 1.22; margin-top: 26px; max-width: 860px; }
    .pill { position: absolute; left: ${M}px; padding: 20px 34px 22px; border-radius: 60px; font-size: 34px; font-weight: 500; letter-spacing: -.015em; line-height: 1.2; max-width: ${W - 2 * M}px; }`,

  scenes: {
    cover: (sc, { t, story }) => {
      const long = String(sc.title ?? '').length;
      const size = long > 60 ? 100 : long > 40 ? 124 : 148;
      return wrap('dark', dark(t.p, sc, edgeOf(sc, story)) + grain() + box(`<div style="font-size:${size}px;font-weight:500;letter-spacing:-.05em;line-height:.96;text-wrap:balance">${esc(sc.title)}</div><div class="sub">${esc(sc.kicker)}</div>`, { x: M, y: 72, w: W - 2 * M }) +
        foot(sc, story, story.weekly?.some(Boolean) ? `${esc(story.person?.name)}. The edge is my ${story.year} in posts.` : undefined));
    },

    project: (sc, { t, story }) => {
      const f = t.p.flats[sc.art % 3], size = fit(sc.name, 300);
      return wrap('flat', L.color(f.base) + flatHorizon(edgeOf(sc, story), f.body) + grain() + big(esc(sc.name), { y: 60, size, nowrap: true, ls: '-.055em' }) +
        read(esc(sc.what), { y: 60 + size + 40, size: String(sc.what).length > 95 ? 64 : 72, lh: 1.05, ls: '-.03em' }) +
        (sc.proof ? `<div class="pill" style="bottom:130px;background:${t.p.ground};color:${f.base}">${esc(sc.proof)}</div>` : '') + foot(sc, story));
    },

    posts: (sc, ctx) => {
      const blocks = Array.from({ length: Math.ceil((sc.weekly?.length ?? 0) / 4) }, (_, i) => sc.weekly.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0));
      return number(sc, ctx, { ...sc.fallback, ...(blocks.length ? { ...columns(blocks), note: 'Each column is four weeks of posts' } : {}) });
    },

    rhythm: (sc, ctx) => number(sc, ctx, { value: `${sc.weekday}s`, label: `around ${sc.hour}`, sub: sc.fallback.sub, ...columns(Array.from({ length: 24 }, (_, h) => sc.hourWeek.reduce((s, d) => s + (d[h] ?? 0), 0))), note: 'Each column is one hour of the day' }),

    closing: (sc, { t, story }) => wrap('dark', dark(t.p, sc, edgeOf(sc, story)) + grain() +
      box(`<div style="font-size:104px;font-weight:500;letter-spacing:-.045em;line-height:.98;text-wrap:balance">${esc(sc.title)}</div><div style="margin-top:40px;font-size:46px;font-weight:500;letter-spacing:-.025em;line-height:1.3;color:${t.p.light}">${sc.chapters.map(esc).join('<br>')}</div>`, { x: M, y: 72, w: W - 2 * M }) +
      (sc.cta ? `<div class="pill" style="bottom:130px;border-radius:36px;background:${t.p.paper};color:${t.p.ground};font-size:40px">${esc(sc.cta)}</div>` : '') + foot(sc, story)),

    stat: (sc, ctx) => number(sc, ctx, sc.fallback),
  },
};
