// Resume note dialog: write a new note, read the history (.reprise.md of the project).

import { $, esc, toast, apiError } from './util.js';
import { findProject } from './state.js';
import { loadProjects } from './render.js';

let noteId = null;

const historyHtml = entries => entries.length
  ? entries.map(e => `<div class="h"><b>${new Date(e.at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</b><div>${esc(e.text)}</div></div>`).join('')
  : '<div class="muted" style="font-size:13px">Aucune note pour l’instant.</div>';

export async function openNote(id) {
  const p = findProject(id);
  if (!p) return;
  noteId = id;
  $('#note-title').textContent = `Note de reprise : ${p.name}`;
  $('#note-text').value = '';
  $('#note-hist').innerHTML = '';
  $('#note').showModal();
  $('#note-text').focus();
  try {
    const { entries } = await (await fetch(`/api/projects/${id}/notes`)).json();
    $('#note-hist').innerHTML = historyHtml(entries);
  } catch { /* server stopped */ }
}

async function saveNote() {
  const text = $('#note-text').value.trim();
  if (!text) return toast('La note est vide');
  const r = await fetch(`/api/projects/${noteId}/notes`, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
  if (!r.ok) return toast(await apiError(r));
  $('#note').close();
  toast('Note enregistrée');
  loadProjects();
}

export function initNotes() {
  $('#note-save').addEventListener('click', saveNote);
  $('#note-close').addEventListener('click', () => $('#note').close());
  $('#note-text').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); saveNote(); } });
}
