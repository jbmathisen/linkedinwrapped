// Text must stay clear of pictures and edges in the main styles, also when it is as long as the card picker allows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAIN, buildDeck, findBrowser } from '../src/core/deck.mjs';
import { unreadable } from '../src/core/readable.mjs';
import { cardsToOption } from '../src/story/cards.mjs';
import { mergeStory } from '../src/story/archetypes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const facts = JSON.parse(readFileSync(join(root, 'examples/dummy-story.json'), 'utf8'));
const skip = findBrowser() ? false : 'needs Chrome or Edge';
const words = (n) => 'a tool that helps people plan the work they share and see what comes next without asking twice every single day '.repeat(3).slice(0, n).trim();
const numbers = ['posts', 'rhythm', 'network', 'builder', 'conversation', 'generosity', 'learning', 'curiosity', 'events', 'milestone'];
const cards = (long) => [
  { type: 'cover', title: long ? 'The year I stopped talking about tools and started building them with other people' : 'A short year', kicker: words(long ? 150 : 20) },
  ...[0, 1, 2].map(() => ({ type: 'project', name: long ? 'Neighbourhood Planner' : 'Kiln', what: words(long ? 128 : 30), proof: words(long ? 66 : 12) })),
  ...numbers.map((type) => ({ type, line: words(long ? 105 : 18) })),
  { type: 'closing', title: long ? 'The year I stopped talking about tools and started building them' : 'A short year', chapters: [1, 2, 3].map(() => words(long ? 60 : 14)), cta: words(long ? 120 : 30) },
];

test('covered text is noticed', { skip }, async () => {
  const head = '<!doctype html><html><head><style>.slide{width:1080px;height:1350px;position:relative;overflow:hidden;background:#fff}p{position:absolute;left:80px;top:600px;font:700 60px sans-serif;margin:0;color:#000}i{position:absolute;inset:620px 500px 0 0;background:#111}</style></head>';
  const slide = (art) => `<section class="slide">${art}<p>Can you read this line?</p></section>`;
  assert.deepEqual((await unreadable({ head, slides: [slide(''), slide('<i></i>')] })).map((b) => b.card), [1]);
});

for (const id of MAIN) for (const long of [false, true]) test(`${id}: ${long ? 'long' : 'short'} text is readable`, { skip }, async () => {
  const story = mergeStory(facts, cardsToOption(cards(long)), {});
  assert.deepEqual(await unreadable(await buildDeck(id, undefined, story, story.deck)), []);
});
