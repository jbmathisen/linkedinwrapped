// LinkedIn Wrapped from a chat: the same steps as the web page, as short commands an agent runs for the person.
//
//   npm run wrapped -- styles                                  the looks to choose from
//   npm run wrapped -- read --data <export> [--year 2026]      read the export, show the year in numbers
//   npm run wrapped -- github [--user <name>]                  add GitHub counts (ask the person first)
//   npm run wrapped -- ai-chats --file <export.zip|.json>      count AI chats from a ChatGPT or Claude export
//   npm run wrapped -- add --file <json>                       add { extra: {…}, notes: "…" } the person approved
//   npm run wrapped -- brief [--goal g --tone t --avoid "…"]   write data/story-prompt.md, the prompt to answer
//   npm run wrapped -- check                                   check data/story-options.json against the numbers
//   npm run wrapped -- build --pick 1 --style dither [--palette cobalt]   make the PDF
//
// Everything is kept in data/ (git-ignored) and shared with the web page. Set WRAPPED_DATA to use another folder.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';
import { root, MAIN, themeIds, loadTheme, buildDeck, htmlToPdf, htmlToPngs } from './core/deck.mjs';
import { unreadable } from './core/readable.mjs';
import { readExportPaths } from './parse/paths.mjs';
import { parseExport, buildBrief } from './parse/linkedin.mjs';
import { GOALS, TONES, buildPrompt, promptFile, cleanReply, factCheck, mergeStory } from './story/archetypes.mjs';
import { copyCheck } from './story/copy.mjs';
import { cleanExtras, githubYear, countAiChats } from './extras.mjs';

const [cmd, ...argv] = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : undefined; };
const DATA = resolve(process.env.WRAPPED_DATA ?? join(root, 'data'));
// Slides find their fonts and artwork relative to output/<deck>/, so decks always go there.
const outDir = (deck) => join(root, 'output', process.env.WRAPPED_DATA ? `${basename(DATA)}-${deck}` : deck);
mkdirSync(DATA, { recursive: true });
const at = (name) => join(DATA, name);
const load = (name) => (existsSync(at(name)) ? JSON.parse(readFileSync(at(name), 'utf8')) : null);
const save = (name, v) => writeFileSync(at(name), JSON.stringify(v, null, 2));
const say = (...lines) => console.log(lines.join('\n'));

function year() {
  const s = load('session.json');
  if (!s) throw new Error('Read the export first: npm run wrapped -- read --data <path>');
  const files = readExportPaths(s.data);
  if (!Object.keys(files).length) throw new Error('The export is no longer where it was. Run read again with its new path.');
  const parsed = parseExport(files, { year: s.year }), mine = cleanExtras(load('extras.json') ?? {});
  const { facts } = parsed;
  if (!facts._posts.length && !facts.stats.newConnections) throw new Error(`No posts or connections found for ${parsed.year}. Is this the LinkedIn data export?`);
  return { ...parsed, session: s, ...mine, brief: buildBrief(facts, mine) };
}
function addExtra(extra, notes) {
  const old = load('extras.json') ?? {};
  const next = cleanExtras({ extra: { ...old.extra, ...extra }, notes: notes ?? old.notes });
  save('extras.json', next);
  return next;
}
const prompt = (y) => {
  save('brief.json', y.brief);
  writeFileSync(at('story-prompt.md'), promptFile(buildPrompt(y.brief, y.session.story)));
};

