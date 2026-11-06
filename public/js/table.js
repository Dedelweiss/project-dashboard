// Table view: one sortable row per project.

import { esc, compact, ago } from './util.js';
import { state } from './state.js';
import { stageOf, isRunning, heat, syncState } from './model.js';
import { heatHtml, syncHtml, langBar, spark } from './indicators.js';

function th(key, label, cls = '') {
  const { sort } = state;
  if (!key) return `<th class="${cls}">${label}</th>`;
  return `<th class="${cls}" data-sort="${key}" aria-sort="${sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}">${label} ${sort.key === key ? `<span class="arrow">${sort.dir > 0 ? '↑' : '↓'}</span>` : ''}</th>`;
}

function row(p, pal) {
  const s = state.stats[p.id] ?? {}, st = stageOf(p.stage), run = isRunning(p);
  const stack = (s.stack ?? p.stack).slice(0, 3);
  return `<tr data-id="${p.id}">
      <td><strong>${esc(p.name)}</strong></td>
      <td><span class="stage" style="--c:${st.c}"><span class="dot"></span>${esc(st.label)}</span></td>
      <td><div class="stackcell">${stack.map(t => `<span class="tag">${esc(t)}</span>`).join('')}${(s.stack ?? []).length > 3 ? `<span class="tag">+${s.stack.length - 3}</span>` : ''}</div></td>
      <td>${langBar(s.languages, pal) || '<span class="muted">—</span>'}</td>
      <td class="num mono">${s.loc ? compact.format(s.loc) : '—'}</td>
      <td class="num mono">${s.activity ? s.activity.last30 : '—'}</td>
      <td>${spark(s.activity?.weeks) || '<span class="muted">—</span>'}</td>
      <td class="mono">${p.git?.lastCommit ? ago(p.git.lastCommit.date) : '—'} ${heatHtml(heat(p))}</td>
      <td>${syncHtml(syncState(p)) || '<span class="muted">—</span>'}</td>
      <td>${p.dir ? `<span class="badge ${run ? 'ok' : 'off'}"><span class="dot"></span>${run ? 'Tourne' : 'Arrêté'}</span>` : '<span class="muted">—</span>'}</td>
    </tr>`;
}

const COLUMNS = 10;
const groupRow = (name, n) => `<tr class="grow"><th colspan="${COLUMNS}">${esc(name)} <span class="n">${n}</span></th></tr>`;

// groups: [[category, projects]] to show one block per category, or null.
export function table(list, pal, groups) {
  const body = groups ? groups.map(([name, ps]) => groupRow(name, ps.length) + ps.map(p => row(p, pal)).join('')).join('') : list.map(p => row(p, pal)).join('');
  return `<div class="tablewrap"><table>
    <thead><tr>${th('name', 'Projet')}${th('stage', 'Stade')}${th(null, 'Stack')}${th(null, 'Langages')}${th('loc', 'Lignes', 'num')}${th('last30', 'Commits 30 j', 'num')}${th(null, '12 semaines')}${th('last', 'Dernier commit')}${th(null, 'Sauvegarde')}${th(null, 'Local')}</tr></thead>
    <tbody>${body}</tbody></table></div>`;
}
