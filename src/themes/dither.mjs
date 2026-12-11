// Dither: public-domain antiquity, 1-bit Atkinson dithered, under retro OS windows.
// Backgrounds are black/white PNGs recolored per palette with an SVG filter; charts are filled
// with dither patterns instead of flat tones, so data and image share one pixel grammar.
import { esc, num, k, W, H } from '../core/util.mjs';
import { bg } from '../core/assets.mjs';
import { box } from '../elements/type.mjs';

const SERIF = "'EB Garamond', serif", PIXEL = "'VT323', monospace", UI = "'Silkscreen', monospace";
const ch = (hex, i) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);

// 1-bit plate: black -> t.dark, white -> t.light.
const plate = (id, t, p, { transform = '' } = {}) => `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <filter id="${p}duo" color-interpolation-filters="sRGB"><feComponentTransfer>${[0, 1, 2].map((i) => `<feFunc${'RGB'[i]} type="table" tableValues="${ch(t.dark, i)} ${ch(t.light, i)}"/>`).join('')}</feComponentTransfer></filter>
  <image href="${bg(id)}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" style="image-rendering:pixelated" filter="url(#${p}duo)" transform="${transform}"/></svg>`;

// Dither fills, 0 = paper .. 4 = solid ink.
const dpat = (lvl, t) => [
  `background:${t.light}`,
  `background:radial-gradient(${t.dark} 1px, ${t.light} 1.4px) 0 0/5px 5px`,
  `background:repeating-conic-gradient(${t.dark} 0 25%, ${t.light} 0 50%) 0 0/4px 4px`,
  `background:radial-gradient(${t.light} 1px, ${t.dark} 1.4px) 0 0/5px 5px`,
  `background:${t.dark}`,
][Math.max(0, Math.min(4, lvl))];

// Retro window: striped title bar, close box, hard drop shadow.
const win = (title, inner, t, { x, y, w, right, bottom, pad = '18px 22px' }) => {
  const pos = [x !== undefined && `left:${x}px`, y !== undefined && `top:${y}px`, right !== undefined && `right:${right}px`, bottom !== undefined && `bottom:${bottom}px`].filter(Boolean).join(';');
  return `<div style="position:absolute;${pos};width:${w}px;background:${t.light};color:${t.dark};border:3px solid ${t.dark};box-shadow:8px 8px 0 ${t.shadow}">
    <div style="position:relative;height:34px;border-bottom:3px solid ${t.dark};background:repeating-linear-gradient(0deg, ${t.dark} 0 2px, ${t.light} 2px 5px);display:flex;align-items:center;justify-content:center">
      <span style="position:absolute;left:10px;top:6px;width:20px;height:20px;border:3px solid ${t.dark};background:${t.light}"></span>
      <span style="background:${t.light};padding:0 14px;font-family:${UI};font-size:17px;line-height:34px">${title}</span></div>
    <div style="padding:${pad}">${inner}</div></div>`;
};

const menubar = (t, story, right) => `<div style="position:absolute;left:0;top:0;width:${W}px;height:44px;background:${t.light};color:${t.dark};border-bottom:3px solid ${t.dark};display:flex;align-items:center;gap:30px;padding:0 24px;font-family:${UI};font-size:17px">
  <span style="font-size:22px">✦</span><span>Wrapped</span><span>File</span><span>Year</span><span>Story</span><span style="margin-left:auto">${right ?? story.year}</span></div>`;

const big = (text, o) => box(text, { family: PIXEL, lh: 0.8, nowrap: true, ...o });
const serif = (html, o) => box(html, { family: SERIF, lh: 1.02, ls: '-.01em', ...o });
const row = (a, b) => `<div style="display:flex;justify-content:space-between;gap:16px"><span>${a}</span><span>${b}</span></div>`;
const counter = (sc) => `${sc.n}/${sc.count}`;

