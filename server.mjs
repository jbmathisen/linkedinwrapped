// LinkedIn Wrapped: the local onboarding app.   npm start   (or: node server.mjs --port 4321 --no-open)
//   --data <path>   hand over an export (a folder, a .zip or a .csv/.xlsx file; repeat for more). The app
//                   reads it here; whoever starts the server never has to open the files.
//
// Runs on 127.0.0.1 only. Your export is parsed in this process and kept in memory and in data/
// (git-ignored). The only thing that ever leaves your machine is the brief you approve in step 2,
// and only to the LLM you pick. API keys are used per request and never written to disk.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, copyFileSync, statSync } from 'node:fs';
import { join, basename, extname, normalize, sep, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { root, MAIN, themeIds, loadTheme, buildDeck, htmlToPdf, findBrowser } from './src/core/deck.mjs';
import { unreadableAside } from './src/core/readable.mjs';
import { parseExport, buildBrief } from './src/parse/linkedin.mjs';
import { ARCHETYPES, TONES, GOALS, buildPrompt, promptFile, cleanReply, factCheck, mergeStory } from './src/story/archetypes.mjs';
import { copyCheck } from './src/story/copy.mjs';
import { readExportPaths } from './src/parse/paths.mjs';
import { cleanExtras, githubYear, askYourAi } from './src/extras.mjs';
import { cardPool, cardsToOption, cleanCards } from './src/story/cards.mjs';
import { PROVIDERS, generateOptions } from './src/story/llm.mjs';

const argv = process.argv.slice(2);
const PORT = Number(argv[argv.indexOf('--port') + 1]) || Number(process.env.PORT) || 4321;
const DATA = resolve(process.env.WRAPPED_DATA ?? join(root, 'data'));
mkdirSync(DATA, { recursive: true });

const state = { files: {}, facts: null, brief: null, options: null, analysis: null };
// The sample person has a folder of their own, so trying the sample never touches your files.
const at = (name) => { const dir = state.isSample ? join(DATA, 'sample') : DATA; mkdirSync(dir, { recursive: true }); return join(dir, name); };
const saveJson = (name, v) => writeFileSync(at(name), JSON.stringify(v, null, 2));
const loadJson = (name) => { try { return JSON.parse(readFileSync(at(name), 'utf8')); } catch { return null; } };

let dataArgs = argv.flatMap((a, i) => (a === '--data' && argv[i + 1] ? [argv[i + 1]] : []));
// Nothing handed over now: carry on with the export a chat already read.
if (!dataArgs.length) dataArgs = (loadJson('session.json')?.data ?? []).filter(existsSync);
// Export files handed over on the command line, the same types as the upload step.
const loadExport = () => { state.files = dataArgs.length ? readExportPaths(dataArgs) : {}; state.handedOver = Object.keys(state.files).length; };
loadExport();
function leaveSample() {
  if (!state.isSample) return;
  Object.assign(state, { isSample: false, facts: null, brief: null, options: null, analysis: null, extra: undefined, optionsFileTime: undefined });
  loadExport();
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.md': 'text/markdown; charset=utf-8' };

function serveFile(res, dir, rel) {
  const path = normalize(join(root, dir, decodeURIComponent(rel)));
  if (!path.startsWith(join(root, dir) + sep) || !existsSync(path) || !statSync(path).isFile()) return send(res, 404, { error: 'Not found' });
  res.writeHead(200, { 'content-type': TYPES[extname(path).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(readFileSync(path));
}
function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}
const readBody = (req, limit = 600 * 1024 * 1024) => new Promise((ok, fail) => {
  const chunks = []; let size = 0;
  req.on('data', (c) => { size += c.length; if (size > limit) { fail(new Error('Upload too large')); req.destroy(); } else chunks.push(c); });
  req.on('end', () => ok(Buffer.concat(chunks))); req.on('error', fail);
});
const json = async (req) => { const b = await readBody(req, 5e6); return b.length ? JSON.parse(b.toString('utf8')) : {}; };

// The agent and copy-paste paths read the same prompt the built-in connectors send.
function writeHandoff(opts = {}) {
  const { system, user } = buildPrompt(state.brief, pickOpts(opts));
  writeFileSync(at('story-prompt.md'), promptFile({ system, user }));
  return `${system}\n\n---\n\n${user}`;
}

const pickOpts = ({ tone, goal, avoid, language }) => ({ tone, goal, avoid: String(avoid ?? '').slice(0, 500), language });
// Every option is checked against the brief: numbers the model wrote that the brief does not contain are flagged.
function keep(reply) {
  state.analysis = reply.analysis ?? state.analysis;
  state.options = reply.options.map((o) => ({ ...o, unverified: state.brief ? factCheck(o, state.brief) : [], notes: copyCheck(o) }));
  saveJson('story-options.json', { analysis: state.analysis, options: state.options });
  state.optionsFileTime = statSync(at('story-options.json')).mtimeMs;
  return { analysis: state.analysis, options: state.options };
}

async function exportDeck(story, theme, variant) {
  const deck = await buildDeck(theme, variant, story, story.deck), dir = join(root, 'output', state.isSample ? `sample-${deck.name}` : deck.name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'deck.html'), deck.html);
  const file = `${state.isSample ? 'sample-' : ''}linkedin-wrapped-${story.year}-${deck.name}.pdf`;
  await htmlToPdf(join(dir, 'deck.html'), join(dir, file));
  return { url: `/output/${basename(dir)}/${file}`, slides: deck.count };
}

// The Carousel step works from what a chat or the page already made: the export, the extras and the story options.
function cardFacts() {
  if (state.facts) return state.facts;
  const session = loadJson('session.json');
  if (!Object.keys(state.files).length && session?.data) state.files = readExportPaths(session.data);
  if (!Object.keys(state.files).length) throw new Error('Add your LinkedIn export first.');
  const mine = cleanExtras((state.isSample ? null : loadJson('extras.json')) ?? {});
  state.facts = parseExport(state.files, { year: session?.year }).facts;
  state.extra = mine.extra; state.brief = buildBrief(state.facts, mine);
  return state.facts;
}
const storyOptions = () => (existsSync(at('story-options.json')) ? cleanReply(readFileSync(at('story-options.json'), 'utf8')).options : []);
const key = (c) => [c.type, c.type === 'project' ? c.name : c.type === 'cover' || c.type === 'closing' ? c.title : ''].join('|').toLowerCase();
// Where a story's cards sit in the pool, in the story's order.
const lineOf = (o, pool) => o.deck.flatMap((t) => (t === 'projects' ? o.projects.map((p) => `project|${p.name}`) : t === 'cover' || t === 'closing' ? `${t}|${o.title}` : `${t}|`)).map((k) => pool.findIndex((c) => key(c) === k.toLowerCase())).filter((i) => i >= 0);
const words = (o) => ({ story: o.title, caption: o.caption, documentTitle: o.documentTitle || o.title, hashtags: o.hashtags });
const WORDS = { story: 90, caption: 3000, documentTitle: 90, name: 80 };
// One carousel, saved in cards.json: every card on offer (pool), the chosen ones in order (mine), and the words of the post.
function cardChoice() {
  const facts = cardFacts(), options = storyOptions(), saved = loadJson('cards.json');
  if (!options.length && !saved) throw new Error('Pick a story first.');
  const fresh = cardPool(facts, options, { extra: state.extra }), pool = saved ? cleanCards(saved.pool) : fresh;
  // New stories bring new cards; the ones already edited stay as they are.
  if (saved) { const have = new Set([...pool.map(key), ...(saved.seen ?? [])]); pool.push(...fresh.filter((c) => !have.has(key(c)))); }
  pool.filter((c) => c.type === 'project').forEach((c, i) => (c.art ??= i));
  const base = { mine: options[0] ? lineOf(options[0], pool) : [], theme: 'dither', variant: 'cobalt', name: facts.person?.name ?? '', ...(options[0] ? words(options[0]) : { story: '', caption: '', documentTitle: '', hashtags: [] }) };
  const { pool: _, seen, ...mine } = saved ?? {};
  return { ...base, ...(saved && !saved.story ? { story: '' } : {}), ...mine, pool, seen: [...new Set([...(seen ?? []), ...fresh.map(key)])] };
}
function keepChoice(c) {
  const pool = cleanCards(c.pool);
  saveJson('cards.json', { pool, mine: (c.mine ?? []).filter((i) => pool[i]), theme: c.theme, variant: c.variant, hashtags: (c.hashtags ?? []).map((h) => String(h).slice(0, 60)).slice(0, 10),
    ...Object.fromEntries(Object.entries(WORDS).map(([k, n]) => [k, String(c[k] ?? '').slice(0, n)])), before: c.before, seen: c.seen });
}
const carousel = () => { const c = cardChoice(); return { ...c, before: !!c.before, captions: storyOptions().map((o) => ({ title: o.title, caption: o.caption })) }; };
const cardStory = ({ cards, name }, post) => mergeStory(cardFacts(), cardsToOption(cards, post), { extra: state.extra, name });
const cardDeck = async (o) => { const story = cardStory(o); return buildDeck(o.theme, o.variant, story, story.deck); };
const LAID = ['mine', 'story', 'caption', 'documentTitle', 'hashtags'];

const routes = {
  'GET /api/cards': async () => carousel(),
  'POST /api/cards': async (req) => { const o = await json(req), old = cardChoice(); keepChoice({ ...old, ...o, before: old.before, seen: old.seen }); return { ok: true }; },
  // Lay out a story from the Story step. What was there is kept, so one click brings it back.
  'POST /api/cards/start': async (req) => {
    const { index } = await json(req), o = storyOptions()[index];
    const c = existsSync(at('cards.json')) || o ? cardChoice() : { pool: cardPool(cardFacts(), [], { extra: state.extra }), theme: 'dither', variant: 'cobalt', name: cardFacts().person?.name };
    const own = { title: 'My year on LinkedIn', kicker: '', deck: ['cover', 'posts', 'network', 'closing'], projects: [], caption: '', hashtags: [] }, story = o ?? own;
    // A title edited in the workspace no longer matches its story, so its cover and ending are offered afresh.
    for (const type of ['cover', 'closing']) if (!c.pool.some((x) => key(x) === `${type}|${story.title}`.toLowerCase())) c.pool.push(...cleanCards([{ ...story, type }]));
    const before = existsSync(at('cards.json')) && c.mine?.length ? Object.fromEntries(LAID.map((k) => [k, c[k]])) : undefined;
    keepChoice({ ...c, ...words(story), mine: lineOf(story, c.pool), before });
    return carousel();
  },
  'POST /api/cards/back': async () => { const c = cardChoice(); if (c.before) keepChoice({ ...c, ...c.before, before: Object.fromEntries(LAID.map((k) => [k, c[k]])) }); return carousel(); },
  'POST /api/cards/preview': async (req) => { const { head, slides } = await cardDeck(await json(req)); return { head, slides }; },
  // Cards whose text cannot be read in this style, so the page can say so before they are chosen.
  'POST /api/cards/readable': async (req) => ({ bad: await unreadableAside(await cardDeck(await json(req))) }),
  'POST /api/cards/check': async (req) => { const { cards } = await json(req); cardFacts(); return { unverified: factCheck(cardsToOption(cards), state.brief) }; },
  'POST /api/cards/build': async () => {
    const c = cardChoice(), cards = c.mine.map((i) => c.pool[i]), option = cardsToOption(cards, c);
    if (!cards.length) throw new Error('Choose at least one card.');
    const story = cardStory({ cards, name: c.name }, c);
    saveJson('story.json', story);
    return { ...(await exportDeck(story, c.theme, c.variant)), unverified: factCheck(option, state.brief) };
  },

  'GET /api/themes': async () => Promise.all(themeIds().map(async (id) => {
    const t = await loadTheme(id);
    return { id, name: t.name, backup: !MAIN.includes(id), variants: Object.keys(t.variants ?? { default: {} }), deck: t.deck,
      thumbs: Object.fromEntries(Object.keys(t.variants ?? { default: {} }).map((v) => [v, existsSync(join(root, 'app/thumbs', `${id}--${v}.jpg`)) ? `/app/thumbs/${id}--${v}.jpg` : null])) };
  })),
  'GET /api/meta': async () => (leaveSample(), { archetypes: ARCHETYPES.map(({ supports, ...a }) => a), tones: Object.keys(TONES), goals: Object.fromEntries(Object.entries(GOALS).map(([k, g]) => [k, g.label])), providers: Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, { label: p.label, baseUrl: p.baseUrl, model: p.model, hasEnvKey: !!process.env[p.keyEnv] }])),
    browser: !!findBrowser(), hasCarousel: existsSync(at('cards.json')), files: Object.keys(state.files).length, handedOver: state.handedOver ? Object.keys(state.files).sort() : null }),

  'POST /api/files': async (req) => {
    const name = decodeURIComponent(req.headers['x-name'] ?? 'upload');
    state.files[name] = await readBody(req);
    return { files: Object.keys(state.files) };
  },
  'POST /api/sample': async () => {
    state.files = {}; state.handedOver = 0; state.isSample = true; state.facts = state.brief = state.options = null;
    // Three ready-made stories, so the sample works from start to finish without an LLM.
    rmSync(at('cards.json'), { force: true }); copyFileSync(join(root, 'examples/sample-stories.json'), at('story-options.json')); state.optionsFileTime = undefined;
    const dir = join(root, 'examples/sample-export');
    for (const f of readdirSync(dir).filter((f) => /\.(csv|xlsx)$/i.test(f))) state.files[f] = readFileSync(join(dir, f));
    return { files: Object.keys(state.files) };
  },
  'POST /api/reset': async (req) => {
    const { forget } = await json(req);
    leaveSample();
    state.files = {}; state.handedOver = 0; state.isSample = false; state.facts = state.brief = state.options = null;
    // Starting over is for another person or export: nothing from the last carousel follows along, but it is set aside, not deleted.
    if (forget) { saveJson('extras.json', cleanExtras()); for (const f of ['cards', 'story-options']) if (existsSync(at(`${f}.json`))) renameSync(at(`${f}.json`), at(`${f}.old.json`)); }
    return { ok: true };
  },

  // Extras an agent already added in the chat, and the question to copy into your own AI.
  'GET /api/extras': async () => ({ ...cleanExtras(state.isSample ? {} : loadJson('extras.json') ?? {}), ask: askYourAi(state.facts?.year ?? new Date().getFullYear()) }),
  // Contacts GitHub, and only when the person presses the button.
  'POST /api/github': async (req) => { const { user, year } = await json(req); return githubYear(year, String(user ?? '').trim() || undefined); },

  'POST /api/analyze': async (req) => {
    const o = await json(req);
    if (!Object.keys(state.files).length) throw new Error('No files yet. Add your export first.');
    const { facts, found, year, years } = parseExport(state.files, { year: o.year });
    if (!facts._posts.length && !facts.stats.newConnections) throw new Error(`No posts or connections found for ${year}. Is this the LinkedIn data export?`);
    state.facts = facts;
    const mine = cleanExtras(o);
    state.brief = buildBrief(facts, { ...o, ...mine });
    state.extra = mine.extra;
    if (!state.isSample) saveJson('extras.json', mine);
    saveJson('brief.json', state.brief);
    writeHandoff(o);
    return { found, year, years, stats: facts.stats, topPost: facts.topPost, career: facts.career, person: facts.person, brief: state.brief };
  },

  'POST /api/prompt': async (req) => { const o = await json(req); if (!state.brief) throw new Error('Analyze your export first.'); return { prompt: writeHandoff(o) }; },
  'POST /api/story/generate': async (req) => {
    const o = await json(req);
    if (!state.brief) throw new Error('Analyze your export first.');
    writeHandoff(o);
    return keep(await generateOptions(state.brief, { ...o, ...pickOpts(o) }));
  },
  // Rewrite one pitch, on a shape the other options do not use.
  'POST /api/story/regenerate': async (req) => {
    const o = await json(req), i = Number(o.index);
    if (!state.brief || !state.options?.[i]) throw new Error('Generate options first.');
    const exclude = state.options.map((x) => x.archetype);
    const { options } = await generateOptions(state.brief, { ...o, ...pickOpts(o), count: 1, exclude });
    const next = [...state.options];
    next[i] = options[0];
    return keep({ analysis: state.analysis, options: next });
  },
  // Agent path: your coding agent writes data/story-options.json; the app picks it up here.
  'GET /api/story/options': async () => {
    const f = at('story-options.json');
    if (!existsSync(f)) return { options: null };
    const updated = statSync(f).mtimeMs;
    if (updated !== state.optionsFileTime) keep(cleanReply(readFileSync(f, 'utf8')));
    return { analysis: state.analysis, options: state.options, updated: state.optionsFileTime };
  },
  // Copy-paste path: whatever the chat answered, pasted in.
  'POST /api/story/options': async (req) => { const { text } = await json(req); return keep(cleanReply(text)); },
};

