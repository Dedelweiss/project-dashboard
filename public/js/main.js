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

const EXTERNAL_STOP = 'Ce projet a été lancé en dehors du dashboard (terminal, éditeur…). L’arrêter quand même ?';

// Filters, sorting and view switch. Returns true when the click was one of them.
function onViewClick(e) {
  const stackBtn = e.target.closest('[data-stack]');
  if (stackBtn) { state.stackFilter = state.stackFilter === stackBtn.dataset.stack ? null : stackBtn.dataset.stack; return render(), true; }
  if (e.target.closest('[data-clear-stack]')) { state.stackFilter = null; return render(), true; }
  const sortTh = e.target.closest('th[data-sort]');
  if (sortTh) {
    const k = sortTh.dataset.sort;
    state.sort = state.sort.key === k ? { key: k, dir: -state.sort.dir } : { key: k, dir: k === 'name' || k === 'stage' ? 1 : -1 };
    return render(), true;
  }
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
  if (act === 'capture') { b.disabled = true; return capturePreview(id); }
  if (b.dataset.external && !confirm(EXTERNAL_STOP)) return;
  b.disabled = true;
  const r = await fetch(`/api/projects/${id}/${act}`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
  if (!r.ok) toast(await apiError(r));
  else if (act === 'claude') toast('Claude Code ouvert dans Terminal');
  await loadStatus();
}

function initEvents() {
  document.addEventListener('click', e => {
    if (onViewClick(e)) return;
    const b = e.target.closest('[data-act]');
    if (b) onProjectAction(b);
  });
  $('#search').addEventListener('input', e => { state.query = e.target.value; render(); });
  $('#rescan').addEventListener('click', loadProjects);
  window.addEventListener('focus', loadProjects);
}

initLogs();
initNotes();
initPalette();
initZoom();
initTooltip();
initCategories();
initEvents();
try { state.view = localStorage.getItem('view') === 'table' ? 'table' : 'cards'; state.group = !!localStorage.getItem('group'); } catch {}
initFavicon();
loadProjects();
loadHealth();
setInterval(() => { if (!document.hidden) loadStatus(); }, 2000);
setInterval(() => { if (!document.hidden) loadProjects(); }, 30000);
