// Backup guide: for each project whose work is at risk, what is wrong and the command that fixes it.
// The dashboard never pushes or commits by itself: it gives the command, opens a terminal, or records
// that the project is local on purpose.

import { $, esc, toast, apiError, getJson } from './util.js';
import { findProject } from './state.js';
import { syncState } from './model.js';
import { focusList } from './focus.js';
import { loadProjects } from './render.js';
import { icon } from './icons.js';

const folderName = p => p.dir.replace(/\/+$/, '').split('/').pop();

// { why, cmd, local } — local: the project can be declared "local only" instead.
function advice(p) {
  const g = p.git;
  if (!g) return { why: 'Rien n’est versionné : aucun historique, aucune sauvegarde.', cmd: 'git init && git add -A && git commit -m "Premier commit"' };
  if (!g.sync?.hasRemote) return { why: 'Les commits n’existent que sur ce Mac.', cmd: `gh repo create ${folderName(p)} --private --source . --push`, local: true };
  if (g.sync.unpushed > 0 && !syncState(p).dirty) return { why: `${g.sync.unpushed} commit${g.sync.unpushed > 1 ? 's' : ''} sur aucune branche distante.`, cmd: 'git push' };
  return { why: `${g.dirty} fichier${g.dirty > 1 ? 's' : ''} modifié${g.dirty > 1 ? 's' : ''} hors de tout commit.`, cmd: 'git add -A && git commit -m "…"' };
}

function row(p) {
  const a = advice(p);
  return `<div class="bk" data-id="${p.id}">
    <div class="bk-head"><strong>${esc(p.name)}</strong><span class="heat ${syncState(p).k}"><span class="dot"></span>${esc(syncState(p).l)}</span></div>
    <div class="muted">${esc(a.why)}</div>
    <code class="bk-cmd">${esc(a.cmd)}</code>
    <div class="actions">
      <button class="tool" data-copy="${esc(a.cmd)}">Copier la commande</button>
      <button class="tool claude" data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">${icon('sparkle')}Ouvrir dans Claude</button>
      ${a.local && p.source === 'manifest' ? '<button class="tool" data-local title="Projet volontairement sans dépôt distant : plus d’alerte">Local uniquement</button>' : ''}
    </div>
  </div>`;
}

function draw() {
  const list = focusList('backup');
  $('#backup-title').textContent = `Guide de sauvegarde : ${list.length} projet${list.length > 1 ? 's' : ''}`;
  $('#backup-body').innerHTML = list.map(row).join('') || '<p class="muted">Tout est sauvegardé.</p>';
}

export function openBackupGuide() {
  draw();
  $('#backup').showModal();
}

// Writes "backup: local" in the project's project.yaml, through the settings form's own route.
async function markLocal(id) {
  const p = findProject(id);
  try {
    const { version, fields } = await getJson(`/api/projects/${id}/manifest`);
    const r = await fetch(`/api/projects/${id}/manifest`, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify({ ...fields, backup: 'local', version }) });
    if (!r.ok) return toast(await apiError(r));
  } catch (e) { return toast(e.message); }
  toast(`${p.name} : local uniquement`);
  await loadProjects();
  draw();
}

export function initBackupGuide() {
  $('#backup-close').addEventListener('click', () => $('#backup').close());
  $('#backup-guide').addEventListener('click', openBackupGuide);
  // Also opened from the "À mettre à l'abri" block of "Aujourd'hui".
  document.addEventListener('click', e => { if (e.target.closest('[data-backup-guide]')) openBackupGuide(); });
  $('#backup').addEventListener('click', async e => {
    const copy = e.target.closest('[data-copy]');
    if (copy) { await navigator.clipboard.writeText(copy.dataset.copy).then(() => toast('Commande copiée'), () => toast('Copie impossible')); return; }
    if (e.target.closest('[data-local]')) markLocal(e.target.closest('[data-id]').dataset.id);
  });
}
