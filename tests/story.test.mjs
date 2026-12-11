// The story room: shapes the numbers support, the prompt, reply cleaning and the fact check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseExport, buildBrief } from '../src/parse/linkedin.mjs';
import { ARCHETYPES, GOALS, SCHEMA, buildPrompt, cleanReply, factCheck, supportedArchetypes } from '../src/story/archetypes.mjs';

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
