// Filtering and sorting of the project list, and the stage filter chips.

import { $, esc, norm } from './util.js';
import { state } from './state.js';
import { isArchived, isRunning, stageOf, lastCommitTime } from './model.js';
import { updateTabIcon } from './favicon.js';
import { FOCUS } from './focus.js';
import { icon } from './icons.js';

const SORT_KEYS = {
  name: p => norm(p.name),
  stage: p => stageOf(p.stage).o,
  loc: p => state.stats[p.id]?.loc ?? -1,
  last30: p => state.stats[p.id]?.activity?.last30 ?? -1,
  last: p => lastCommitTime(p),
};

function matchesFilter(p) {
  const f = state.filter;
  if (f === 'all') return !isArchived(p);
  if (f === 'running') return isRunning(p);
  if (f.startsWith('focus:')) return !isArchived(p) && FOCUS[f.slice(6)].test(p);
  return norm(p.stage) === f;
}

export function visible() {
  const q = norm(state.query);
  const { stats, stackFilter, sort } = state;
  const list = state.projects
    .filter(matchesFilter)
    .filter(p => !stackFilter || (stats[p.id]?.stack ?? p.stack).includes(stackFilter))
    .filter(p => !q || norm([p.name, p.description, p.category, ...p.tags, ...(stats[p.id]?.stack ?? [])].join(' ')).includes(q));
  const key = SORT_KEYS[sort.key];
  return list.sort((a, b) => {
    const x = key(a), y = key(b);
    return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || a.name.localeCompare(b.name);
  });
}

const chip = (key, label, n, c) =>
  `<button class="chip" data-filter="${esc(key)}" aria-pressed="${state.filter === key}">${c ? `<span class="dot" style="--c:${c}"></span>` : ''}${esc(label)} <span class="n">${n}</span></button>`;

export function renderChips() {
  const { projects, stackFilter } = state;
  const counts = {};
  for (const p of projects) counts[norm(p.stage)] = (counts[norm(p.stage)] ?? 0) + 1;
  const keys = Object.keys(counts).sort((a, b) => stageOf(a).o - stageOf(b).o);
  const running = projects.filter(isRunning).length;
  const managed = projects.filter(p => state.status[p.id]?.managed).length; // started from the dashboard
  const current = projects.filter(p => !isArchived(p));
  $('#chips').innerHTML = chip('all', 'Tous', current.length)
    + keys.map(k => { const s = stageOf(k); return chip(k, s.custom ? projects.find(p => norm(p.stage) === k).stage : s.label, counts[k], s.c); }).join('')
    + '<span class="sep" aria-hidden="true"></span>' + chip('running', 'En cours d’exécution', running, 'var(--ok)') // a state, not a stage
    + (managed ? `<button class="chip stop-all" data-stop-all title="Arrêter les projets lancés depuis le dashboard">${icon('stop')}Tout arrêter</button>` : '')
    + (state.filter.startsWith('focus:') ? `<button class="chip" data-filter="all" aria-pressed="true">${esc(FOCUS[state.filter.slice(6)].label)} ✕</button>` : '')
    + (stackFilter ? `<button class="chip" data-clear-stack aria-pressed="true">Stack : ${esc(stackFilter)} ✕</button>` : '');
  updateTabIcon();
  document.body.classList.toggle('has-running', running > 0); // tints the page glow
  const archived = projects.length - current.length;
  $('#count').textContent = projects.length
    ? `${current.length} projet${current.length > 1 ? 's' : ''}${archived ? ` · ${archived} archivé${archived > 1 ? 's' : ''}` : ''}` : '';
}
