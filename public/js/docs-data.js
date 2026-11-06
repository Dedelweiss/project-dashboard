// Data of the docs page: projects, their stats and their documents, loaded once.

import { state } from './state.js';
import { isArchived } from './model.js';

export const data = { types: [], docs: {}, byId: new Map() };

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
  data.docs = docs.projects;
  data.byId = new Map(projects.map(p => [p.id, p]));
}

export const project = id => data.byId.get(id) ?? null;
export const docsOf = id => data.docs[id] ?? [];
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

export const fetchDoc = (id, path) => json(`/api/projects/${id}/doc?f=${encodeURIComponent(path)}`);
export const searchDocs = q => json(`/api/docs/search?q=${encodeURIComponent(q)}`);
