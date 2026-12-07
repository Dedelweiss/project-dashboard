// Front helpers of "Aujourd'hui": ridge geometry and the day of the last commit in the summary sentence.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ridgePaths, RIDGE_WIDTH } from '../public/js/ridge-path.js';
import { commitDay } from '../public/js/today.js';

const ys = d => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number).filter((_, i) => i % 2 === 1);

test('a quiet project stays flat on its baseline', () => {
  const { line, area } = ridgePaths([0, 0, 0, 0], 10, 80, 64);
  assert.ok(ys(line).every(y => y === 80));
  assert.ok(area.endsWith(`L${RIDGE_WIDTH} 81 L0 81 Z`));
});

test('the busiest week reaches the full height and nothing dips under the baseline', () => {
  const { line } = ridgePaths([0, 9, 0, 1, 0], 9, 80, 64);
  const y = ys(line);
  assert.equal(Math.min(...y), 16);
  assert.ok(Math.max(...y) <= 80);
});

test('missing weeks do not break the path', () => {
  assert.match(ridgePaths(undefined, 1, 80, 64).line, /^M0\.0 80\.0 C/);
});

test('commitDay names the day like a person would', () => {
  const now = new Date(2026, 11, 7, 15).getTime(); // Monday 7 December 2026
  assert.equal(commitDay(new Date(2026, 11, 7, 9).getTime(), now), 'd’aujourd’hui');
  assert.equal(commitDay(new Date(2026, 11, 6, 23).getTime(), now), 'd’hier');
  assert.equal(commitDay(new Date(2026, 11, 4, 12).getTime(), now), 'de vendredi');
  assert.equal(commitDay(new Date(2026, 10, 20, 12).getTime(), now), 'du 20 novembre');
});
