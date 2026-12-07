// The six standard pages on the project sheet and the home tiles; every other document is shown
// as an annex of its page.

import { esc } from './util.js';
import { pagesOf, annexCount, docDate } from './docs-data.js';

const STATE_LABEL = { ok: 'Rédigée', na: 'Sans objet', missing: 'À rédiger' };
const docHref = (pid, path) => `?p=${pid}&f=${encodeURIComponent(path)}`;
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

function pageCard(p, pg, i) {
  const head = `<span class="pnum">${i + 1}</span><span class="t">${esc(pg.title)}</span><span class="pstate">${STATE_LABEL[pg.state]}</span>`;
  const annexes = pg.annexes.length ? `<span class="pannex">+ ${plural(pg.annexes.length, 'annexe')}</span>` : '';
  if (pg.state === 'missing') {
    const create = p.dir ? `<button class="btn ghost small" data-create="${esc(pg.key)}">Créer depuis le modèle</button>` : '';
    return `<div class="pcard missing">${head}<span class="s">${esc(pg.about)}</span><span class="p mono">${esc(pg.path)}</span>${annexes}${create}</div>`;
  }
  const d = pg.doc;
  return `<a class="pcard ${pg.state}" href="${docHref(p.id, d.path)}" data-go="${p.id}" data-f="${esc(d.path)}">${head}
    <span class="s">${esc(d.summary || pg.about)}</span><span class="p">${esc(docDate(d))}</span>${annexes}</a>`;
}

export function pagesHtml(p) {
  const pages = pagesOf(p.id);
  if (!pages.length) return '';
  const done = pages.filter(pg => pg.state !== 'missing').length;
  return `<section class="fpages"><h2>Pages du projet <span class="n">${done}/${pages.length}</span></h2>
    <div class="pgrid">${pages.map((pg, i) => pageCard(p, pg, i)).join('')}</div></section>`;
}

const annexLink = (p, d) => `<a href="${docHref(p.id, d.path)}" data-go="${p.id}" data-f="${esc(d.path)}"><span class="t">${esc(d.title)}</span>${d.summary ? `<span class="s">${esc(d.summary)}</span>` : ''}<span class="p">${esc(docDate(d))} · <span class="mono">${esc(d.path)}</span></span></a>`;

// Annexes grouped under the page they complete, in page order.
export function annexesHtml(p) {
  const groups = pagesOf(p.id).filter(pg => pg.annexes.length);
  if (!groups.length) return '';
  return `<section class="fdocs"><h2>Annexes</h2>${groups.map(pg => `<h3>${esc(pg.title)}</h3><div class="dlist">${pg.annexes.map(d => annexLink(p, d)).join('')}</div>`).join('')}</section>`;
}

// Six small marks for a home tile: written, not applicable or missing, then the counts.
export function pageMarks(p) {
  const pages = pagesOf(p.id), annexes = annexCount(p.id);
  const done = pages.filter(pg => pg.state !== 'missing').length;
  const marks = pages.map(pg => `<i class="pm ${pg.state}" title="${esc(`${pg.title} : ${STATE_LABEL[pg.state].toLowerCase()}`)}"></i>`).join('');
  return `<span class="pmarks ${done === pages.length ? 'full' : ''}">${marks}<span>${done}/${pages.length} pages</span>${annexes ? `<em>+ ${plural(annexes, 'annexe')}</em>` : ''}</span>`;
}
