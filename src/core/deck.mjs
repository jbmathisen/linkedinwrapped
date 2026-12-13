// Theme + story -> one deck HTML, and HTML -> PDF/PNG through a local Chrome or Edge.
// Shared by the CLI (src/render.mjs) and the onboarding app (server.mjs).
import { readdirSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { W, H, googleFonts } from './util.mjs';
import { buildScenes, PRESETS } from './scenes.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

const BASE_CSS = `
@page { size: ${W}px ${H}px; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #777; }
.slide { width: ${W}px; height: ${H}px; position: relative; overflow: hidden; break-after: page; break-inside: avoid; }
.slide:last-child { break-after: auto; }
.fill { position: absolute; inset: 0; }
img.bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
body.single .slide { display: none; } body.single .slide.on { display: block; }`;

// The main styles, best first. Everything else in src/themes is the backup library and is listed after them.
export const MAIN = ['dither', 'data-poetry', 'swiss-spray', 'horizon'];
const rank = (id) => (MAIN.includes(id) ? MAIN.indexOf(id) : MAIN.length);
export const themeIds = () => readdirSync(join(root, 'src/themes')).filter((f) => f.endsWith('.mjs')).map((f) => f.replace('.mjs', '')).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));

// Fonts ship in assets/fonts (tools/fetch-fonts.mjs), so decks render offline.
// Same relative base as the backgrounds; falls back to Google Fonts if the folder is missing.
const localFonts = existsSync(join(root, 'assets/fonts/fonts.css'));
const fontLinks = (theme) => (localFonts ? '<link rel="stylesheet" href="../../assets/fonts/fonts.css">' : googleFonts(theme.fonts));

export async function loadTheme(id) {
  if (!themeIds().includes(id)) throw new Error(`Unknown theme "${id}"`);
  return (await import(pathToFileURL(join(root, 'src/themes', id + '.mjs')).href)).default;
}

// order: an array of scene types, a preset name, or nothing (theme default).
export async function buildDeck(themeId, variant, story, order) {
  const theme = await loadTheme(themeId);
  const v = variant && theme.variants?.[variant] ? variant : Object.keys(theme.variants ?? { default: {} })[0];
  const seq = Array.isArray(order) && order.length ? order : PRESETS[order] ?? theme.deck ?? PRESETS.short;
  const { scenes, derived } = buildScenes(story, seq);
  const t = { ...theme.tokens, ...(theme.variants?.[v] ?? {}) };
  const ctx = { t, story, derived, variant: v };
  const slides = scenes.map((sc) => (theme.scenes[sc.type] ?? theme.scenes.stat)(sc, ctx));
  const head = `<!doctype html><html><head><meta charset="utf-8"><title>${theme.name} ${v}</title>
${fontLinks(theme)}<style>${BASE_CSS}${theme.css(t)}</style></head>`;
  const sections = slides.map((s, i) => `<section class="slide s-${scenes[i].type}" data-i="${i + 1}">${s}</section>`);
  const html = `${head}<body>
${sections.join('\n')}
<script>const n=new URLSearchParams(location.search).get('slide');if(n){document.body.classList.add('single');document.querySelector('.slide[data-i="'+n+'"]').classList.add('on');}</script>
</body></html>`;
  return { html, head, slides: sections, count: slides.length, variant: v, name: v === 'default' ? themeId : `${themeId}--${v}`, missing: scenes.filter((sc) => !theme.scenes[sc.type]).map((sc) => sc.type) };
}

export const findBrowser = () => [process.env.WRAPPED_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find(existsSync);

const exec = promisify(execFile);

// A fresh profile per call stops headless runs from handing off to an already-running browser and exiting early.
export async function runBrowser(flags) {
  const browser = findBrowser();
  if (!browser) throw new Error('No Chrome or Edge found. Set WRAPPED_BROWSER to its path.');
  const profile = mkdtempSync(join(tmpdir(), 'lw-browser-'));
  try {
    const { stdout } = await exec(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, '--virtual-time-budget=9000', ...flags], { maxBuffer: 1e8 });
    return stdout;
  } finally { try { rmSync(profile, { recursive: true, force: true }); } catch {} }
}

// The browser can exit before a file is flushed to disk; wait until it exists and stops growing.
export async function waitForFile(path, timeoutMs = 15000) {
  const until = Date.now() + timeoutMs;
  let last = -1;
  while (Date.now() < until) {
    const size = existsSync(path) ? statSync(path).size : -1;
    if (size > 0 && size === last) return true;
    last = size;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

export async function htmlToPdf(htmlPath, pdfPath) {
  [htmlPath, pdfPath] = [resolve(htmlPath), resolve(pdfPath)];
  rmSync(pdfPath, { force: true });
  await runBrowser(['--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, pathToFileURL(htmlPath).href]);
  if (!(await waitForFile(pdfPath))) throw new Error('The browser did not write the PDF.');
}

export async function htmlToPngs(htmlPath, outDir, count) {
  [htmlPath, outDir] = [resolve(htmlPath), resolve(outDir)];
  const url = pathToFileURL(htmlPath).href;
  for (let i = 1; i <= count; i++) {
    const png = join(outDir, `slide-${i}.png`);
    rmSync(png, { force: true });
    await runBrowser([`--window-size=${W},${H}`, `--screenshot=${png}`, `${url}?slide=${i}`]);
    if (!(await waitForFile(png))) console.warn(`  screenshot missing: ${png}`);
  }
}
