// Keyboard shortcuts of the main page. They are ignored while typing in a field or when a dialog is open
// (⌘K, the palette, is handled by palette.js).

import { $, esc, toast } from './util.js';
import { state } from './state.js';
import { render } from './render.js';
import { openNote } from './notes.js';

const KEYS = [
  ['/', 'Rechercher un projet'], ['⌘K', 'Aller à un projet'], ['a', 'Aujourd’hui'], ['t', 'Tous les projets'], ['r', 'Rescanner'],
  ['j  →', 'Projet suivant'], ['k  ←', 'Projet précédent'], ['c  c', 'Reprendre avec Claude (projet actif, sinon le premier à reprendre), deux fois pour confirmer'], ['n', 'Note du projet actif'], ['d', 'Fiche et docs du projet actif'],
  ['Échap', 'Effacer la recherche et les filtres'], ['?', 'Cette aide'],
];

// What the coloured marks mean, so that the colour is never the only clue.
const SHAPES = [
  ['run', 'Rond orange : le projet tourne'],
  ['online', 'Cercle : le site est en ligne'],
  ['problem', 'Losange rouge ou jaune : un problème (sauvegarde, projet dormant)'],
];

const busy = e => e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]');
const ITEMS = '.pick[data-id], #list tr[data-id]'; // projects of the current view, in order
const activeCard = () => document.activeElement?.closest?.(ITEMS);

// Moves the keyboard focus to the next or previous project, and brings it into view.
function moveCard(step) {
  const cards = [...document.querySelectorAll(ITEMS)].filter(el => el.offsetParent);
  if (!cards.length) return;
  const i = cards.indexOf(activeCard());
  const next = cards[i < 0 ? 0 : Math.max(0, Math.min(cards.length - 1, i + step))];
  next.tabIndex = -1;
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

function clearFilters() {
  if (state.filter === 'all' && !state.query && !state.stackFilter) return;
  state.filter = 'all'; state.query = ''; state.stackFilter = null;
  $('#search').value = '';
  render();
}

function help() {
  let d = $('#keys');
  if (!d) {
    d = Object.assign(document.createElement('dialog'), { id: 'keys' });
    d.innerHTML = `<div class="dlg-head"><strong>Raccourcis clavier</strong><button data-close>Fermer</button></div>
      <dl class="keys">${KEYS.map(([k, l]) => `<dt><span class="kbd">${esc(k)}</span></dt><dd>${esc(l)}</dd>`).join('')}</dl>
      <p class="keys-legend"><strong>Formes</strong></p>
      <dl class="keys">${SHAPES.map(([cls, l]) => `<dt><span class="legend-mark ${cls}" aria-hidden="true"></span></dt><dd>${esc(l)}</dd>`).join('')}</dl>`;
    d.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === d) d.close(); });
    document.body.append(d);
  }
  d.showModal();
}

// Opening Claude starts a Terminal window: a stray key must not do it. First c asks, a second c within 3 s opens.
const CONFIRM_MS = 3000;
let armed = null;
function claude() {
  const card = activeCard() ?? document.querySelector('.pick[data-id]');
  const btn = card?.querySelector('[data-act="claude"]');
  if (!btn) return;
  const id = card.dataset.id;
  if (armed?.id === id && Date.now() - armed.at < CONFIRM_MS) { armed = null; $('#toast').classList.remove('show'); btn.click(); return; }
  armed = { id, at: Date.now() };
  const name = state.projects.find(p => p.id === id)?.name ?? 'ce projet';
  toast(`Ouvrir Claude dans ${name} ? Appuyez encore sur c.`, { label: 'Ouvrir', run: () => { armed = null; btn.click(); } });
}

const ACTIONS = {
  '/': () => { document.querySelector('[data-view="table"]').click(); $('#search').focus(); },
  a: () => document.querySelector('[data-view="today"]').click(),
  t: () => document.querySelector('[data-view="table"]').click(),
  r: () => $('#rescan').click(),
  j: () => moveCard(1), ArrowRight: () => moveCard(1),
  k: () => moveCard(-1), ArrowLeft: () => moveCard(-1),
  c: claude,
  n: () => { const c = activeCard(); if (c) openNote(c.dataset.id); },
  d: () => { const c = activeCard(); if (c) location.href = `/docs.html?p=${c.dataset.id}`; },
  Escape: clearFilters,
  '?': help,
};

export function initShortcuts() {
  document.addEventListener('keydown', e => {
    if (busy(e) || !ACTIONS[e.key]) return;
    e.preventDefault();
    ACTIONS[e.key]();
  });
}
