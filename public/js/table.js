// "Tous les projets": one sortable row per project, its main action and a "⋯" menu with the other tools.

import { esc, ago } from './util.js';
import { state } from './state.js';
import { stageOf, heat, syncState, workCommit } from './model.js';
import { heatHtml, syncHtml, spark } from './indicators.js';
import { mainActions, toolsMenu, badges, sheetUrl } from './actions.js';

const COLUMNS = 7;

function th(key, label, cls = '') {
  const { sort } = state;
  if (!key) return `<th class="${cls}">${label}</th>`;
  const on = sort.key === key;
  // A real button in the header (WAI-ARIA APG sortable table): Enter and Space work, focus is kept across redraws.
  return `<th class="${cls}" data-sort="${key}" aria-sort="${on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="sort">${label}${on ? ` <span class="arrow" aria-hidden="true">${sort.dir > 0 ? '↑' : '↓'}</span>` : ''}</button></th>`;
}

function lastCommit(p) {
  const c = workCommit(p);
  if (!c) return '<span class="muted">—</span>';
  return `<div><span class="time">${ago(c.date)}</span> ${heatHtml(heat(p)?.k === 'serious' ? heat(p) : null)}</div><div class="muted clip" title="${esc(c.message)}">${esc(c.message)}</div>`;
}

// Uncommitted files and the backup state (unpushed commits, no remote…).
function unsaved(p) {
  const dirty = p.git?.dirty, sync = syncState(p), out = [];
  if (dirty && !sync?.dirty) out.push(`<span>${dirty} fichier${dirty > 1 ? 's' : ''}</span>`);
  if (sync && sync.k !== 'ok') out.push(syncHtml(sync));
  return out.length ? out.join('<br>') : '<span class="muted">à jour</span>';
}

function row(p, last) {
  const s = state.stats[p.id] ?? {};
  return `<tr data-id="${p.id}" tabindex="-1">
      <td class="name"><a href="${sheetUrl(p)}">${esc(p.name)}</a><div class="muted">${esc(p.category ?? '')}</div>${badges(p)}${p.error ? `<div class="error">${esc(p.error)}</div>` : ''}</td>
      <td><span class="stage">${esc(stageOf(p.stage).label)}</span></td>
      <td>${spark(s.activity?.weeks) || '<span class="muted">—</span>'}</td>
      <td class="wrap">${lastCommit(p)}</td>
      <td class="unsaved">${unsaved(p)}</td>
      <td class="wrap next">${p.next[0] ? esc(p.next[0]) : '<span class="muted">—</span>'}</td>
      <td class="act"><div class="actions">${mainActions(p, false).join('')}${toolsMenu(p, last)}</div></td>
    </tr>`;
}

const groupRow = (name, n) => `<tr class="grow"><th colspan="${COLUMNS}">${esc(name)} <span class="n">${n}</span></th></tr>`;

// groups: [[category, projects]] to show one block per category, or null.
export function table(list, groups) {
  const rows = ps => ps.map((p, i) => row(p, i >= ps.length - 2 && ps.length > 3)).join('');
  const body = groups ? groups.map(([name, ps]) => groupRow(name, ps.length) + rows(ps)).join('') : rows(list);
  return `<div class="tablewrap"><table>
    <thead><tr>${th('name', 'Projet')}${th('stage', 'Stade')}${th('last30', '12 semaines')}${th('last', 'Dernier commit')}${th(null, 'Non sauvegardé')}${th(null, 'Suite prévue')}${th(null, '<span class="sr">Actions</span>', 'act')}</tr></thead>
    <tbody>${body}</tbody></table></div>`;
}
