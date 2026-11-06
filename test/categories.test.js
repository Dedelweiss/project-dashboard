// Categories: guess from tags, the user's choice wins, deleting one brings the guess back.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-cat-'));
process.env.DASHBOARD_CONFIG = path.join(dir, 'dashboard.config.json'); // categories.json lands beside it
const { guessCategory, readCategories, categoryOf, setCategory, addCategory, deleteCategory } = await import('../src/categories.js');

const project = over => ({ id: 'a1', name: 'X', description: '', tags: [], category: null, ...over });

test('guess from tags and description, portfolio first', () => {
  assert.equal(guessCategory(project({ tags: ['jeu', 'web'] })), 'Jeux');
  assert.equal(guessCategory(project({ tags: ['web'], description: 'Site portfolio perso' })), 'Portfolio');
  assert.equal(guessCategory(project({ tags: ['mobile', 'sport'] })), 'Applis mobiles');
  assert.equal(guessCategory(project({ tags: ['outil'] })), 'Outils');
  assert.equal(guessCategory(project({ tags: [] })), null);
});

test('the user choice wins over the manifest and the guess, and can be removed', async () => {
  const p = project({ tags: ['web'], category: 'Clients' });
  assert.deepEqual(categoryOf(p, await readCategories()), { category: 'Clients', categoryGuessed: false });
  await setCategory('a1', '  Portfolio ');
  assert.deepEqual(categoryOf(p, await readCategories()), { category: 'Portfolio', categoryGuessed: false });
  assert.deepEqual((await readCategories()).list, ['Portfolio']);
  await setCategory('a1', null);
  assert.deepEqual(categoryOf(project({ tags: ['web'] }), await readCategories()), { category: 'Sites et applis web', categoryGuessed: true });
  await assert.rejects(setCategory('a1', 'x'.repeat(41)), /trop long/);
});

test('an empty category can be created; deleting one releases its projects', async () => {
  await addCategory('Sport');
  await setCategory('b2', 'Sport');
  await deleteCategory('Sport');
  const store = await readCategories();
  assert.ok(!store.list.includes('Sport'));
  assert.equal(store.projects.b2, undefined);
  await rm(dir, { recursive: true });
});
