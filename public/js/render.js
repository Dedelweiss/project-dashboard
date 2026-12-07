// Loading data from the server and rendering the page.

import { $, esc, getJson } from './util.js';
import { serverOk, serverFailed } from './server-state.js';
import { state, findProject } from './state.js';
import { visible, renderChips } from './filters.js';
import { renderOverview } from './overview.js';
import { langPalette } from './indicators.js';
import { card, statusZone, thumb, thumbKey } from './cards.js';
import { table } from './table.js';
import { attentionKey } from './focus.js';
import { isRunning, isUp } from './model.js';
import { introCards } from './intro.js';
import { renderPickup } from './pickup.js';
import { renderSky } from './sky.js';
import { groupByCategory } from './categories.js';

const EMPTY_SETUP = '<div class="empty">Aucun projet trouvé.<br><br>Ajoutez un <code>project.yaml</code> à la racine de vos projets,<br>et vérifiez les dossiers <code>roots</code> dans <code>dashboard.config.json</code>.</div>';

// Full redraw. The open "⋯" menu of a card survives it (the page redraws on every refresh).
export function render() {
  const menuOf = document.querySelector('.card:has(details.more[open])')?.dataset.id;
  draw();
  if (menuOf) document.querySelector(`.card[data-id="${menuOf}"] details.more`)?.setAttribute('open', '');
  introCards();
}

function draw() {
  renderChips();
  renderSky();
  renderPickup();
  renderOverview();
  const pal = langPalette();
  const list = visible();
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === state.view);
  $('#group').setAttribute('aria-pressed', state.group);
  $('#sort').value = state.sort.key;
  $('#backup-guide').hidden = state.filter !== 'focus:backup';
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

// Replaces a card's status zone only when it changed, and keeps its "⋯" menu open across refreshes.
function updateZone(zone, html) {
  if (zone.lastHtml === html) return;
  const open = !!zone.querySelector('details.more[open]');
  zone.classList.toggle('changed', zone.lastHtml !== undefined); // animates the run button on a real change only
  zone.innerHTML = html;
  zone.lastHtml = html;
  if (open) zone.querySelector('details.more')?.setAttribute('open', '');
}

// A green ring runs out of the card when its project comes up (not on the first status after a draw).
function flashOnStart(el, up) {
  const was = el.dataset.up;
  el.dataset.up = up ? '1' : '0';
  if (was !== '0' || !up) return;
  el.classList.add('started');
  setTimeout(() => el.classList.remove('started'), 1300);
}

// Status changes often: only refresh what depends on it, to keep the cards stable.
let lastAttention = '';
function renderStatus() {
  const key = attentionKey(), changed = key !== lastAttention;
  lastAttention = key;
  if (state.filter === 'running' || state.view === 'table' || (changed && state.filter === 'focus:check')) return render();
  renderChips();
  renderSky();
  renderPickup();
  if (changed) renderOverview();
  for (const el of document.querySelectorAll('.card')) {
    const p = findProject(el.dataset.id);
    if (!p) continue;
    el.classList.toggle('running', isRunning(p));
    flashOnStart(el, isUp(p));
    updateZone(el.querySelector('.status-zone'), statusZone(p));
    const tz = el.querySelector('.thumb-zone'), key = thumbKey(p);
    if (tz.dataset.key !== key) { tz.dataset.key = key; tz.innerHTML = thumb(p); }
  }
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
