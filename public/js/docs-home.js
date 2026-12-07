// Home of the docs page: every active project with its documents, or every document of one type.

import { esc } from './util.js';
import { stageOf } from './model.js';
import { activeProjects, docsOf, project, pagesOf, annexCount } from './docs-data.js';
import { pageMarks } from './docs-pages.js';

const NO_CATEGORY = 'Sans catégorie';

function tile(p) {
  const st = stageOf(p.stage);
  return `<a class="dtile" href="?p=${p.id}" data-go="${p.id}" style="--c:${st.c}">
    <span class="top"><strong>${esc(p.name)}</strong><span class="stage"><span class="dot"></span>${esc(st.label)}</span></span>
    <span class="desc">${esc(p.description || '—')}</span>
    ${pageMarks(p)}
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
  const projects = activeProjects();
  const pages = projects.reduce((n, p) => n + pagesOf(p.id).filter(pg => pg.state !== 'missing').length, 0);
  const annexes = projects.reduce((n, p) => n + annexCount(p.id), 0);
  if (type) return `<h1>${esc(type)}</h1>${typeList(type)}`;
  return `<h1>Toutes les docs</h1>
    <p class="lead">${projects.length} projets, chacun avec les mêmes 6 pages : présentation, guide technique, cahier des charges, design, feuille de route et marketing
    (${pages} pages rédigées ou sans objet, ${annexes} annexes).</p>
    ${projectGrid()}`;
}
