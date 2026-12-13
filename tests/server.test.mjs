// Trying the sample person must never change, or show up in, someone's own carousel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('the sample stays out of your own files and cards', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wrapped-')), mine = join(dir, 'export'), port = 4700 + (process.pid % 200), url = `http://127.0.0.1:${port}`;
  // "Your" export: the sample without the analytics file, so a card built on that file can only come from the sample.
  cpSync(join(root, 'examples/sample-export'), mine, { recursive: true, filter: (f) => !/\.xlsx$/i.test(f) });
  writeFileSync(join(dir, 'session.json'), JSON.stringify({ data: [mine] }));
  const option = { archetype: 'chapter-two', title: 'Mine', kicker: 'k', chapters: ['a'], projects: [], lines: [], deck: ['cover', 'posts', 'closing'], caption: 'c', documentTitle: 't', hashtags: [] };
  writeFileSync(join(dir, 'story-options.json'), JSON.stringify({ analysis: {}, options: [option, { ...option, title: 'Second', caption: 'c2' }, option] }));
  const server = spawn(process.execPath, [join(root, 'server.mjs'), '--no-open', '--port', String(port)], { env: { ...process.env, WRAPPED_DATA: dir }, stdio: 'ignore' });
  const post = (path, body = {}) => fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
  const get = (path) => fetch(url + path).then((r) => r.json());
  const files = () => Object.fromEntries(readdirSync(dir).filter((f) => /\.(json|md)$/.test(f)).map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
  try {
    for (let i = 0; i < 100; i++) { try { await get('/api/meta'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
    const before = await get('/api/cards'), saved = files();
    assert.ok(!before.pool.some((c) => c.type === 'reach'));
    await post('/api/sample');
    const sample = await post('/api/analyze', {});
    assert.ok(sample.stats.impressions);
    // The sample has its own stories and carousel, and changing them leaves yours alone.
    const theirs = await get('/api/cards');
    assert.ok(theirs.pool.some((c) => c.type === 'reach') && !theirs.pool.some((c) => c.title === 'Mine'));
    await post('/api/cards', { ...theirs, mine: theirs.mine.slice(0, 2) });
    assert.deepEqual(files(), saved);
    // Reloading the page brings you back to your own.
    await get('/api/meta');
    assert.deepEqual((await get('/api/cards')).pool, before.pool);

    // Edits are kept, also when another story is laid out, and one step brings them back.
    const pool = before.pool.map((c) => (c.type === 'posts' ? { ...c, line: 'My own words' } : c));
    const edited = { ...before, pool, mine: [...before.mine].slice(0, 2), caption: 'My caption' };
    await post('/api/cards', edited);
    const other = await post('/api/cards/start', { index: 1 });
    assert.equal(other.story, 'Second');
    assert.equal(other.caption, 'c2');
    assert.equal(other.pool.find((c) => c.type === 'posts').line, 'My own words');
    const back = await post('/api/cards/back');
    assert.deepEqual([back.mine, back.caption, back.story], [edited.mine, 'My caption', 'Mine']);

    // Writing it yourself starts from a plain set, and the old address leads to the Carousel step.
    const own = await post('/api/cards/start', { index: -1 });
    assert.equal(own.pool[own.mine[0]].type, 'cover');
    assert.equal(own.pool[own.mine.at(-1)].type, 'closing');
    assert.equal((await fetch(url + '/cards', { redirect: 'manual' })).headers.get('location'), '/#carousel');
  } finally { const gone = new Promise((r) => server.once('exit', r)); server.kill(); await gone; rmSync(dir, { recursive: true, force: true }); }
});
