// The six standard pages of every project (models in templates/): where each lives, and creating
// a missing one from its model. Every other document is an annex of one page: the page named by
// its `annexe:` front matter, else the page of its type (`types`), else the technical guide.

import path from 'node:path';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { ROOT } from './config.js';

const TEMPLATES = path.join(ROOT, 'templates');

export const PAGES = [
  { key: 'presentation', title: 'Présentation', path: 'PRESENTATION.md', template: 'PRESENTATION.template.md', types: ['Présentation'], about: 'Le problème, pour qui, ce que fait l’application, où elle en est.' },
  { key: 'guide', title: 'Guide technique', path: 'README.md', template: 'README.template.md', types: ['Technique', 'Autres'], about: 'Installer, lancer, utiliser, comprendre le code, déployer.' },
  { key: 'cahier-des-charges', title: 'Cahier des charges', path: 'docs/cahier-des-charges.md', template: 'cahier-des-charges.template.md', types: ['Cahier des charges'], about: 'Fonctionnalités, règles métier, contraintes, critères d’acceptation.' },
  { key: 'design', title: 'Design', path: 'docs/design.md', template: 'design.template.md', types: ['Design'], about: 'Identité visuelle, écrans, règles d’interface.' },
  { key: 'feuille-de-route', title: 'Feuille de route', path: 'docs/feuille-de-route.md', template: 'feuille-de-route.template.md', types: ['Feuille de route', 'Suivi'], about: 'Jalons, décisions prises, prochaines étapes.' },
  { key: 'marketing', title: 'Marketing', path: 'docs/marketing.md', template: 'marketing.template.md', types: ['Marketing', 'Commercial'], about: 'Public, positionnement, offre, diffusion.' },
];

// What the page needs to know (the model file name stays on the server).
export const publicPages = () => PAGES.map(({ template, ...page }) => page);

// Key of the page a document is an annex of; null for the pages themselves.
export function annexOf(doc, pages = PAGES) {
  if (pages.some(pg => pg.path === doc.path)) return null;
  if (pages.some(pg => pg.key === doc.annex)) return doc.annex;
  return (pages.find(pg => pg.types.includes(doc.type)) ?? pages.find(pg => pg.key === 'guide')).key;
}

export const fillTemplate = (text, name, today) => text.replaceAll('<Nom du projet>', name).replaceAll('AAAA-MM-JJ', today);

// Writes the missing page from its model and returns its path; never overwrites an existing file.
export async function createPage(dir, name, key, today = new Date().toISOString().slice(0, 10)) {
  const page = PAGES.find(p => p.key === key);
  if (!page) throw Object.assign(new Error('Page inconnue'), { status: 400 });
  const file = path.join(dir, page.path);
  const text = fillTemplate(await readFile(path.join(TEMPLATES, page.template), 'utf8'), name, today);
  await mkdir(path.dirname(file), { recursive: true });
  try { await writeFile(file, text, { flag: 'wx' }); }
  catch (e) { throw e.code === 'EEXIST' ? Object.assign(new Error('Cette page existe déjà'), { status: 409 }) : e; }
  return page.path;
}
