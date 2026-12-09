// Loading data from the server and rendering the page.

import { $, getJson, compact, whole } from './util.js';
import { serverOk, serverFailed } from './server-state.js';
import { state } from './state.js';
import { visible, renderChips } from './filters.js';
import { renderOverview } from './overview.js';
import { table } from './table.js';
import { isArchived } from './model.js';
import { renderPickup } from './pickup.js';
import { renderRidges } from './ridges.js';
import { renderToday } from './today.js';
import { groupByCategory } from './categories.js';
import { paint } from './paint.js';

const EMPTY_SETUP = '<div class="empty">Aucun projet trouvé.<br><br>Ajoutez un <code>project.yaml</code> à la racine de vos projets,<br>et vérifiez les dossiers <code>roots</code> dans <code>dashboard.config.json</code>.</div>';

// Full redraw of the current view. An open "⋯" menu survives it (the page redraws on every refresh).
export function render() {
  const menuOf = document.querySelector('[data-id]:has(details.more[open])')?.dataset.id;
  draw();
  if (menuOf) document.querySelector(`[data-id="${menuOf}"] details.more`)?.setAttribute('open', '');
}

// Shows the current view and marks its button; called before any data arrives, then on each render.
export function applyView() {
  const today = state.view === 'today';
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === state.view);
  $('#today-view').hidden = !today;
  $('#table-view').hidden = today;
  delete document.documentElement.dataset.bootView;
  return today;
}

function draw() {
  const today = applyView();
  renderChips(); // also the tab icon and the project count
  if (today) return drawToday();
  renderOverview();
  renderFigures();
  $('#group').setAttribute('aria-pressed', state.group);
  $('#sort').value = state.sort.key;
  $('#backup-guide').hidden = state.filter !== 'focus:backup';
  const list = visible();
  if (!list.length) {
    return paint($('#list'), state.projects.length ? '<div class="empty">Aucun projet ne correspond.</div>' : EMPTY_SETUP);
  }
  paint($('#list'), table(list, state.group ? groupByCategory(list) : null));
}

function drawToday() {
  if (!state.projects.length) { $('#pickup').innerHTML = EMPTY_SETUP; $('#pickup').lastHtml = ''; return; }
  renderRidges();
  renderToday();
  renderPickup();
}

// The overview figures in one quiet line above the table.
function renderFigures() {
  const current = state.projects.filter(p => !isArchived(p)).map(p => state.stats[p.id] ?? {});
  const commits = current.reduce((a, s) => a + (s.activity?.last30 ?? 0), 0), loc = current.reduce((a, s) => a + (s.loc ?? 0), 0);
  const langs = new Set(current.flatMap(s => Object.keys(s.languages ?? {}))).size;
  const figures = [`${whole.format(commits)} commits sur 30 j`, `${compact.format(loc)} lignes de code`, `${langs} langages`];
  $('#figures').innerHTML = state.statsLoaded ? figures.map(f => `<span>${f}</span>`).join('') : '';
}

// Status changes often: "Aujourd'hui" redraws only the blocks whose content changed; the table redraws.
function renderStatus() {
  if (state.view === 'table') return render();
  renderChips();
  drawToday();
}

export async function loadProjects() {
  try {
    const [projects, cats] = await Promise.all([getJson('/api/projects'), getJson('/api/categories')]);
    state.projects = projects; state.categories = cats.list ?? [];
    render(); await loadStatus(); loadStats();
  }
  catch { serverFailed(); }
}

// Polled every 2 s: also what tells the page that the server is down, or back.
export async function loadStatus() {
  try { state.status = await getJson('/api/status'); serverOk(); renderStatus(); } catch { serverFailed(); }
}

async function loadStats() {
  try { state.stats = await getJson('/api/stats'); state.statsLoaded = true; render(); } catch { /* reported by loadStatus */ }
}
