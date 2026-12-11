// Swiss spray (approved): International Typographic Style grid + grainy airbrushed gradient fills.
import { esc, num, k, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { box } from '../elements/type.mjs';
import { bars, diagonalBarShapes } from '../elements/charts.mjs';
import { corner, counter, credit } from '../elements/chrome.mjs';

const meta = (sc, ctx, label, color) =>
  corner(['LinkedIn Wrapped', esc(ctx.story.person?.name), ctx.story.year], { pos: 'tl', color }) +
  corner([counter(sc), label], { pos: 'tr', color });

const paperBase = (t) => L.color(t.paper) + L.columns({ color: t.rule });
const finish = (t) => L.grain({ opacity: t.grain });

export default {
  id: 'swiss-spray',
  name: 'Swiss spray',
  fonts: ['Inter Tight:wght@400;500;700;800;900'],
  tokens: { paper: '#F2EFE9', ink: '#111111', red: '#E3261B', white: '#FFFFFF', rule: 'rgba(0,0,0,.07)', grain: 0.22, warm: 'swiss.warm', cool: 'swiss.cool' },
  css: (t) => `.slide { font-family: 'Inter Tight', sans-serif; color: ${t.ink}; background: ${t.paper}; }
    .huge { position: absolute; font-weight: 900; letter-spacing: -.065em; line-height: .78; white-space: nowrap; }`,

  scenes: {
    cover: (sc, { t, story }) => paperBase(t) +
      L.imageCircle(bg(t.warm), { x: 330, y: -120, d: 900 }) +
      box(String(sc.year).slice(2), { x: -30, bottom: -60, size: 760, cls: 'huge' }) +
      meta(sc, { story }, 'Cover') +
      box('LinkedIn<br>Wrapped', { x: 60, y: 520, w: 380, size: 44, weight: 800, lh: 1.02, ls: '-.02em' }) +
      box(esc(sc.title), { x: 60, y: 640, w: 300, size: 22, weight: 500, lh: 1.3 }) + finish(t),

    reach: (sc, ctx) => {
      const { t } = ctx, max = Math.max(...sc.weekly), pk = sc.weekly.indexOf(max), step = 960 / sc.weekly.length;
      return L.image(bg(t.warm)) + meta(sc, ctx, 'Reach') +
        box(`${k(sc.impressions).replace('k', '')}<span style="font-size:.42em;letter-spacing:-.03em">k</span>`, { x: -20, y: 170, size: 560, cls: 'huge' }) +
        box(`impressions on your posts.<br>${num(sc.membersReached)} different members reached.`, { x: 60, y: 640, w: 560, size: 28, weight: 500, lh: 1.3 }) +
        bars(sc.weekly, { x: 60, y: H - 410, w: 960, h: 300, color: 'rgba(255,255,255,.85)', peak: t.ink }) +
        box(`Week ${pk + 1}<br>${num(max)}`, { x: 60 + pk * step + 22, y: H - 414, size: 22, weight: 700, lh: 1.2 }) +
        L.block(60, H - 106, 960, 3, t.ink) +
        box(`Each bar is one week of ${ctx.story.year}`, { x: 60, bottom: 50, size: 20, weight: 500 }) + finish(t);
    },

    posts: (sc, ctx) => {
      const { t } = ctx;
      return paperBase(t) + L.imageClip(bg(t.cool), diagonalBarShapes(sc.weekly)) + meta(sc, ctx, 'Posts') +
        box(sc.posts, { right: 50, y: 170, size: 470, cls: 'huge' }) +
        box(`posts in ${ctx.story.year}.<br>Up from ${sc.prev} the year before.`, { right: 60, y: 560, w: 420, size: 28, weight: 500, lh: 1.3, align: 'right' }) +
        box(`<b>${esc(sc.weekday)}s, ${esc(sc.hour)}</b><br>your favorite time to post.<br><b>${sc.streak} weeks</b> longest posting streak.`, { x: 60, y: 400, w: 420, size: 24, weight: 500, lh: 1.3 }) +
        L.block(W - 116, H - 126, 56, 56, t.red, 'border-radius:50%') + finish(t);
    },

    topPost: (sc, ctx) => {
      const { t } = ctx;
      return L.image(bg(t.cool), { transform: 'scaleY(-1)' }) + meta(sc, ctx, 'Top post', t.white) +
        box(`“${esc(sc.hook)}”`, { x: 60, y: 250, w: 930, size: 76, weight: 800, lh: 1.02, ls: '-.03em' }) +
        L.block(60, H - 360, 960, 3, t.white) +
        [[num(sc.impressions), 'impressions'], [num(sc.reactions), 'reactions'], [num(sc.comments), 'comments']]
          .map(([v, l], i) => box(`<div style="font-size:84px;font-weight:900;letter-spacing:-.04em">${v}</div>${l}`, { x: 60 + i * 330, y: H - 330, size: 28, weight: 500, color: t.white })).join('') +
        L.block(W - 116, 170, 56, 56, t.red, 'border-radius:50%') + finish(t);
    },

    network: (sc, ctx) => {
      const { t } = ctx;
      return paperBase(t) + L.imageCircle(bg(t.cool), { x: -260, y: 520, d: 980 }) + meta(sc, ctx, 'Network') +
        box(`+${sc.added}`, { right: 40, y: 170, size: 400, cls: 'huge' }) +
        box(`new connections.<br>${num(sc.total)} in total.`, { right: 60, y: 520, w: 460, size: 28, weight: 500, lh: 1.3, align: 'right' }) +
        `<div style="position:absolute;right:60px;top:760px;width:420px">${sc.sectors.map((s, i) =>
          `<div style="border-top:3px solid ${t.ink};padding:14px 0 26px;font-size:28px;font-weight:500"><b>0${i + 1}</b>&nbsp;&nbsp;${esc(s)}</div>`).join('')}</div>` + finish(t);
    },

    closing: (sc, ctx) => {
      const { t } = ctx;
      return paperBase(t) + L.imageCircle(bg(t.warm), { x: 420, y: 760, d: 860 }) + meta(sc, ctx, 'The story') +
        box(esc(sc.title) + '.', { x: 60, y: 200, w: 900, size: 104, weight: 900, lh: 0.92, ls: '-.045em' }) +
        `<div style="position:absolute;left:60px;top:720px;width:500px">${sc.chapters.map((c, i) =>
          `<div style="border-top:3px solid ${t.ink};padding:14px 0 26px;font-size:28px;font-weight:500"><b>0${i + 1}</b>&nbsp;&nbsp;${esc(c)}</div>`).join('')}</div>` +
        box(credit, { x: 60, bottom: 50, size: 20, weight: 500 }) + finish(t);
    },

    // Fallback for any scene type this theme has no layout for.
    stat: (sc, ctx) => paperBase(ctx.t) + meta(sc, ctx, sc.type) +
      box(esc(sc.fallback.value), { x: 50, y: 260, size: 420, cls: 'huge' }) +
      box(`${esc(sc.fallback.label)}<br>${esc(sc.fallback.sub)}`, { x: 60, y: 700, w: 700, size: 32, weight: 500, lh: 1.3 }) + finish(ctx.t),
  },
};