const commands = {
  async styles() {
    say('Show the person docs/screenshots/style-picker.jpg and let them choose.', '');
    for (const id of themeIds()) { if (id === themeIds()[MAIN.length]) say('', 'Backup library, only if they ask for more:'); const t = await loadTheme(id), v = Object.keys(t.variants ?? {}); say(`${t.name}: --style ${id}${v.length > 1 ? `   palettes: ${v.join(', ')}` : ''}`); }
  },
  async read() {
    const data = argv.flatMap((a, i) => (a === '--data' && argv[i + 1] ? [resolve(argv[i + 1])] : [])), old = load('session.json');
    if (!data.length) throw new Error('Say where the export is: read --data <folder, .zip or files>');
    if (!Object.keys(readExportPaths(data)).length) throw new Error('No .zip, .csv or .xlsx found there.');
    // Another export is another person or year: start clean, so nothing from the last one follows along.
    const same = data.some((d) => old?.data?.includes(d));
    if (!same) for (const f of ['extras.json', 'story-options.json', 'story.json', 'cards.json']) rmSync(at(f), { force: true });
    save('session.json', { data, year: Number(opt('year')) || undefined, story: same ? old.story : {} });
    const y = year(), s = y.facts.stats;
    prompt(y);
    say(`Year: ${y.year} (also in the export: ${y.years.filter((x) => x !== y.year).join(', ') || 'none'})`, '', 'Most surprising:', ...(y.facts.highlights ?? []).slice(0, 5).map((h) => `- ${h.fact}`), '',
      `Impressions and reach: ${s.impressions ? 'included' : 'not in this export. They need the Creator Analytics .xlsx (LinkedIn: Me > Posts & Activity > post analytics > Export). Optional; add it with another --data.'}`,
      '', 'Next: ask about GitHub and a summary of their year (AGENTS.md, step 2).');
  },
  async github() {
    const y = year(), g = await githubYear(y.year, opt('user'));
    addExtra(g.extra);
    say(`From ${g.source}, ${y.year}: ${g.extra.githubRepos} new repositories${g.extra.githubCommits ? `, ${g.extra.githubCommits} commits` : ''}${g.extra.githubTopLanguage ? `, mostly ${g.extra.githubTopLanguage}` : ''}.`);
  },
  async 'ai-chats'() {
    const file = resolve(opt('file') ?? ''), y = year(), n = countAiChats(basename(file), readFileSync(file), y.year);
    addExtra({ aiConversations: n });
    say(`${n} AI conversations started in ${y.year}.`);
  },
  async add() {
    const { extra, notes } = JSON.parse(readFileSync(resolve(opt('file') ?? ''), 'utf8'));
    const saved = addExtra(extra, notes);
    say('Saved:', JSON.stringify(saved, null, 2));
  },
  async brief() {
    const s = load('session.json') ?? year(), goal = opt('goal') ?? s.story?.goal ?? 'celebrate', tone = opt('tone') ?? s.story?.tone ?? 'proud';
    if (!GOALS[goal]) throw new Error(`Goals: ${Object.entries(GOALS).map(([k, g]) => `${k} (${g.label})`).join(', ')}`);
    if (!TONES[tone]) throw new Error(`Tones: ${Object.keys(TONES).join(', ')}`);
    save('session.json', { ...s, story: { goal, tone, avoid: opt('avoid') ?? s.story?.avoid ?? '', language: opt('language') ?? s.story?.language } });
    prompt(year());
    say(`Wrote ${at('story-prompt.md')}`, `Answer it with JSON only, saved as ${at('story-options.json')}, then run: npm run wrapped -- check`);
  },
  async check() {
    if (!existsSync(at('story-options.json'))) throw new Error('No data/story-options.json yet.');
    const { brief } = year(), { options } = cleanReply(readFileSync(at('story-options.json'), 'utf8'));
    let wrong = 0;
    options.forEach((o, i) => {
      const bad = factCheck(o, brief); wrong += bad.length;
      say(`${i + 1}. ${o.title}`, `   ${o.kicker}`, `   Slides: ${o.deck.join(', ')}`, bad.length ? `   NOT IN THE DATA, fix before showing: ${bad.join(', ')}` : '   All numbers are in the data.', ...copyCheck(o).map((n) => `   Rewrite: ${n}`));
    });
    if (wrong) process.exitCode = 1;
  },
  async build() {
    const style = opt('style'), pick = Number(opt('pick') ?? 1);
    if (!themeIds().includes(style)) throw new Error(`Pick a style: ${themeIds().join(', ')}`);
    const y = year(), option = cleanReply(readFileSync(at('story-options.json'), 'utf8')).options[pick - 1];
    if (!option) throw new Error(`There is no story ${pick}.`);
    const bad = factCheck(option, y.brief);
    if (bad.length) throw new Error(`These numbers are not in the data: ${bad.join(', ')}. Fix data/story-options.json first.`);
    const theme = await loadTheme(style), palettes = Object.keys(theme.variants ?? { default: {} }), palette = opt('palette') ?? palettes[0];
    if (!palettes.includes(palette)) throw new Error(`Palettes for ${style}: ${palettes.join(', ')}`);
    const story = mergeStory(y.facts, option, { extra: y.extra });
    save('story.json', story);
    const deck = await buildDeck(style, palette, story, story.deck), dir = outDir(deck.name), pdf = join(dir, `linkedin-wrapped-${story.year}-${deck.name}.pdf`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'deck.html'), deck.html);
    await htmlToPdf(join(dir, 'deck.html'), pdf);
    await htmlToPngs(join(dir, 'deck.html'), dir, deck.count);
    writeFileSync(join(dir, 'caption.txt'), `${story.caption}\n\n${story.post.hashtags.map((h) => '#' + h).join(' ')}\n`);
    say(`PDF (${deck.count} slides): ${pdf}`, `Slides as images: ${dir}`, `Document title: ${story.post.documentTitle}`, `Caption: ${join(dir, 'caption.txt')}`, '', 'Look at every slide image before you show the person.');
    const hard = await unreadable(deck);
    if (hard.length) { say('', 'HARD TO READ, shorten the text or fix the style before showing:', ...hard.map((b) => `- Slide ${b.card + 1}: "${b.text}" ${b.why}`)); process.exitCode = 1; }
  },
};

if (!commands[cmd]) { say(`Commands: ${Object.keys(commands).join(', ')}. See the top of src/chat.mjs.`); process.exitCode = cmd ? 1 : 0; }
else try { await commands[cmd](); } catch (e) { console.error(e.message); process.exitCode = 1; }
