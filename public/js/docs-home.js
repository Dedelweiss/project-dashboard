// Home of the docs page: every active project with its documents, or every document of one type.

import { esc } from './util.js';
import { stageOf } from './model.js';
import { activeProjects, docsOf, presentationOf, project, typeCounts } from './docs-data.js';

const NO_CATEGORY = 'Sans catégorie';

function tile(p) {
  const st = stageOf(p.stage), docs = docsOf(p.id);
  const types = Map.groupBy(docs.filter(d => d.type !== 'Présentation'), d => d.type);
  return `<a class="dtile" href="?p=${p.id}" data-go="${p.id}" style="--c:${st.c}">
    <span class="top"><strong>${esc(p.name)}</strong><span class="stage"><span class="dot"></span>${esc(st.label)}</span></span>
    <span class="desc">${esc(p.description || '—')}</span>
    <span class="tchips">${[...types].map(([t, l]) => `<span class="tag">${esc(t)} ${l.length}</span>`).join('') || '<span class="muted">Pas d’autre document</span>'}</span>
    <span class="pres ${presentationOf(p.id) ? 'ok' : ''}">${presentationOf(p.id) ? '✓ Présentation rédigée' : 'Pas encore de présentation'}</span>
  </a>`;
}

function projectGrid() {
  const groups = Map.groupBy(activeProjects(), p => p.category ?? NO_CATEGORY);
  const names = [...groups.keys()].sort((a, b) => (a === NO_CATEGORY) - (b === NO_CATEGORY) || a.localeCompare(b, 'fr'));
  return names.map(n => `<section class="dcat"><h2>${esc(n)} <span class="n">${groups.get(n).length}</span></h2>
    <div class="dtiles">${groups.get(n).map(tile).join('')}</div></section>`).join('');
}

// Every document of a type, project by project.
function typeList(type) {
  const rows = activeProjects().flatMap(p => docsOf(p.id).filter(d => d.type === type).map(d => ({ p, d })));
  if (!rows.length) return '<p class="muted">Aucun document de ce type.</p>';
  return `<div class="dlist">${rows.map(({ p, d }) => `<a href="?p=${p.id}&f=${encodeURIComponent(d.path)}" data-go="${p.id}" data-f="${esc(d.path)}">
    <span class="t">${esc(d.title)}</span><span class="p">${esc(project(p.id).name)} · <span class="mono">${esc(d.path)}</span></span></a>`).join('')}</div>`;
}

export function homeHtml(type) {
  const total = activeProjects().reduce((n, p) => n + docsOf(p.id).length, 0);
  const counts = typeCounts().map(([t, n]) => `${n} ${esc(t.toLowerCase())}`).join(' · ');
  if (type) return `<h1>${esc(type)}</h1>${typeList(type)}`;
  return `<h1>Toutes les docs</h1>
    <p class="lead">${total} document${total > 1 ? 's' : ''} dans ${activeProjects().length} projets${counts ? ` — ${counts}` : ''}.
    Chaque projet a sa fiche : ce qu’il fait, où il en est, et ses documents.</p>
    ${projectGrid()}`;
}
