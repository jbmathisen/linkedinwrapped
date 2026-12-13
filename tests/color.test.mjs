import { test } from 'node:test';
import assert from 'node:assert/strict';
import { palette, contrast, hex } from '../src/core/color.mjs';
import { yearLine } from '../src/elements/horizon.mjs';

test('every hue on the wheel gives a palette whose text can be read', () => {
  for (let seed = 0; seed < 360; seed += 5) {
    const p = palette(seed), pairs = { 'ink on paper': [p.ground, p.paper], 'ink on the light end': [p.ground, p.light], 'paper on ground': [p.paper, p.ground], 'light on ground': [p.light, p.ground] };
    p.flats.forEach((f, i) => Object.assign(pairs, { [`ink on flat ${i}`]: [p.ground, f.base], [`ink below the edge ${i}`]: [p.ground, f.body] }));
    for (const [name, [a, b]] of Object.entries(pairs)) assert.ok(contrast(a, b) >= 4.5, `seed ${seed}, ${name}: ${contrast(a, b).toFixed(1)}`);
  }
});

test('known colours convert correctly', () => {
  assert.equal(hex([1, 0, 0]), '#ffffff');
  assert.equal(hex([0.628, 0.2577, 29.23]), '#ff0000');
});

test('the year line stays between 0 and 1, also without posts', () => {
  for (const weekly of [[], [0, 0, 0], [5], [1, 0, 3, 2, 0, 0, 8]]) { const f = yearLine(weekly); for (let u = -0.2; u <= 1.2; u += 0.05) assert.ok(f(u) >= 0 && f(u) <= 1); }
});

test('a card that says n dots draws n dots', async () => {
  const { bloom } = await import('../src/themes/data-poetry.mjs');
  for (const n of [1, 2, 7, 40, 333, 2065, 6000]) assert.equal(bloom(n, 650, ['#000', '#111', '#222']).match(/<circle/g).length, n);
});
