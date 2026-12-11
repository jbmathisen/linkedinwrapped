// Build carousel decks: story -> scenes -> theme layouts -> HTML -> PDF (+ PNG per slide).
//
//   node src/render.mjs                                   all themes, all variants, dummy story
//   node src/render.mjs --theme spray --variant lagoon    one theme, one palette
//   node src/render.mjs --story data/story.json --deck full --no-png
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { W, H, googleFonts } from './core/util.mjs';
import { buildScenes, PRESETS } from './core/scenes.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const flag = (name) => argv.includes('--' + name);

const story = JSON.parse(readFileSync(resolve(root, opt('story', 'examples/dummy-story.json')), 'utf8'));
const onlyThemes = opt('theme')?.split(',');
const onlyVariants = opt('variant')?.split(',');

const browser = [process.env.WRAPPED_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find(existsSync);
if (!browser) throw new Error('No Chrome or Edge found. Set WRAPPED_BROWSER to its path.');

// A fresh profile per call stops headless runs from handing off to an already-running browser and exiting early.
const runBrowser = (flags) => {
  const profile = mkdtempSync(join(tmpdir(), 'lw-browser-'));
  try {
    execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`, '--virtual-time-budget=9000', ...flags], { stdio: 'ignore' });
  } finally { try { rmSync(profile, { recursive: true, force: true }); } catch {} }
};

// The browser can exit before the screenshot is flushed to disk; wait until the file exists and stops growing.
function waitForFile(path, timeoutMs = 15000) {
  const until = Date.now() + timeoutMs, nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  let last = -1;
  while (Date.now() < until) {
    const size = existsSync(path) ? statSync(path).size : -1;
    if (size > 0 && size === last) return;
    last = size; nap(150);
  }
  console.warn(`  screenshot missing: ${path}`);
}

const baseCss = `
@page { size: ${W}px ${H}px; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { background: #777; }
.slide { width: ${W}px; height: ${H}px; position: relative; overflow: hidden; break-after: page; }
.slide:last-child { break-after: auto; }
.fill { position: absolute; inset: 0; }
img.bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
body.single .slide { display: none; } body.single .slide.on { display: block; }`;

const themeIds = readdirSync(join(root, 'src/themes')).filter((f) => f.endsWith('.mjs')).map((f) => f.replace('.mjs', ''))
  .filter((id) => !onlyThemes || onlyThemes.includes(id));

for (const id of themeIds) {
  const theme = (await import(pathToFileURL(join(root, 'src/themes', id + '.mjs')).href)).default;
  const variants = Object.keys(theme.variants ?? { default: {} }).filter((v) => !onlyVariants || onlyVariants.includes(v));
  const order = PRESETS[opt('deck')] ?? theme.deck ?? PRESETS.short;
  const { scenes, derived } = buildScenes(story, order);

  for (const v of variants) {
    const t = { ...theme.tokens, ...(theme.variants?.[v] ?? {}) };
    const ctx = { t, story, derived, variant: v };
    const slides = scenes.map((sc) => {
      const layout = theme.scenes[sc.type] ?? theme.scenes.stat;
      if (!theme.scenes[sc.type]) console.warn(`  ${id}: no "${sc.type}" layout, using stat fallback`);
      return layout(sc, ctx);
    });

    const name = variants.length > 1 || v !== 'default' ? `${id}--${v}` : id;
    const outDir = join(root, 'output', name);
    mkdirSync(outDir, { recursive: true });
    const html = join(outDir, 'deck.html');
    writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8"><title>${theme.name} ${v}</title>
${googleFonts(theme.fonts)}<style>${baseCss}${theme.css(t)}</style></head><body>
${slides.map((s, i) => `<section class="slide s-${scenes[i].type}" data-i="${i + 1}">${s}</section>`).join('\n')}
<script>const n=new URLSearchParams(location.search).get('slide');if(n){document.body.classList.add('single');document.querySelector('.slide[data-i="'+n+'"]').classList.add('on');}</script>
</body></html>`);
    const url = pathToFileURL(html).href;
    runBrowser(['--no-pdf-header-footer', `--print-to-pdf=${join(outDir, name + '.pdf')}`, url]);
    if (!flag('no-png')) slides.forEach((_, i) => {
      const png = join(outDir, `slide-${i + 1}.png`);
      rmSync(png, { force: true });
      runBrowser([`--window-size=${W},${H}`, `--screenshot=${png}`, `${url}?slide=${i + 1}`]);
      waitForFile(png);
    });
    console.log(`${name}: ${slides.length} slides -> output/${name}/${name}.pdf`);
  }
}
