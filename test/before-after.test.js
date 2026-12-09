import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { pairNames, notesTitle, projectPasses } from '../src/before-after.js';

test('pairNames keeps images on both sides, desktop first', () => {
  assert.deepEqual(pairNames(['phone-full.jpeg', 'desktop-full.jpeg', 'only-before.png'], ['desktop-full.jpeg', 'phone-full.jpeg']),
    ['desktop-full.jpeg', 'phone-full.jpeg']);
});

test('notesTitle reads the first heading', () => {
  assert.equal(notesTitle('intro\n# Passe du 09/12\n## Notes'), 'Passe du 09/12');
  assert.equal(notesTitle(null), null);
});

test('projectPasses lists dated passes with pairs and skips the rest', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ba-'));
  const pass = path.join(dir, 'docs/before-after/2026-12-09-impeccable');
  for (const side of ['before', 'after']) {
    await mkdir(path.join(pass, side), { recursive: true });
    await writeFile(path.join(pass, side, 'desktop-full.jpeg'), 'x');
  }
  await writeFile(path.join(pass, 'before', 'detect.txt'), 'x');
  await mkdir(path.join(dir, 'docs/before-after/2026-12-01-empty/before'), { recursive: true });
  await mkdir(path.join(dir, 'docs/before-after/page'), { recursive: true });
  const passes = await projectPasses({ id: 'abc', name: 'Demo', dir });
  assert.equal(passes.length, 1);
  assert.deepEqual({ ...passes[0], notes: undefined }, {
    id: 'abc', name: 'Demo', slug: '2026-12-09-impeccable', date: '2026-12-09', topic: 'impeccable',
    title: 'impeccable', base: 'docs/before-after/2026-12-09-impeccable', pairs: ['desktop-full.jpeg'], notes: undefined,
  });
  assert.deepEqual(await projectPasses({ id: 'x', name: 'No dir', dir: null }), []);
  await rm(dir, { recursive: true });
});
