// Loading data from the server and rendering the page.

import { $, esc, toast } from './util.js';
import { state, findProject } from './state.js';
import { visible, renderChips } from './filters.js';
import { renderOverview } from './overview.js';
import { langPalette } from './indicators.js';
import { card, statusZone, thumb, thumbKey } from './cards.js';
import { table } from './table.js';
import { attentionKey } from './focus.js';
import { groupByCategory } from './categories.js';

const EMPTY_SETUP = '<div class="empty">Aucun projet trouvé.<br><br>Ajoutez un <code>project.yaml</code> à la racine de vos projets,<br>et vérifiez les dossiers <code>roots</code> dans <code>dashboard.config.json</code>.</div>';

export function render() {
  renderChips();
  renderOverview();
  const pal = langPalette();
  const list = visible();
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === state.view);
  $('#group').setAttribute('aria-pressed', state.group);
  if (!list.length) {
    $('#list').innerHTML = state.projects.length ? '<div class="empty">Aucun projet ne correspond.</div>' : EMPTY_SETUP;
    return;
  }
  const groups = state.group ? groupByCategory(list) : null;
  if (state.view === 'table') $('#list').innerHTML = table(list, pal, groups);
  else if (groups) $('#list').innerHTML = groups.map(([name, ps]) => groupSection(name, ps, pal)).join('');
  else $('#list').innerHTML = `<div class="grid">${list.map(p => card(p, pal)).join('')}</div>`;
}

const groupSection = (name, ps, pal) =>
  `<section class="group"><h2 class="ghead">${esc(name)} <span class="n">${ps.length}</span></h2><div class="grid">${ps.map(p => card(p, pal)).join('')}</div></section>`;

// Status changes often: only refresh what depends on it, to keep the cards stable.
let lastAttention = '';
function renderStatus() {
  const key = attentionKey(), changed = key !== lastAttention;
  lastAttention = key;
  if (state.filter === 'running' || state.view === 'table' || (changed && state.filter === 'focus:check')) return render();
  renderChips();
  if (changed) renderOverview();
  for (const el of document.querySelectorAll('.card')) {
    const p = findProject(el.dataset.id);
    if (!p) continue;
    el.querySelector('.status-zone').innerHTML = statusZone(p);
    const tz = el.querySelector('.thumb-zone'), key = thumbKey(p);
    if (tz.dataset.key !== key) { tz.dataset.key = key; tz.innerHTML = thumb(p); }
  }
}

export async function loadProjects() {
  try {
    const [projects, cats] = await Promise.all([fetch('/api/projects').then(r => r.json()), fetch('/api/categories').then(r => r.json())]);
    state.projects = projects; state.categories = cats.list ?? [];
    render(); await loadStatus(); loadStats();
  }
  catch { toast('Serveur injoignable'); }
}

export async function loadStatus() {
  try { state.status = await (await fetch('/api/status')).json(); renderStatus(); } catch { /* server stopped */ }
}

async function loadStats() {
  try { state.stats = await (await fetch('/api/stats')).json(); state.statsLoaded = true; render(); } catch { /* server stopped */ }
}
