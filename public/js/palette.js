// ⌘K palette: find a project from the keyboard and open it. Enter only opens (no side effect);
// starting a server or opening Claude takes a modifier, so a typo followed by Enter never starts anything.

import { $, esc, norm, safeUrl, toast, apiError } from './util.js';
import { state } from './state.js';
import { stageOf, isArchived, isRunning, portTaken, lastCommitTime } from './model.js';
import { loadStatus } from './render.js';
import { openNote } from './notes.js';
import { sheetUrl } from './actions.js';

let palItems = [], palSel = 0;

// Start of a word first, then anywhere in a word; scattered letters only from 3 typed letters on.
export function fuzzy(q, text) {
  q = norm(q); text = norm(text);
  if (!q) return 1;
  const word = text.search(new RegExp(`(^|[^a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  if (word >= 0) return 200 - word;
  const i = text.indexOf(q);
  if (i >= 0) return 100 - i;
  if (q.length < 3) return 0;
  let ti = 0, score = 0;
  for (const c of q) { const f = text.indexOf(c, ti); if (f < 0) return 0; score += f === ti ? 2 : 1; ti = f + 1; }
  return score;
}

// What Enter does: open, never start. The running local site, else the online one, else the project sheet.
function primary(p) {
  if (isRunning(p) && safeUrl(p.localUrl)) return { k: 'local', l: 'Ouvrir en local' };
  if (safeUrl(p.online)) return { k: 'online', l: 'Ouvrir en ligne' };
  return { k: 'sheet', l: 'Fiche' };
}

const startable = p => p.dir && p.start && !portTaken(p) && !(state.status[p.id] ?? {}).managed;

function itemHtml(p, i) {
  const st = stageOf(p.stage), act = primary(p);
  const dot = isRunning(p) ? 'var(--accent)' : st.c; // same orange dot as everywhere else for "running"
  return `<li role="option" id="pal-opt-${i}" data-i="${i}" aria-selected="${i === palSel}"><span class="dot" style="--c:${dot}"></span><span class="nm">${esc(p.name)}</span>
      <span class="st">${isRunning(p) ? 'tourne' : esc(st.label)}</span><span class="go">${act ? `↵ ${esc(act.l)}` : ''}</span></li>`;
}

function renderPalette() {
  const q = $('#pal-input').value;
  // A match in the name counts double a match in the tags or the stack.
  palItems = state.projects.map(p => ({ p, sc: Math.max(2 * fuzzy(q, p.name), fuzzy(q, `${p.tags.join(' ')} ${(state.stats[p.id]?.stack ?? []).join(' ')}`)) }))
    .filter(x => x.sc > 0)
    .sort((a, b) => (isArchived(a.p) - isArchived(b.p)) || b.sc - a.sc || lastCommitTime(b.p) - lastCommitTime(a.p))
    .slice(0, 12).map(x => x.p);
  palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  $('#pal-list').innerHTML = palItems.length ? palItems.map(itemHtml).join('') : '<li class="muted">Aucun projet</li>';
  $('#pal-list').querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  // Screen readers announce the highlighted option while the focus stays in the field.
  if (palItems.length) $('#pal-input').setAttribute('aria-activedescendant', `pal-opt-${palSel}`); else $('#pal-input').removeAttribute('aria-activedescendant');
}

function openPalette() {
  $('#pal-input').value = ''; palSel = 0; renderPalette();
  $('#palette').showModal(); $('#pal-input').focus();
}

async function runAction(p, kind) {
  const open = u => window.open(u, '_blank', 'noopener');
  if (kind === 'local') return open(p.localUrl);
  if (kind === 'sheet') return (location.href = sheetUrl(p));
  if (kind === 'claude') {
    if (!p.dir) return toast('Pas de dossier local');
    const r = await fetch(`/api/projects/${p.id}/claude`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
    return toast(r.ok ? 'Claude Code ouvert dans Terminal' : await apiError(r));
  }
  if (kind === 'online') return safeUrl(p.online) ? open(p.online) : toast('Pas de version en ligne');
  if (kind === 'editor') return p.editorUrl ? (location.href = p.editorUrl) : toast('Pas de dossier local');
  if (kind === 'note') return p.dir ? openNote(p.id) : toast('Pas de dossier local');
  if (kind === 'start') {
    if (!startable(p)) return toast(`${p.name} ne peut pas être lancé d’ici`);
    const r = await fetch(`/api/projects/${p.id}/start`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
    toast(r.ok ? `${p.name} lancé. ⌘K puis ↵ pour l’ouvrir dès qu’il est prêt` : await apiError(r));
    loadStatus();
  }
}

function onPaletteKey(e) {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    palSel = (palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % Math.max(1, palItems.length);
    return renderPalette();
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const p = palItems[palSel];
  if (!p) return;
  const kind = e.ctrlKey ? 'start' : e.metaKey ? 'note' : e.shiftKey ? 'online' : e.altKey ? 'claude' : primary(p).k;
  $('#palette').close();
  if (kind) runAction(p, kind);
}

function onPaletteClick(e) {
  const li = e.target.closest('[data-i]');
  if (!li) return;
  const p = palItems[Number(li.dataset.i)];
  $('#palette').close();
  runAction(p, primary(p).k);
}

export function initPalette() {
  $('#pal-input').addEventListener('input', () => { palSel = 0; renderPalette(); });
  $('#pal-input').addEventListener('keydown', onPaletteKey);
  $('#pal-list').addEventListener('click', onPaletteClick);
  $('#open-palette').addEventListener('click', openPalette);
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if ($('#palette').open) $('#palette').close(); else if (!document.querySelector('dialog[open]')) openPalette();
    }
  });
}
