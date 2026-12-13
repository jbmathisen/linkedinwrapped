// Spray / grainy blur: soft analogous auras on a tinted dark ground, crisp condensed type.
// Each palette has two backgrounds: a = one aura upper right, b = two auras low.
import { esc, num, k, fitSize, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { box, stacked } from '../elements/type.mjs';

const ANTON = "'Anton', sans-serif";
const big = (html, o) => box(html, { family: ANTON, upper: true, lh: 0.86, ls: '-.01em', nowrap: true, ...o });
const tag = (text, t) => box(text, { x: 64, y: 60, size: 22, ls: '.12em', upper: true, color: t.ink });
const finish = () => L.grain({ opacity: 0.45, freq: 1.1, blend: 'overlay' });
const pill = (text, t) => `<span style="display:inline-block;border:2px solid ${t.ink};border-radius:40px;padding:6px 18px;margin:0 10px 10px 0">${text}</span>`;

const palette = (id, ground, ink, accent, grad) => ({ ground, ink, accent, grad: `linear-gradient(90deg,${grad.join(',')})`, a: `spray.${id}.a`, b: `spray.${id}.b` });

export default {
  id: 'spray',
  name: 'Spray',
  fonts: ['Anton', 'Space Mono:wght@400;700'],
  deck: ['cover', 'reach', 'posts', 'topPost', 'closing'],
  tokens: {},
  variants: {
    ember: palette('ember', '#1C0D0B', '#FFEDE2', '#FF6B2C', ['#FF6B2C', '#FF9478', '#FFD2B8']),
    lagoon: palette('lagoon', '#06181C', '#E6FFF9', '#2EE6C5', ['#7C8CFF', '#2EE6C5', '#8FE3FF']),
    ultraviolet: palette('uv', '#0C0B26', '#F3EDFF', '#FF9ACB', ['#6E7BFF', '#C3A1FF', '#FF9ACB']),
    citrus: palette('citrus', '#0D1F16', '#F7FFE0', '#C6F25A', ['#7FF0B0', '#C6F25A', '#FFE45C']),
  },
  css: (t) => `.slide { background: ${t.ground}; color: ${t.ink}; font-family: 'Space Mono', monospace; }`,

  scenes: {
    cover: (sc, { t, story }) => L.image(bg(t.a)) + tag(`${esc(story.person?.name)} / LinkedIn Wrapped`, t) +
      box(stacked('Wrapped', { n: 3, size: 200, gradient: t.grad, family: ANTON }), { x: 56, y: 200 }) +
      box(esc(sc.title), { x: 64, y: 740, w: 520, size: 26, lh: 1.4 }) +
      big(sc.year, { x: 50, bottom: 40, size: 400, color: t.ink }) + finish(),

    // Bars are cut out of the glow in the ground color; only the peak week lights up.
    reach: (sc, { t }) => {
      const max = Math.max(...sc.weekly), step = 960 / sc.weekly.length;
      const bars = sc.weekly.map((v, i) => {
        const pk = v === max, h = Math.max(8, Math.round((v / max) * 520));
        return `<div style="position:absolute;bottom:0;left:${(i * step).toFixed(1)}px;width:${(step * 0.62).toFixed(1)}px;height:${h}px;background:${pk ? t.ink : t.ground};${pk ? `box-shadow:0 0 40px ${t.ink}` : 'opacity:.88'}"></div>`;
      }).join('');
      return L.image(bg(t.b)) + tag('02 / Reach', t) +
        big(k(sc.impressions), { x: 50, y: 140, size: 400, color: t.ink }) +
        box(`impressions.<br>${num(sc.membersReached)} people reached.`, { x: 64, y: 500, w: 700, size: 26, lh: 1.45 }) +
        `<div style="position:absolute;left:64px;bottom:120px;width:960px;height:520px">${bars}</div>` +
        box('52 weeks. One of them changed everything.', { x: 64, bottom: 64, size: 20, color: t.ink, opacity: 0.85 }) + finish();
    },

    posts: (sc, { t, story }) => L.image(bg(t.a), { transform: 'scaleX(-1)' }) + tag('03 / Output', t) +
      big(sc.posts, { right: 40, y: 110, size: 720, color: t.ink }) +
      big('Posts', { right: 64, y: 760, size: 150, color: t.accent }) +
      box(`Up from ${sc.prev} in ${story.year - 1}.<br>Longest streak: ${sc.streak} weeks.<br>Favorite slot: ${esc(sc.weekday)} ${esc(sc.hour)}.`, { x: 64, bottom: 90, w: 900, size: 24, lh: 1.45 }) + finish(),

    topPost: (sc, { t }) => L.image(bg(t.b), { transform: 'scaleY(-1)' }) + tag('04 / The one that blew up', t) +
      big(`“${esc(sc.hook)}”`, { x: 64, y: 560, w: 950, size: 96, lh: 0.94, style: 'white-space:normal', color: t.ink }) +
      box(sc.tally.map((p) => pill(p, t)).join(''), { x: 64, bottom: 70, w: 960, size: 24 }) + finish(),

    closing: (sc, { t }) => {
      const words = esc(sc.title).split(' ');
      return L.image(bg(t.a), { transform: 'scaleY(-1)' }) + tag('05 / The story', t) +
        box(words.map((w, i) => `<div style="font-family:${ANTON};text-transform:uppercase;line-height:.86;font-size:${i === words.length - 1 ? 180 : 140}px;${i % 2 ? `-webkit-text-stroke:3px ${t.ink};color:transparent` : `color:${t.ink}`}">${w}</div>`).join(''), { x: 56, y: 140 }) +
        box(sc.chapters.map((c) => `+ ${esc(c)}`).join('<br>'), { x: 64, bottom: 70, w: 620, size: 22, lh: 1.5 }) + finish();
    },

    project: (sc, { t }) => L.image(bg(t.a), { transform: 'scaleY(-1)' }) + tag('Project', t) +
      big(esc(sc.name), { x: 58, y: 180, size: fitSize(sc.name, 330, 1280), color: t.ink }) +
      box(esc(sc.what), { x: 64, y: 560, w: 950, size: 54, weight: 700, lh: 1.22, ls: '-.03em' }) +
      box(esc(sc.proof), { x: 64, bottom: 80, w: 480, size: 32, lh: 1.35 }) + finish(),

    stat: (sc, { t }) => L.image(bg(t.a)) + tag(sc.type, t) + big(esc(sc.fallback.value), { x: 50, y: 300, size: 420, color: t.ink }) +
      box(`${esc(sc.fallback.label)}<br>${esc(sc.fallback.sub)}`, { x: 64, y: 720, w: 800, size: 28, lh: 1.4 }) + finish(),
  },
};