export default {
  id: 'dither',
  name: 'Dither',
  fonts: ['EB Garamond:ital,wght@0,500;1,500', 'VT323', 'Silkscreen'],
  deck: ['cover', 'reach', 'posts', 'rhythm', 'topPost', 'network', 'builder', 'closing'],
  tokens: {},
  variants: {
    // Classic 1-bit screen: near-black and warm paper, one signal orange.
    mac: { dark: '#0E0E0E', light: '#ECE9DF', shadow: '#0E0E0E', accent: '#FF4A1C' },
    // Blueprint ink on paper.
    cobalt: { dark: '#1630D8', light: '#F1EEE6', shadow: '#1630D8', accent: '#FFFFFF' },
    // Green phosphor terminal.
    phosphor: { dark: '#050A05', light: '#8CFF6E', shadow: '#000000', accent: '#8CFF6E' },
  },
  css: (t) => `.slide { background: ${t.dark}; color: ${t.light}; font-family: ${UI}; } i { font-style: italic; }`,

  scenes: {
    cover: (sc, { t, story }) => plate('dither.herakles', t, 's1') + menubar(t, story, counter(sc)) +
      serif(`LinkedIn<br><i>Wrapped</i>`, { x: 56, y: 92, size: 150, color: t.light, lh: 0.9 }) +
      big(String(sc.year), { right: 48, y: 110, size: 230, color: t.light }) +
      win('README.TXT', `<div style="font-family:${SERIF};font-size:34px;line-height:1.1;margin-bottom:12px"><i>${esc(sc.title)}.</i></div>${row('owner', esc(story.person?.name))}${row('period', `jan–dec ${story.year}`)}`, t,
        { right: 48, bottom: 64, w: 470, pad: '18px 22px;font-size:15px;line-height:1.7' }),

    reach: (sc, { t, story }) => {
      const max = Math.max(...sc.weekly), step = 960 / sc.weekly.length;
      const bars = sc.weekly.map((v, i) => { const h = Math.max(6, Math.round(((v / max) * 150) / 6) * 6); return `<div style="position:absolute;bottom:0;left:${(i * step).toFixed(1)}px;width:${(step - 4).toFixed(1)}px;height:${h}px;${v === max ? `background:${t.accent}` : dpat(4, { ...t, dark: t.light })}"></div>`; }).join('');
      return plate('dither.audience', t, 's2') + menubar(t, story, counter(sc)) +
        big(num(sc.membersReached), { x: 50, y: 90, size: 250, color: t.light }) +
        serif(`<i>people heard you this year.</i>`, { x: 60, y: 300, size: 60, color: t.light }) +
        `<div style="position:absolute;left:60px;top:400px;width:960px;height:150px">${bars}</div>` +
        box(`${num(sc.impressions)} impressions · 52 weeks · peak week ${sc.weekly.indexOf(max) + 1}`, { x: 60, y: 566, size: 15, color: t.light });
    },

    posts: (sc, { t, story }) => {
      const cells = sc.weekly.map((v) => `<div style="width:38px;height:38px;border:2px solid ${t.dark};${dpat(v, t)}"></div>`).join('');
      return plate('dither.kouros-void', t, 's3') + menubar(t, story, counter(sc)) +
        big(sc.posts, { x: 40, y: 80, size: 520, color: t.light }) +
        serif(`posts. <i>Up from ${sc.prev}.</i>`, { x: 60, y: 520, size: 64, color: t.light }) +
        win('CALENDAR.APP', `<div style="display:grid;grid-template-columns:repeat(13,38px);gap:5px">${cells}</div>
          <div style="font-size:14px;margin-top:14px">one square = one week · denser = more posts · streak ${sc.streak} wks</div>`, t, { x: 56, bottom: 70, w: 620 });
    },

    rhythm: (sc, { t, story }) => {
      const m = sc.hourWeek, max = Math.max(...m.flat());
      const grid = m.map((r, d) => `<div style="display:flex;gap:3px;align-items:center"><span style="width:44px;font-size:13px">${'MTWTFSS'[d]}</span>${r.map((v) => `<div style="width:22px;height:22px;${dpat(Math.round((v / max) ** 0.6 * 4), t)}"></div>`).join('')}</div>`).join('<div style="height:3px"></div>');
      return plate('dither.celestial', t, 's4') + menubar(t, story, esc(sc.hour)) +
        serif(`You wrote at <i>${esc(sc.hour)}</i>,<br>mostly on ${esc(sc.weekday)}s.`, { x: 60, y: 100, size: 84, color: t.light }) +
        win('CLOCK.APP — 7 × 24', grid + `<div style="display:flex;justify-content:space-between;margin:10px 0 0 47px;font-size:13px"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>`, t, { right: 48, y: 360, w: 680 });
    },

    topPost: (sc, { t, story }) => plate('dither.herakles-sliced', t, 's5') + menubar(t, story, counter(sc)) +
      big(num(sc.impressions), { x: 50, y: 80, size: 200, color: t.light, style: `background:${t.dark};padding:6px 14px 0` }) +
      box('views on one post', { x: 50, y: 262, size: 17, color: t.dark, style: `background:${t.light};padding:4px 14px` }) +
      win('TOP_POST.TXT', `<div style="font-family:${SERIF};font-size:54px;line-height:1.04"><i>“${esc(sc.hook)}”</i></div>
        <div style="display:flex;gap:28px;margin-top:18px;font-size:16px"><span>♥ ${num(sc.reactions)}</span><span>✎ ${num(sc.comments)}</span><span>◉ ${num(sc.impressions)}</span></div>`, t, { x: 56, bottom: 64, w: 968 }),

    network: (sc, { t, story }) => plate('dither.capital', t, 's6') + menubar(t, story, counter(sc)) +
      win('NETWORK.DB', `<div style="font-family:${PIXEL};font-size:150px;line-height:.8">+${sc.added}</div>
        <div style="font-family:${SERIF};font-size:34px;margin:8px 0 14px"><i>new connections, ${num(sc.total)} in all.</i></div>
        ${sc.sectors.map((s, i) => `<div style="display:flex;gap:12px;align-items:center;margin-top:8px;font-size:16px"><div style="width:${180 - i * 50}px;height:20px;${dpat(4 - i, t)};border:2px solid ${t.dark}"></div>${esc(s)}</div>`).join('')}
        <div style="font-size:14px;margin-top:14px">${sc.endorsements} endorsed you for ${esc(sc.topSkill)}</div>`, t, { x: 56, bottom: 64, w: 520 }),

    builder: (sc, { t, story }) => {
      const x = sc.extra, items = [[x.githubRepos, 'repositories', 20], [x.websitesShipped, 'websites shipped', 10], [x.aiConversations, 'AI conversations', 1000]].filter((r) => r[0]);
      return plate('dither.workshop', t, 's7') + menubar(t, story, counter(sc)) +
        win('BUILD.LOG', items.map(([n, label, cap]) => `<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;font-size:16px"><span>${label}</span><span style="font-family:${PIXEL};font-size:40px;line-height:.8">${num(n)}</span></div>
            <div style="height:22px;border:2px solid ${t.dark};margin-top:4px"><div style="height:100%;width:${Math.min(100, (n / cap) * 100)}%;${dpat(2, t)}"></div></div></div>`).join('') +
          sc.career.map((e) => `<div style="font-size:14px;line-height:1.7">&gt; ${esc(e.when)} · ${esc(e.what)}</div>`).join(''), t, { x: 140, y: 380, w: 800 });
    },

    closing: (sc, { t, story }) => plate('dither.polyhedron', t, 's8') + menubar(t, story, counter(sc)) +
      serif(`<span style="background:${t.dark};padding:0 14px;-webkit-box-decoration-break:clone;box-decoration-break:clone"><i>${esc(sc.title)}.</i></span>`, { x: 46, y: 96, w: 980, size: 96, color: t.light, lh: 1.08 }) +
      win('CHAPTERS', sc.chapters.map((c, i) => `<div style="font-size:16px;line-height:2">${String(i + 1).padStart(2, '0')}&nbsp;&nbsp;${esc(c)}</div>`).join('') +
        `<div style="font-size:12px;margin-top:10px;opacity:.75">made with linkedinwrapped · open source · imagery after CC0 works, The Met</div>`, t, { x: 56, bottom: 64, w: 560 }),

    stat: (sc, { t, story }) => plate('dither.horse', t, `s${sc.n}`) + menubar(t, story, counter(sc)) +
      win(String(sc.type).toUpperCase(), `<div style="font-family:${PIXEL};font-size:200px;line-height:.8">${esc(sc.fallback.value)}</div><div style="font-family:${SERIF};font-size:36px"><i>${esc(sc.fallback.label)}</i></div><div style="font-size:14px">${esc(sc.fallback.sub)}</div>`, t, { x: 56, y: 120, w: 620 }),
  },
};
