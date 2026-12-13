// Can every line of text be read? The deck is drawn once with the text hidden, and each line is compared
// with the picture that would be behind it. Catches covered text before anyone sees the cards.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { W, H } from './util.mjs';
import { root, runBrowser, waitForFile } from './deck.mjs';
import { readPng } from './png.mjs';

const CHUNK = 8; // cards per picture
const EDGE = 24;
// Runs in the page: where each line of text is and in what colour, then the text itself disappears.
const probe = (from) => {
  const out = [];
  for (const [i, s] of [...document.querySelectorAll('.slide')].entries()) {
    const box = s.getBoundingClientRect(), walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim() || n.parentElement.closest('style, script, defs')) continue;
      const r = document.createRange(), css = getComputedStyle(n.parentElement), color = n.parentElement.closest('svg') && css.fill !== 'none' ? css.fill : css.color; r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 4 && q.height > 4) out.push({ card: from + i, text: n.data.trim().slice(0, 60), x: q.x - box.x, y: q.y - box.y, w: q.width, h: q.height, size: parseFloat(css.fontSize), color: color.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0] });
    }
  }
  const pre = document.createElement('pre'); pre.id = 'lines'; pre.hidden = true; pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(out)))); document.body.append(pre);
  const css = document.createElement('style'); css.textContent = 'html,body{margin:0}.slide,.slide *{color:transparent!important}.slide text{fill:transparent!important}'; document.head.append(css);
};
const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// deck: what buildDeck gives. Returns [{ card, text, why }], card counted from 0. An empty list means every line is clear.
export async function unreadable({ head, slides }) {
  mkdirSync(join(root, 'output'), { recursive: true });
  const tmp = mkdtempSync(join(root, 'output/check-')), bad = [];
  try {
    for (let at = 0; at < slides.length; at += CHUNK) {
      const part = slides.slice(at, at + CHUNK), page = join(tmp, 'deck.html'), png = join(tmp, `${at}.png`);
      const html = `${head}<body>${part.join('')}<script>document.fonts.ready.then(()=>(${probe})(${at}))</script></body></html>`;
      writeFileSync(page, html);
      const url = pathToFileURL(page).href, size = `--window-size=${W},${H * part.length}`;
      const [dom] = await Promise.all([runBrowser([size, '--dump-dom', url]), runBrowser([size, `--screenshot=${png}`, url])]);
      const found = dom.match(/<pre id="lines"[^>]*>([^<]*)</)?.[1];
      if (!found || !(await waitForFile(png))) throw new Error('The cards could not be checked for covered text.');
      const pic = readPng(readFileSync(png));
      for (const l of JSON.parse(Buffer.from(found, 'base64').toString('utf8'))) {
        // The letters' own band, without the empty space above and below them.
        const pad = Math.max(0, (l.h - l.size * 0.78) / 2), x0 = Math.round(l.x), x1 = Math.round(l.x + l.w), y0 = Math.round(l.y + pad), y1 = Math.round(l.y + l.h - pad);
        if (x0 < EDGE || x1 > W - EDGE || y0 < EDGE || y1 > H - EDGE) { bad.push({ card: l.card, text: l.text, why: 'is too close to the edge of the card' }); continue; }
        const ink = lum(l.color); let n = 0, low = 0;
        for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { n++; if (contrast(ink, lum(pic.at(x, y + (l.card - at) * H))) < 2.5) low++; }
        if (low / n > 0.02) bad.push({ card: l.card, text: l.text, why: 'sits on a picture' });
      }
    }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return bad;
}

// The same check next to the main thread, so the page stays quick while it runs.
export const unreadableAside = ({ head, slides }) => new Promise((ok, fail) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { deck: { head, slides } } });
  w.once('message', ok); w.once('error', fail); w.once('exit', () => fail(new Error('The check stopped early.')));
});
if (!isMainThread && workerData?.deck) parentPort.postMessage(await unreadable(workerData.deck));
