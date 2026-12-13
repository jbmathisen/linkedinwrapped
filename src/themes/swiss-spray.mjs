// Swiss spray: heavy grotesk on a strict left margin, and sprayed colour that bleeds from card to card.
import { esc, fitLines, W, H } from '../core/util.mjs';
import { bleed } from '../elements/bleed.mjs';
import { bars } from '../elements/charts.mjs';

const M = 60;
const em = (c) => (/[.,:'iIl ]/.test(c) ? 0.27 : /[rtfj1]/.test(c) ? 0.4 : /[mwMW]/.test(c) ? 0.87 : /[A-Z+]/.test(c) ? 0.68 : /\d/.test(c) ? 0.64 : 0.585);
const fit = (text, max) => Math.min(max, Math.floor((W - 2 * M) / [...String(text)].reduce((s, c) => s + em(c), 0)));
const title = (text, max, lines) => fitLines(text, { max, lines, width: W - 2 * M, em });

// Two sprays per card, alternating warm and cool, placed so every other one crosses a card edge.
// No colour is darker than black type can stand on.
const strip = (count, t) => Array.from({ length: count + 2 }, (_, i) => [
  { x: (i - 0.02) * W, y: i % 2 ? 1160 : 1115, r: i % 2 ? 400 : 450, angle: i % 2 ? -28 : 24, colors: i % 2 ? t.cool : t.warm },
  { x: (i + 0.62) * W, y: i % 2 ? 1290 : 1260, r: 270, angle: i % 2 ? 205 : 160, colors: i % 2 ? t.warm : t.sun },
]).flat();

const card = (sc, { t, story }, text, extra = '') => bleed(strip(sc.count, t), { n: sc.n, paper: t.paper }) + extra +
  `${sc.type === 'cover' ? `<div class="top">${esc(story.person?.name)}, ${story.year}</div>` : ''}<div class="text">${text}</div>`;
const h = (text, size) => `<div class="h" style="font-size:${size}px">${text}</div>`;
const number = (sc, ctx, { value, label, sub }, extra) => card(sc, ctx, h(esc(value), fit(value, 520)) + `<div class="label"${/,/.test(value) ? ' style="margin-top:56px"' : ''}>${esc(label)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}`, extra);
const columns = (values, t) => bars(values, { x: M, y: H - 520, w: W - 2 * M, h: 460, color: t.ink, peak: t.ink, barRatio: 0.72, min: 6 });

export default {
  id: 'swiss-spray',
  name: 'Swiss spray',
  fonts: ['Inter Tight:wght@400;500;700;800;900'],
  deck: ['cover', 'posts', 'rhythm', 'network', 'closing'],
  tokens: { paper: '#F4F1EC', ink: '#0F0F10', warm: ['#F2341C', '#FF6A3D', '#FFC2CF'], cool: ['#5B7CFF', '#9B8CFF', '#E3D6FF'], sun: ['#FF8A1F', '#FFC23D', '#FFE9B8'] },
  css: (t) => `.slide { font-family: 'Inter Tight', sans-serif; font-weight: 800; color: ${t.ink}; background: ${t.paper}; }
    .top { position: absolute; left: ${M}px; right: ${M}px; top: 44px; font-size: 30px; font-weight: 700; letter-spacing: -.015em; }
    .text { position: absolute; left: ${M}px; right: ${M}px; top: 64px; } .s-cover .text { top: 112px; }
    .h { letter-spacing: -.04em; line-height: .88; text-wrap: balance; margin-left: -.04em; word-spacing: .07em; }
    .label, .what, .sub, .foot { word-spacing: .05em; } .label { font-size: 84px; letter-spacing: -.05em; line-height: .95; margin-top: .2em; } .sub { font-size: 44px; font-weight: 700; letter-spacing: -.025em; line-height: 1.12; margin-top: 20px; max-width: 880px; }
    .what { font-size: 64px; letter-spacing: -.028em; line-height: 1.02; margin-top: 30px; } .proof { font-size: 40px; letter-spacing: -.025em; line-height: 1.1; border-top: 6px solid ${t.ink}; padding-top: 18px; }
    .foot { position: absolute; left: ${M}px; right: ${M}px; bottom: 54px; font-size: 48px; letter-spacing: -.035em; line-height: 1.05; }`,

  scenes: {
    cover: (sc, ctx) => card(sc, ctx, h(esc(sc.title), title(sc.title, 190, 4))) + (sc.kicker ? `<div class="foot">${esc(sc.kicker)}</div>` : ''),
    project: (sc, ctx) => card(sc, ctx, h(esc(sc.name), fit(sc.name, 270)) + `<div class="what">${esc(sc.what)}</div>`) + (sc.proof ? `<div class="foot proof">${esc(sc.proof)}</div>` : ''),
    posts: (sc, ctx) => number(sc, ctx, sc.fallback, sc.weekly?.length ? columns(Array.from({ length: Math.ceil(sc.weekly.length / 4) }, (_, i) => sc.weekly.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0)), ctx.t) : ''),
    rhythm: (sc, ctx) => number(sc, ctx, { value: `${sc.weekday}s`, label: `around ${sc.hour}`, sub: sc.fallback.sub }, columns(Array.from({ length: 24 }, (_, hr) => sc.hourWeek.reduce((s, d) => s + (d[hr] ?? 0), 0)), ctx.t)),
    topPost: (sc, ctx) => card(sc, ctx, h(`“${esc(sc.hook)}”`, 100)) + `<div class="foot proof">${esc(sc.tally.join(', '))}</div>`,
    closing: (sc, ctx) => card(sc, ctx, h(esc(sc.title), title(sc.title, 132, 3)) + `<div class="sub">${sc.chapters.map(esc).join('<br>')}</div>`) + (sc.cta ? `<div class="foot" style="font-size:60px">${esc(sc.cta)}</div>` : ''),
    stat: (sc, ctx) => number(sc, ctx, sc.fallback),
  },
};