const server = createServer(async (req, res) => {
  // Only answer requests addressed to this machine, so other websites cannot reach the app through DNS tricks.
  const host = (req.headers.host ?? '').replace(/:\d+$/, '');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) return send(res, 403, { error: 'Local requests only' });
  if (req.method === 'POST' && req.headers.origin && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(req.headers.origin)) return send(res, 403, { error: 'Cross-origin request refused' });
  const url = new URL(req.url, 'http://localhost');
  try {
    const route = routes[`${req.method} ${url.pathname}`];
    if (route) {
      const out = await route(req, url);
      return out?.__html ? send(res, 200, out.__html, 'text/html; charset=utf-8') : send(res, 200, out);
    }
    if (req.method !== 'GET') return send(res, 404, { error: 'Not found' });
    if (url.pathname === '/') return serveFile(res, 'app', 'index.html');
    // The card page is now the Carousel step.
    if (url.pathname === '/cards') { res.writeHead(302, { location: '/#carousel' }); return res.end(); }
    for (const dir of ['app', 'assets', 'output', 'docs']) if (url.pathname.startsWith(`/${dir}/`)) return serveFile(res, dir, url.pathname.slice(dir.length + 2));
    send(res, 404, { error: 'Not found' });
  } catch (e) {
    send(res, e.status && e.status < 500 ? 400 : 500, { error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const n = Object.keys(state.files).length;
  const link = `http://localhost:${PORT}`;
  console.log(`\n  LinkedIn Wrapped is running at ${link}\n` +
    (n ? `  Your export is loaded (${n} file${n > 1 ? 's' : ''}). Open the link and press "Read my year".\n` : dataArgs.length ? '  No .zip, .csv or .xlsx found at the --data path. Add your export on the first page instead.\n' : '') +
    `  Your data stays on this machine. Press Ctrl+C to stop.\n`);
  if (!argv.includes('--no-open') && !process.env.CI) {
    const [cmd, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', link]] : process.platform === 'darwin' ? ['open', [link]] : ['xdg-open', [link]];
    spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});
