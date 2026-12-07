// Entry point: wires the page events and starts the periodic refreshes.

import { $, toast, apiError } from './util.js';
import { state } from './state.js';
import { render, loadProjects, loadStatus } from './render.js';
import { initFavicon } from './favicon.js';
import { openLogs, initLogs } from './logs.js';
import { openNote, initNotes } from './notes.js';
import { initPalette } from './palette.js';
import { openZoom, capturePreview, initZoom } from './preview-zoom.js';
import { loadHealth } from './health.js';
import { initTooltip } from './tooltip.js';
import { openCategory, initCategories } from './categories.js';
import { loadUntracked, initUntracked } from './untracked.js';
import { openEdit, initSheetForm } from './sheet-form.js';
import { initServerState } from './server-state.js';
import { initTheme } from './theme.js';
import { initSky } from './sky.js';
import { initGroups } from './groups.js';
import { initBackupGuide } from './backup-guide.js';
import { initShortcuts } from './shortcuts.js';
import { icon } from './icons.js';

const EXTERNAL_STOP = 'Ce projet a été lancé en dehors du dashboard (terminal, éditeur…). L’arrêter quand même ?';

// Names and stages sort upwards, figures and dates downwards.
const defaultDir = key => (key === 'name' || key === 'stage' ? 1 : -1);

function setSort(key, dir = defaultDir(key)) {
  state.sort = { key, dir };
  try { localStorage.setItem('sort', key); } catch { /* not remembered */ }
}

// Filters, sorting and view switch. Returns true when the click was one of them.
function onViewClick(e) {
  const stackBtn = e.target.closest('[data-stack]');
  if (stackBtn) { state.stackFilter = state.stackFilter === stackBtn.dataset.stack ? null : stackBtn.dataset.stack; return render(), true; }
  if (e.target.closest('[data-clear-stack]')) { state.stackFilter = null; return render(), true; }
  const sortTh = e.target.closest('th[data-sort]');
  if (sortTh) {
    const k = sortTh.dataset.sort;
    setSort(k, state.sort.key === k ? -state.sort.dir : defaultDir(k));
    return render(), true;
  }
  if (e.target.closest('[data-toggle-pickup]')) { state.hidePickup = !state.hidePickup; try { localStorage.setItem('hidePickup', state.hidePickup ? '1' : ''); } catch {} return render(), true; }
  if (e.target.closest('[data-toggle-panels]')) { state.hidePanels = !state.hidePanels; try { localStorage.setItem('hidePanels', state.hidePanels ? '1' : ''); } catch {} return render(), true; }
  if (e.target.closest('#group')) { state.group = !state.group; try { localStorage.setItem('group', state.group ? '1' : ''); } catch {} return render(), true; }
  const viewBtn = e.target.closest('[data-view]');
  if (viewBtn) { state.view = viewBtn.dataset.view; try { localStorage.setItem('view', state.view); } catch {} return render(), true; }
  const f = e.target.closest('[data-filter]');
  if (f) { state.filter = f.dataset.filter; return render(), true; }
  return false;
}

// Buttons of a card (data-act): dialogs, capture, start and stop.
async function onProjectAction(b) {
  const id = b.closest('[data-id]').dataset.id, act = b.dataset.act;
  if (act === 'logs') return openLogs(id);
  if (act === 'zoom') return openZoom(id);
  if (act === 'note') return openNote(id);
  if (act === 'category') return openCategory(id);
  if (act === 'sheet') return openEdit(id);
  if (act === 'capture') { b.disabled = true; return capturePreview(id); }
  if (b.dataset.external && !confirm(EXTERNAL_STOP)) return;
  b.disabled = true;
  const r = await fetch(`/api/projects/${id}/${act}`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
  if (!r.ok) toast(await apiError(r));
  else if (act === 'claude') toast('Claude Code ouvert dans Terminal');
  await loadStatus();
}

const refresh = () => { loadProjects(); loadUntracked(); loadHealth(); };

// The cards' "⋯" menus close on a click elsewhere, on a click on one of their items, and on Escape.
function closeMenus(except) {
  for (const d of document.querySelectorAll('details.more[open]')) if (d !== except) d.removeAttribute('open');
}

function initEvents() {
  document.addEventListener('click', e => {
    const menu = e.target.closest('details.more');
    closeMenus(e.target.closest('summary') ? menu : null);
    if (onViewClick(e)) return;
    const b = e.target.closest('[data-act]');
    if (b) onProjectAction(b);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenus(); });
  $('#search').addEventListener('input', e => { state.query = e.target.value; render(); });
  $('#rescan').innerHTML = icon('restart');
  $('#rescan').addEventListener('click', refresh);
  $('#sort').addEventListener('change', e => { setSort(e.target.value); render(); });
  window.addEventListener('focus', refresh);
}

initLogs();
initNotes();
initPalette();
initZoom();
initTooltip();
initCategories();
initUntracked();
initSheetForm();
initEvents();
initTheme();
initSky();
initGroups();
initBackupGuide();
initShortcuts();
initServerState(refresh);
try { state.view = localStorage.getItem('view') === 'table' ? 'table' : 'cards'; state.group = !!localStorage.getItem('group'); state.hidePanels = !!localStorage.getItem('hidePanels');
  state.hidePickup = !!localStorage.getItem('hidePickup');
  if (['last', 'name', 'stage', 'last30', 'loc'].includes(localStorage.getItem('sort'))) setSort(localStorage.getItem('sort'));
} catch { /* defaults */ }
initFavicon();
loadProjects();
loadUntracked();
loadHealth();
setInterval(() => { if (!document.hidden) loadStatus(); }, 2000);
setInterval(() => { if (!document.hidden) loadProjects(); }, 30000);
