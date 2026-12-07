// Standard pages: their models exist, a missing page is created from its model, nothing is overwritten.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PAGES, createPage, fillTemplate, publicPages, annexOf } from '../src/doc-pages.js';
import { ROOT } from '../src/config.js';

test('six pages, each with its model in templates/', () => {
  assert.equal(PAGES.length, 6);
  for (const p of PAGES) assert.ok(existsSync(path.join(ROOT, 'templates', p.template)), p.template);
  assert.ok(publicPages().every(p => !('template' in p)));
});

test('a missing page is written from its model, with the name and date filled in', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-pages-'));
  assert.equal(await createPage(dir, 'Fonte', 'design', '2026-11-20'), 'docs/design.md');
  const text = await readFile(path.join(dir, 'docs/design.md'), 'utf8');
  assert.match(text, /^---\ntype: Design\nmaj: 2026-11-20\n---\n# Design/);
  assert.equal(fillTemplate('# <Nom du projet> AAAA-MM-JJ', 'X', '2026-01-02'), '# X 2026-01-02');
  await rm(dir, { recursive: true });
});

test('an existing page is never overwritten; an unknown page is refused', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-pages-'));
  await writeFile(path.join(dir, 'README.md'), 'mine');
  await assert.rejects(createPage(dir, 'X', 'guide'), { status: 409 });
  assert.equal(await readFile(path.join(dir, 'README.md'), 'utf8'), 'mine');
  await assert.rejects(createPage(dir, 'X', '../../etc'), { status: 400 });
  await rm(dir, { recursive: true });
});

test('every other document is an annex of one page: its annexe: key, else its type, else the guide', () => {
  const of = d => annexOf({ path: 'docs/x.md', ...d });
  assert.equal(annexOf({ path: 'README.md', type: 'Technique' }), null);
  assert.equal(of({ type: 'Technique' }), 'guide');
  assert.equal(of({ type: 'Commercial' }), 'marketing');
  assert.equal(of({ type: 'Suivi' }), 'feuille-de-route');
  assert.equal(of({ type: 'Juridique' }), 'guide');
  assert.equal(of({ type: 'Technique', annex: 'cahier-des-charges' }), 'cahier-des-charges');
  assert.equal(of({ type: 'Design', annex: 'inconnue' }), 'design');
});
