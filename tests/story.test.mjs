// The story room: shapes the numbers support, the prompt, reply cleaning and the fact check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseExport, buildBrief } from '../src/parse/linkedin.mjs';
import { ARCHETYPES, GOALS, SCHEMA, buildPrompt, cleanReply, factCheck, mergeStory, supportedArchetypes } from '../src/story/archetypes.mjs';
import { copyCheck } from '../src/story/copy.mjs';
import { cardPool, cardsToOption } from '../src/story/cards.mjs';
import { buildScenes } from '../src/core/scenes.mjs';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../examples/sample-export');
const files = Object.fromEntries(readdirSync(dir).filter((f) => /\.(csv|xlsx)$/.test(f)).map((f) => [f, readFileSync(join(dir, f))]));
const brief = buildBrief(parseExport(files).facts);

test('the sample supports several shapes, and only ones its numbers back', () => {
  const ids = supportedArchetypes(brief).map((a) => a.id);
  for (const id of ['multiplier', 'conversationalist', 'student', 'in-the-room']) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes('honest-year'), 'honest-year needs a falling number');
  assert.ok(!ids.includes('listener'), 'listener needs few posts');
});

test('every goal favours shapes that exist', () => {
  const ids = new Set(ARCHETYPES.map((a) => a.id));
  for (const g of Object.values(GOALS)) for (const id of g.favours) assert.ok(ids.has(id), id);
});

test('the prompt carries the goal, the avoid list, the year and the roles', () => {
  const { system, user } = buildPrompt(brief, { goal: 'thanks', tone: 'humble', avoid: 'my old employer' });
  assert.match(system, /Thank people/);
  assert.match(system, /Never mention, hint at or allude to: my old employer/);
  assert.match(system, /about 2026 only/);
  for (const role of ['Analyst', 'Brand strategist', 'Story editor', 'Copywriter', 'LinkedIn SEO', 'Fact checker']) assert.match(system, new RegExp(role));
  assert.match(user, /"highlights"/);
});

test('rewriting one pitch asks for one option on an unused shape', () => {
  const { system } = buildPrompt(brief, { count: 1, exclude: ['multiplier'] });
  assert.match(system, /exactly 1/);
  assert.doesNotMatch(system, /- multiplier \(/);
});

test('replies are cleaned: fences, missing fields, unknown slides and hashtags', () => {
  const raw = '```json\n' + JSON.stringify({
    analysis: { topFacts: ['a'], audience: 'PMs', remember: 'ships' },
    options: [{ archetype: 'nope', title: 'The year I shipped', deck: ['posts', 'bogus', 'cover', 'events'], caption: 'Line one\nLine two', hashtags: ['#Product Management', 'ai'] }],
  }) + '\n```';
  const { analysis, options: [o] } = cleanReply(raw);
  assert.equal(analysis.audience, 'PMs');
  assert.equal(o.archetype, 'chapter-two');
  assert.deepEqual(o.deck, ['cover', 'posts', 'events', 'closing']);
  assert.equal(o.hook, 'Line one');
  assert.deepEqual(o.hashtags, ['ProductManagement', 'ai']);
  // An old-style reply (a bare options array) still works.
  assert.equal(cleanReply(JSON.stringify([{ title: 'x' }])).analysis, null);
});

test('projects and lines survive cleaning, are fact-checked, and become slides', () => {
  const [o] = cleanReply(JSON.stringify({ options: [{ title: 'x', deck: ['events', 'projects'], projects: [{ name: 'Toolbox', what: 'Cuts 9876 steps' }, { name: 'No text' }], lines: [{ slide: 'events', line: 'To meet people' }, { slide: 'bogus', line: 'x' }] }] })).options;
  assert.deepEqual(o.projects.map((p) => p.name), ['Toolbox']);
  assert.deepEqual(factCheck(o, brief), ['9876']);
  const { scenes } = buildScenes(mergeStory(parseExport(files).facts, o), o.deck);
  assert.deepEqual(scenes.map((s) => s.type), ['cover', 'events', 'project', 'closing']);
  assert.equal(scenes[1].fallback.sub, 'To meet people');
  assert.match(buildPrompt({ ...brief, notesFromYou: 'Built a tool' }).system, /Slides you can use[^\n]*projects/);
  assert.doesNotMatch(buildPrompt({ ...brief, notesFromYou: undefined }).system, /Slides you can use[^\n]*projects/);
});

test('cards from several stories mix into one carousel', () => {
  const { facts } = parseExport(files);
  const { options } = cleanReply({ options: [
    { title: 'A', kicker: 'a', chapters: ['x'], deck: ['events'], projects: [{ name: 'Tool', what: 'Does things' }], lines: [{ slide: 'events', line: 'Why it mattered' }] },
    { title: 'B', kicker: 'b', chapters: [], deck: ['posts'], projects: [{ name: 'tool', what: 'Does things' }], lines: [] }] });
  const pool = cardPool(facts, options), of = (t) => pool.filter((c) => c.type === t);
  assert.equal(of('cover').length, 2);
  assert.equal(of('project').length, 1, 'the same project is offered once');
  assert.equal(of('events')[0].line, 'Why it mattered');
  assert.equal(of('outreach').length, 0, 'the invitation count is not offered unasked');
  const asked = cardPool(facts, [{ ...options[0], deck: ['cover', 'outreach', 'closing'] }]);
  assert.equal(asked.filter((c) => c.type === 'outreach').length, 1, 'a story that tells it keeps it');
  const option = cardsToOption([of('cover')[1], { ...of('project')[0], evil: 'x' }, { ...of('events')[0], line: 'Mine' }, { type: 'bogus' }, of('closing')[0]], { caption: 'Hook\n\nrest' });
  assert.equal(option.caption, 'Hook\n\nrest', 'paragraphs stay apart');
  assert.equal(option.title, 'B');
  assert.ok(!('evil' in option.deck[1]));
  const { scenes } = buildScenes(mergeStory(facts, option), option.deck);
  assert.deepEqual(scenes.map((s) => s.type), ['cover', 'project', 'events', 'closing']);
  assert.equal(scenes[2].fallback.sub, 'Mine');
  assert.equal(scenes[2].fallback.value, buildScenes(mergeStory(facts, options[0]), ['events']).scenes[0].fallback.value, 'numbers come from the export');
});

test('the fact check flags numbers that are not in the brief', () => {
  const ok = { title: 'The year I wrote 412 comments', caption: `87 posts in ${brief.year}, up from 2. 4.7 comments for every post.`, chapters: [] };
  assert.deepEqual(factCheck(ok, brief), []);
  const bad = { title: 'The year I wrote 500 comments', caption: '7777x more reach', chapters: [] };
  assert.deepEqual(factCheck(bad, brief).sort(), ['500', '7777']);
});

test('the schema is strict enough for structured outputs', () => {
  const walk = (s) => { if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort()); Object.values(s.properties).forEach(walk); } if (s.items) walk(s.items); };
  walk(SCHEMA);
});

test('the prompt carries the copywriting rules, and worn-out copy is pointed out', () => {
  assert.match(buildPrompt({ year: 2026 }).system, /How the copywriter works/);
  for (const o of cleanReply(readFileSync(new URL('../examples/sample-stories.json', import.meta.url), 'utf8')).options) assert.deepEqual(copyCheck(o), []);
  const notes = copyCheck({ title: 'My year', hook: 'Thrilled to announce my year', caption: 'What a year — it’s not just posts, it’s a movement. #blessed' });
  assert.equal(notes.length, 6, notes.join(' | '));
});
