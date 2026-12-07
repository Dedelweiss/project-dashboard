// Side panel of the docs page: full-text search, type filter, projects and their documents.

import { esc, norm } from './util.js';
import { activeProjects, archivedProjects, docsOf, typeCounts, project, pagesOf } from './docs-data.js';

const pagesDone = id => { const pages = pagesOf(id); return pages.length ? `${pages.filter(pg => pg.state !== 'missing').length}/${pages.length}` : ''; };

const link = (p, f) => `?p=${p}${f ? `&f=${encodeURIComponent(f)}` : ''}`;

// Annexes are indented under their page.
function docItem(d, pid, current) {
  return `<a class="${d.of ? 'annex' : ''}" href="${link(pid, d.path)}" data-go="${pid}" data-f="${esc(d.path)}" aria-current="${current.p === pid && current.f === d.path}">
    <span class="t">${esc(d.title)}</span><span class="p">${esc(d.type)}</span></a>`;
}

function projectItem(p, view) {
  const { current, type } = view;
  const docs = docsOf(p.id).filter(d => !type || d.type === type);
  if (type && !docs.length) return '';
  const open = type || current.p === p.id;
  return `<div class="dproj">
    <a class="pname" href="${link(p.id)}" data-go="${p.id}" aria-current="${current.p === p.id && !current.f}">
      <span>${esc(p.name)}</span><span class="n" title="Pages standard présentes">${pagesDone(p.id)}</span></a>
    ${open && docs.length ? `<div class="pdocs">${docs.map(d => docItem(d, p.id, current)).join('')}</div>` : ''}
  </div>`;
}

function chips(type) {
  const all = `<button class="chip" data-type="" aria-pressed="${!type}">Tous</button>`;
  return all + typeCounts().map(([t, n]) => `<button class="chip" data-type="${esc(t)}" aria-pressed="${type === t}">${esc(t)} <span class="n">${n}</span></button>`).join('');
}

// <mark> around the query in an already escaped snippet, accents ignored.
function highlight(text, q) {
  const plain = norm(text), i = plain.indexOf(norm(q));
  if (i < 0) return esc(text);
  return `${esc(text.slice(0, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
}

function resultsHtml(results, q) {
  if (!results.length) return '<p class="muted dempty">Aucun document ne contient ce texte.</p>';
  return `<p class="muted dcount">${results.length} document${results.length > 1 ? 's' : ''}</p>` + results.map(r => `
    <a class="dresult" href="${link(r.projectId, r.path)}" data-go="${r.projectId}" data-f="${esc(r.path)}">
      <span class="t">${highlight(r.title, q)}</span>
      <span class="p">${esc(project(r.projectId)?.name ?? '')} · ${esc(r.type)}</span>
      ${r.snippets.map(s => `<span class="s">${highlight(s, q)}</span>`).join('')}
    </a>`).join('');
}

export function navHtml(view) {
  const archived = archivedProjects();
  const tree = view.results
    ? resultsHtml(view.results, view.query)
    : activeProjects().map(p => projectItem(p, view)).join('')
      + (archived.length && !view.type ? `<details class="darch"><summary>Archivés <span class="n">${archived.length}</span></summary>${archived.map(p => projectItem(p, view)).join('')}</details>` : '');
  return `<div class="dtypes">${chips(view.type)}</div><div class="dtree">${tree}</div>`;
}
