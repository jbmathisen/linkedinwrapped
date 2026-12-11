// Build carousel decks from the command line: story -> scenes -> theme layouts -> HTML -> PDF (+ PNG per slide).
//
//   node src/render.mjs                                   all themes, all variants, dummy story
//   node src/render.mjs --theme spray --variant lagoon    one theme, one palette
//   node src/render.mjs --story data/story.json --deck full --no-png
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { root, themeIds, loadTheme, buildDeck, htmlToPdf, htmlToPngs } from './core/deck.mjs';

const argv = process.argv.slice(2);
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const flag = (name) => argv.includes('--' + name);

const story = JSON.parse(readFileSync(resolve(root, opt('story', 'examples/dummy-story.json')), 'utf8'));
const onlyThemes = opt('theme')?.split(',');
const onlyVariants = opt('variant')?.split(',');
const order = opt('deck')?.includes(',') ? opt('deck').split(',') : opt('deck') ?? story.deck;

for (const id of themeIds().filter((t) => !onlyThemes || onlyThemes.includes(t))) {
  const theme = await loadTheme(id);
  const variants = Object.keys(theme.variants ?? { default: {} }).filter((v) => !onlyVariants || onlyVariants.includes(v));
  for (const v of variants) {
    const deck = await buildDeck(id, v, story, order);
    if (deck.missing.length) console.warn(`  ${id}: no layout for ${deck.missing.join(', ')}, using stat fallback`);
    const outDir = join(root, 'output', deck.name);
    mkdirSync(outDir, { recursive: true });
    const html = join(outDir, 'deck.html');
    writeFileSync(html, deck.html);
    await htmlToPdf(html, join(outDir, deck.name + '.pdf'));
    if (!flag('no-png')) await htmlToPngs(html, outDir, deck.count);
    console.log(`${deck.name}: ${deck.count} slides -> output/${deck.name}/${deck.name}.pdf`);
  }
}
