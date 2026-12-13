// The chat path from start to finish on the sample export, in a throwaway folder, and the extras it can add.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { cleanExtras, countAiChats, githubYear } from '../src/extras.mjs';
import { buildPrompt } from '../src/story/archetypes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = mkdtempSync(join(tmpdir(), 'wrapped-test-'));
const run = (...args) => spawnSync(process.execPath, [join(root, 'src/chat.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, WRAPPED_DATA: dir } });
const json = (name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));

test('read, add and brief put approved extras in the prompt', () => {
  const read = run('read', '--data', join(root, 'examples/sample-export'));
  assert.equal(read.status, 0, read.stderr);
  writeFileSync(join(dir, 'mine.json'), JSON.stringify({ extra: { websitesShipped: 6, secretField: 'SECRET' }, notes: 'Built a small tool' }));
  assert.equal(run('add', '--file', join(dir, 'mine.json')).status, 0);
  assert.equal(run('brief', '--goal', 'thanks', '--avoid', 'the layoffs').status, 0);
  const brief = json('brief.json');
  assert.deepEqual(brief.extraSources, { websitesShipped: 6 });
  assert.equal(brief.notesFromYou, 'Built a small tool');
  const prompt = readFileSync(join(dir, 'story-prompt.md'), 'utf8');
  assert.match(prompt, /Thank people/);
  assert.match(prompt, /the layoffs/);
  assert.doesNotMatch(prompt, /SECRET/);
});

test('an invented number is caught, and nothing is built with it', () => {
  const option = { archetype: 'compounding', title: 'The year of 987 wins', kicker: 'k', chapters: [], deck: ['cover', 'posts', 'closing'], caption: 'c' };
  writeFileSync(join(dir, 'story-options.json'), JSON.stringify({ options: [option] }));
  const check = run('check');
  assert.equal(check.status, 1);
  assert.match(check.stdout, /987/);
  const build = run('build', '--pick', '1', '--style', 'dither');
  assert.equal(build.status, 1);
  assert.match(build.stderr, /987/);
});

test('AI chats are counted per year, for both export formats', () => {
  const gpt = [{ title: 'x', create_time: Date.UTC(2026, 5, 1) / 1000 }, { create_time: Date.UTC(2025, 5, 1) / 1000 }, { create_time: null }];
  const claude = [{ name: 'x', created_at: '2026-03-01T10:00:00Z' }, { created_at: '2026-04-01T10:00:00Z' }];
  assert.equal(countAiChats('conversations.json', Buffer.from(JSON.stringify(gpt)), 2026), 1);
  assert.equal(countAiChats('conversations.json', Buffer.from(JSON.stringify(claude)), 2026), 2);
});

test('extras keep known fields only, and unknown counts stay out', () => {
  assert.deepEqual(cleanExtras({ extra: { githubRepos: '14', aiConversations: 'lots', websitesShipped: -1, x: 1 } }).extra, { githubRepos: 14 });
});

test('text-only extras do not unlock the builder slide', () => {
  const slides = (extraSources) => buildPrompt({ year: 2026, thisYear: { posts: 20 }, extraSources }).system.match(/Slides you can use[^\n]*/)[0];
  assert.doesNotMatch(slides({ aiTopTheme: 'prototyping' }), /builder/);
  assert.match(slides({ websitesShipped: 2 }), /builder/);
});

test('a GitHub username cannot smuggle in a path', async () => {
  await assert.rejects(githubYear(2026, '../orgs/x'), /username/);
});
