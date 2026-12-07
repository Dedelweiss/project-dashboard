// Data of the docs page: projects, their stats and their documents, loaded once.

import { state } from './state.js';
import { ago } from './util.js';
import { isArchived } from './model.js';

export const data = { types: [], pages: [], docs: {}, byId: new Map() };

const json = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Serveur injoignable');
  return r.json();
};

export async function loadAll() {
  const [projects, docs, stats] = await Promise.all([json('/api/projects'), json('/api/docs'), json('/api/stats')]);
  state.projects = projects; // shared with the dashboard helpers (stages, language colours)
  state.stats = stats;
  data.types = docs.types;
  data.pages = docs.pages ?? [];
  data.docs = docs.projects;
  data.byId = new Map(projects.map(p => [p.id, p]));
}

export const project = id => data.byId.get(id) ?? null;
// Each standard page followed by its annexes, in page order.
const pageRank = d => { const i = data.pages.findIndex(pg => pg.path === d.path || pg.key === d.of); return i < 0 ? data.pages.length : i; };
export const docsOf = id => [...(data.docs[id] ?? [])].sort((a, b) => pageRank(a) - pageRank(b) || (a.of !== null) - (b.of !== null));

// The six standard pages of a project: { ...page, doc, annexes, state: 'ok' | 'na' | 'missing' }.
export function pagesOf(id) {
  const docs = data.docs[id] ?? [];
  return data.pages.map(pg => {
    const doc = docs.find(d => d.path === pg.path) ?? null;
    const annexes = docs.filter(d => d.of === pg.key);
    return { ...pg, doc, annexes, state: !doc ? 'missing' : /^sans objet$/i.test(doc.status ?? '') ? 'na' : 'ok' };
  });
}
export const annexCount = id => (data.docs[id] ?? []).filter(d => d.of).length;
export const presentationOf = id => docsOf(id).find(d => d.type === 'Présentation') ?? null;
export const byName = (a, b) => a.name.localeCompare(b.name, 'fr');
export const activeProjects = () => state.projects.filter(p => !isArchived(p)).sort(byName);
export const archivedProjects = () => state.projects.filter(isArchived).sort(byName);

// Types that have at least one document, in the server's order, with their counts.
export function typeCounts() {
  const counts = new Map();
  for (const p of activeProjects()) for (const d of docsOf(p.id)) counts.set(d.type, (counts.get(d.type) ?? 0) + 1);
  return [...data.types, ...[...counts.keys()].filter(t => !data.types.includes(t))].filter(t => counts.has(t)).map(t => [t, counts.get(t)]);
}

// The `maj:` date written in the document, else the file's modification time.
export function docDate(d) {
  if (!d.updated) return `modifié ${ago(d.at)}`;
  const day = new Date(`${d.updated}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `mis à jour le ${day}`;
}

export const fetchDoc = (id, path) => json(`/api/projects/${id}/doc?f=${encodeURIComponent(path)}`);
export async function createPage(id, page) {
  const r = await fetch(`/api/projects/${id}/doc-page`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-dashboard': '1' }, body: JSON.stringify({ page }) });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(body.error || 'Création impossible');
  return body.path;
}

export const searchDocs = q => json(`/api/docs/search?q=${encodeURIComponent(q)}`);
