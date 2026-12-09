// Folders of the scanned roots without project.yaml: a strip to spot them; the form itself is in sheet-form.js.

import { $, esc } from './util.js';
import { openCreate } from './sheet-form.js';

const HIDDEN_KEY = 'untracked-hidden';
let folders = [];

function hiddenSet() {
  try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]')); } catch { return new Set(); }
}

function hide(id) {
  const set = hiddenSet().add(id);
  try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...set])); } catch { /* storage blocked */ }
  draw();
}

const folderButton = f =>
  `<span class="ut-item"><button data-ut-add="${f.id}" title="${esc(f.shown)}">Ajouter « ${esc(f.folder)} »</button>` +
  `<button class="ghost" data-ut-hide="${f.id}" aria-label="Ne plus proposer ${esc(f.folder)}" title="Ne plus proposer">✕</button></span>`;

function draw() {
  const hidden = hiddenSet();
  const shown = folders.filter(f => !hidden.has(f.id));
  const n = shown.length;
  $('#untracked').innerHTML = n
    ? `<div class="untracked"><span>${n} dossier${n > 1 ? 's' : ''} pas encore dans le dashboard :</span>${shown.map(folderButton).join('')}</div>`
    : '';
}

export async function loadUntracked() {
  try { folders = await (await fetch('/api/untracked')).json(); draw(); } catch { /* server stopped */ }
}

export function initUntracked() {
  $('#untracked').addEventListener('click', e => {
    const add = e.target.closest('[data-ut-add]');
    const folder = add && folders.find(f => f.id === add.dataset.utAdd);
    if (folder) return openCreate(folder, loadUntracked);
    const h = e.target.closest('[data-ut-hide]');
    if (h) hide(h.dataset.utHide);
  });
}
