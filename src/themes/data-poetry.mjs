// Data poetry (approved): data humanism. Every data point is a mark on paper, annotated in prose.
import { esc, num, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import * as L from '../elements/layers.mjs';
import { box } from '../elements/type.mjs';
import { svg, dayStrokes, radial, spiral, tally, yearLine } from '../elements/charts.mjs';

const MONO = "'IBM Plex Mono', monospace";
const page = (t) => L.paper(t.paper, bg('paper.cotton'));
const folio = (sc, ctx) => box(`${esc(ctx.story.person?.name).toUpperCase()} · ${ctx.story.year} · ${sc.n}/${sc.count}`, { x: 70, bottom: 56, cls: 'mono', size: 17, ls: '.06em' });
const serif = (html, o) => box(html, { family: "'Instrument Serif', serif", lh: 1, ls: '-.01em', ...o });

export default {
  id: 'data-poetry',
  name: 'Data poetry',
  fonts: ['Instrument Serif:ital@0;1', 'IBM Plex Mono:wght@400;500'],
  deck: ['cover', 'reach', 'network', 'builder', 'closing'],
  tokens: { paper: '#F1EADB', ink: '#2B2620', red: '#C2410C', ochre: '#B8892B', mute: '#8A7F70' },
  css: (t) => `.slide { color: ${t.ink}; font-family: 'Instrument Serif', serif; }
    .mono { font-family: ${MONO}; font-size: 19px; line-height: 1.5; color: ${t.mute}; }
    i { font-style: italic; }`,

  scenes: {
    cover: (sc, ctx) => {
      const { t, derived, story } = ctx;
      return page(t) + serif(`A year,<br><i>in ${story.stats.posts} marks.</i>`, { x: 70, y: 120, w: 900, size: 128 }) +
        svg(dayStrokes(derived.days, { ink: t.ink, accent: t.red, mute: t.ink }) +
          `<text x="70" y="532" font-family="IBM Plex Mono" font-size="17" fill="${t.mute}">JANUARY → JUNE</text>
           <text x="70" y="862" font-family="IBM Plex Mono" font-size="17" fill="${t.mute}">JULY → DECEMBER</text>`) +
        box('each red stroke is a day you posted · longer = more posts · dots are quiet days', { x: 70, y: 1190, w: 700, cls: 'mono' }) + folio(sc, ctx);
    },

    reach: (sc, ctx) => {
      const { t } = ctx, cx = W / 2, cy = 700;
      const r = radial(sc.weekly, { cx, cy, ink: t.ink, accent: t.red });
      const { x: px, y: py } = r.peak, max = Math.max(...sc.weekly);
      return page(t) + serif('<i>Who was listening</i>', { x: 70, y: 90, size: 72 }) +
        svg(r.svg + `<path d="M${px.toFixed(0)} ${py.toFixed(0)} C ${px + 60} ${py - 40}, ${px + 120} ${py - 20}, 980 ${py - 90}" fill="none" stroke="${t.red}" stroke-width="1"/>
          <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-family="Instrument Serif" font-size="64" fill="${t.ink}">${num(sc.impressions)}</text>
          <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="IBM Plex Mono" font-size="16" fill="${t.mute}">IMPRESSIONS</text>`) +
        box(`week ${r.peak.i + 1}<br>your top post<br>${num(max)} people`, { right: 70, y: Math.round(py - 190), w: 250, align: 'right', cls: 'mono', color: t.red }) +
        serif(`Most weeks a few hundred people listened.<br><i>One week, almost ${num(Math.round(max / 1000) * 1000)} did.</i>`, { x: 70, y: 1100, w: 900, size: 44, lh: 1.2 }) + folio(sc, ctx);
    },

    network: (sc, ctx) => {
      const { t } = ctx, cols = [t.ink, t.red, t.ochre];
      return page(t) + serif(`${sc.added} new people<br><i>walked into your year.</i>`, { x: 70, y: 90, w: 900, size: 86 }) +
        svg(spiral(sc.added, { cx: W / 2, cy: 640, colors: cols })) +
        `<div class="mono" style="position:absolute;left:70px;top:1000px;display:flex;gap:40px">${sc.sectors.map((c, i) =>
          `<span><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${cols[i]};margin-right:8px"></span>${esc(c)}</span>`).join('')}</div>` +
        serif(`You now know ${num(sc.total)} people here.<br><i>${sc.endorsements} of them vouched for your ${esc(String(sc.topSkill).toLowerCase())}.</i>`, { x: 70, y: 1070, w: 900, size: 40, lh: 1.25 }) + folio(sc, ctx);
    },

    builder: (sc, ctx) => {
      const { t } = ctx, x = sc.extra;
      const line = yearLine(sc.career, { ink: t.ink, accent: t.red, mute: t.mute, font: 'IBM Plex Mono' });
      const rows = [[x.githubRepos, 'repositories', t.ink, 1], [x.websitesShipped, 'websites shipped', t.red, 1], [x.aiConversations, 'conversations with AI', t.ochre, 30]].filter((r) => r[0]);
      return page(t) + serif('<i>The shape of the year</i>', { x: 70, y: 90, size: 72 }) +
        svg(line.svg + rows.map(([n, , c, per], i) => tally(Math.round(n / per), { x: 90, y: 640 + i * 190, color: c })).join('')) +
        line.pins.map((p) => box(esc(p.what), { x: Math.min(p.x - 10, 760), y: p.y, w: 300, cls: 'mono', color: t.ink })).join('') +
        rows.map(([n, label, , per], i) => serif(`${num(n)} ${label}${per > 1 ? ` <span class="mono">(one mark = ${per})</span>` : ''}`, { x: 70, y: 570 + i * 190, size: 40 })).join('') + folio(sc, ctx);
    },

    closing: (sc, ctx) => {
      const { t, story } = ctx, s = story.stats;
      return page(t) + serif(`You wrote most on ${esc(s.busiestWeekday)}s,<br><i>just before eight.</i><br><br>You posted ${s.posts} times,<br>after ${s.postsPrevYear} the year before.<br><br><i style="color:${t.red}">${esc(sc.title)}.</i>`,
        { x: 70, y: 150, w: 940, size: 66, lh: 1.18 }) +
        box('made with linkedinwrapped · open source · your data stayed on your machine', { x: 70, y: 1150, w: 800, cls: 'mono' }) + folio(sc, ctx);
    },

    stat: (sc, ctx) => page(ctx.t) + serif(esc(sc.fallback.value), { x: 70, y: 300, size: 260 }) +
      serif(`<i>${esc(sc.fallback.label)}</i><br>${esc(sc.fallback.sub)}`, { x: 70, y: 640, w: 900, size: 56, lh: 1.2 }) + folio(sc, ctx),
  },
};
