// Risograph color block: flat spot-ink blocks, halftone dots, deliberate misregistration.
import { esc, num, k, fitSize, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { box, offsetPrint } from '../elements/type.mjs';
import { quilt } from '../elements/charts.mjs';

const BLACK = "'Archivo Black', sans-serif";
const print = (text, o, t) => offsetPrint(text, { family: BLACK, under: t.pink, over: t.blue, ...o });
const tag = (text, color) => box(text, { x: 64, y: 50, size: 22, weight: 700, ls: '.14em', upper: true, color });
const label = (html, o) => box(html, { size: 30, weight: 700, lh: 1.15, ...o });
const finish = () => L.grain({ opacity: 0.3, freq: 1.3 });

export default {
  id: 'riso-block',
  name: 'Riso color block',
  fonts: ['Archivo Black', 'Space Grotesk:wght@400;500;700'],
  deck: ['cover', 'reach', 'posts', 'network', 'closing'],
  tokens: { pink: '#FF48B0', blue: '#3255A4', yellow: '#FFE14D', ink: '#141414', paper: '#F6EEE6' },
  css: (t) => `.slide { background: ${t.paper}; color: ${t.ink}; font-family: 'Space Grotesk', sans-serif; }`,

  scenes: {
    cover: (sc, { t, story }) => L.image(bg('riso.desk'), { position: 'center bottom' }) + tag(`LinkedIn Wrapped · ${esc(story.person?.name)}`) +
      print(String(sc.year), { x: 64, y: 110, size: 330 }, t) +
      label(esc(sc.title), { x: 64, y: 430, w: 560, size: 34 }) + finish(),

    reach: (sc, { t }) => {
      const split = Math.round(H * 0.58), mid = Math.round(W * 0.55);
      return L.block(0, 0, W, split, t.blue) + L.block(0, split, mid, H - split, t.yellow) +
        L.block(0, split, mid, H - split, L.halftone(t.pink, 18, 5), 'opacity:.9') + L.block(mid, split, W - mid, H - split, t.ink) +
        L.block(W - 380, 120, 520, 520, t.pink, 'border-radius:50%;mix-blend-mode:multiply') +
        tag('02 · Reach', t.paper) + print(k(sc.impressions), { x: 64, y: 170, size: 380, over: t.paper }, t) +
        label('impressions', { x: 64, y: 600, size: 40, color: t.paper }) +
        label(`${num(sc.membersReached)} members reached.<br><br><span style="color:${t.yellow}">+${num(sc.followersGained)}</span> followers.`, { x: mid + 50, y: split + 60, w: 380, color: t.paper }) + finish();
    },

    // One tile per week; color = posts that week.
    posts: (sc, { t, story }) => {
      const inks = [t.paper, t.yellow, t.pink, t.blue, t.ink];
      const fill = (v) => {
        const c = inks[Math.min(v, 4)];
        if (v === 0) return `border:3px solid ${t.ink};background:${L.halftone(t.ink, 12, 1.5)},${c}`;
        if (v === 2) return `background:${L.halftone(t.ink, 14, 3)},${c}`;
        return `background:${c}`;
      };
      return tag('03 · Posts') + print(String(sc.posts), { x: 64, y: 100, size: fitSize(sc.posts, 300, 420), over: t.ink }, t) +
        label(`posts in ${story.year}.<br>One tile = one week.<br><span style="font-weight:400">Darker tiles, busier weeks.</span>`, { x: 520, y: 150, w: 500 }) +
        quilt(sc.weekly, { x: 64, y: 420, cols: 8, cell: 115, gap: 4, fill }) + finish();
    },

    network: (sc, { t }) => L.color(t.pink) + L.block(-200, 380, 900, 900, L.halftone(t.blue, 20, 6), 'border-radius:50%') +
      L.block(520, 0, 560, H, t.yellow, 'mix-blend-mode:multiply') + tag('04 · Network') +
      print(`+${sc.added}`, { x: 64, y: 140, size: fitSize(`+${sc.added}`, 330, 950), under: t.blue, over: t.ink }, t) +
      label('new connections', { x: 64, y: 470, size: 44 }) +
      box(sc.sectors.map((c, i) => `<div style="background:${[t.ink, t.blue, t.paper][i % 3]};color:${i % 3 === 2 ? t.ink : t.paper};padding:22px 26px;font-size:30px;font-weight:700;margin-bottom:14px">${esc(c)}</div>`).join(''), { x: 600, y: 760, w: 420 }) + finish(),

    closing: (sc, { t }) => L.image(bg('riso.desk'), { position: 'center bottom', transform: 'scaleX(-1)' }) + L.block(0, 0, W, Math.round(H * 0.46), t.blue) +
      tag('05 · The story', t.paper) +
      box(esc(sc.title), { x: 64, y: 130, w: 950, family: BLACK, size: 92, lh: 0.95, ls: '-.02em', color: t.paper }) +
      box(sc.chapters.map((c, i) => `<span style="background:${[t.yellow, t.pink, t.paper][i % 3]};padding:12px 18px;font-size:24px;font-weight:700">${esc(c)}</span>`).join(''),
        { x: 64, y: 470, w: 950, style: 'display:flex;gap:12px;flex-wrap:wrap' }) + finish(),

    project: (sc, { t }) => L.color([t.yellow, t.paper, t.pink][sc.art % 3]) + L.block(W - 560, -140, 760, 760, L.halftone(t.blue, 20, 6), 'border-radius:50%') + tag('Project') +
      print(esc(sc.name), { x: 64, y: 300, size: fitSize(sc.name, 240, 860), over: t.ink, under: sc.art % 3 === 2 ? t.yellow : t.pink }, t) +
      L.block(0, 640, W, H - 640, t.blue) + box(esc(sc.what), { x: 64, y: 710, w: 950, size: 66, weight: 700, lh: 1.08, ls: '-.02em', color: t.paper }) +
      box(esc(sc.proof), { x: 64, bottom: 70, w: 900, size: 34, weight: 700, color: t.yellow }) + finish(),

    stat: (sc, { t }) => L.color(t.yellow) + tag(sc.type) + print(esc(sc.fallback.value), { x: 64, y: 260, size: fitSize(sc.fallback.value, 330, 950) }, t) +
      label(`${esc(sc.fallback.label)}<br><span style="font-weight:400">${esc(sc.fallback.sub)}</span>`, { x: 64, y: 640, w: 800, size: 40 }) + finish(),
  },
};
