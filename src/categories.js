// Project categories: the user's choice (categories.json beside the config), else the manifest's
// `category:`, else a guess from the tags and description.

import path from 'node:path';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { CONFIG_PATH } from './config.js';

const FILE = path.join(path.dirname(CONFIG_PATH), 'categories.json');
const NAME_MAX = 40;

const has = (p, ...tags) => p.tags.some(t => tags.includes(t.toLowerCase()));
const GUESSES = [
  ['Portfolio', p => has(p, 'portfolio') || /portfolio/i.test(`${p.name} ${p.description}`)],
  ['Jeux', p => has(p, 'jeu', 'jeux', 'game')],
  ['Outils', p => has(p, 'outil', 'outils', 'tool')],
  ['Applis mobiles', p => has(p, 'mobile')],
  ['Sites et applis web', p => has(p, 'web')],
];

export const guessCategory = p => GUESSES.find(([, test]) => test(p))?.[0] ?? null;

// { list: [names, in the user's order], projects: { projectId: name } }
export async function readCategories() {
  try {
    const raw = JSON.parse(await readFile(FILE, 'utf8'));
    return { list: Array.isArray(raw.list) ? raw.list.map(String) : [], projects: raw.projects ?? {} };
  } catch {
    return { list: [], projects: {} };
  }
}

async function save(store) {
  const tmp = `${FILE}.tmp`;
  await writeFile(tmp, `${JSON.stringify(store, null, 2)}\n`, 'utf8');
  await rename(tmp, FILE);
}

export function categoryOf(p, store) {
  const own = store.projects[p.id] ?? p.category;
  return own ? { category: own, categoryGuessed: false } : { category: guessCategory(p), categoryGuessed: true };
}

function cleanName(name) {
  const n = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (n.length > NAME_MAX) throw new Error(`Nom de catégorie trop long (${NAME_MAX} caractères max).`);
  return n;
}

// name empty or null: back to the manifest or the guess.
export async function setCategory(id, name) {
  const store = await readCategories(), n = cleanName(name);
  if (n) {
    store.projects[id] = n;
    if (!store.list.includes(n)) store.list.push(n);
  } else {
    delete store.projects[id];
  }
  await save(store);
}

// Creates an empty category, so it can be picked later.
export async function addCategory(name) {
  const store = await readCategories(), n = cleanName(name);
  if (!n) throw new Error('Nom de catégorie vide.');
  if (!store.list.includes(n)) store.list.push(n);
  await save(store);
}

// Projects of a deleted category go back to their manifest or guessed category.
export async function deleteCategory(name) {
  const store = await readCategories();
  store.list = store.list.filter(n => n !== name);
  for (const [id, n] of Object.entries(store.projects)) if (n === name) delete store.projects[id];
  await save(store);
}
