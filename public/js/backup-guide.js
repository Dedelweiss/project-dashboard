// Backup guide: for each project whose work is at risk, what is wrong and the command that fixes it.
// The dashboard never commits by itself. For a push or a new GitHub repo, a click runs the command in
// Terminal (the server picks it, see backup-commands.js); a commit goes through Claude. Clicking the
// command copies it.

import { $, esc, toast, apiError, getJson } from './util.js';
import { findProject } from './state.js';
import { syncState } from './model.js';
import { focusList } from './focus.js';
import { loadProjects } from './render.js';
import { icon } from './icons.js';
import { runnableBackup, repoName } from './backup-commands.js';

// { why, cmd, run, local }. run: the dashboard can launch cmd in Terminal. local: the project can be
// declared "local only" instead.
function advice(p) {
  const g = p.git, run = runnableBackup(p, g);
  if (!g) return { why: 'Rien n’est versionné : aucun historique, aucune sauvegarde.', cmd: 'git init && git add -A && git commit -m "Premier commit"' };
  if (!g.sync?.hasRemote) return { why: 'Les commits n’existent que sur ce Mac.', cmd: run?.cmd ?? `gh repo create ${repoName(p.dir)} --private --source . --push`, run: !!run, local: true };
  if (g.sync.unpushed > 0 && !syncState(p).dirty) return { why: `${g.sync.unpushed} commit${g.sync.unpushed > 1 ? 's' : ''} sur aucune branche distante.`, cmd: run?.cmd ?? 'git push --all -u origin', run: !!run };
  return { why: `${g.dirty} fichier${g.dirty > 1 ? 's' : ''} modifié${g.dirty > 1 ? 's' : ''} hors de tout commit.`, cmd: 'git add -A && git commit -m "…"' };
}

function row(p) {
  const a = advice(p);
  return `<div class="bk" data-id="${p.id}">
    <div class="bk-head"><strong>${esc(p.name)}</strong><span class="heat ${syncState(p).k}"><span class="dot"></span>${esc(syncState(p).l)}</span></div>
    <div class="muted">${esc(a.why)}</div>
    <button class="bk-cmd" data-copy="${esc(a.cmd)}" title="Copier la commande"><code>${esc(a.cmd)}</code></button>
    <div class="actions">
      ${a.run ? `<button class="tool" data-run title="Ouvrir Terminal dans le dossier du projet et lancer cette commande">${icon('code')}Lancer dans Terminal</button>` : ''}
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

// The server recomputes the command from the project's git state; only the project id is sent.
async function runInTerminal(button) {
  const p = findProject(button.closest('[data-id]').dataset.id);
  button.disabled = true;
  try {
    const r = await fetch(`/api/projects/${p.id}/backup`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
    toast(r.ok ? `${p.name} : commande lancée dans Terminal` : await apiError(r));
  } catch (e) { toast(e.message); }
  button.disabled = false;
}

export function initBackupGuide() {
  $('#backup-close').addEventListener('click', () => $('#backup').close());
  $('#backup-guide').addEventListener('click', openBackupGuide);
  // Also opened from the "À mettre à l'abri" block of "Aujourd'hui".
  document.addEventListener('click', e => { if (e.target.closest('[data-backup-guide]')) openBackupGuide(); });
  $('#backup').addEventListener('click', async e => {
    const copy = e.target.closest('[data-copy]');
    if (copy) { await navigator.clipboard.writeText(copy.dataset.copy).then(() => toast('Commande copiée'), () => toast('Copie impossible')); return; }
    if (e.target.closest('[data-run]')) return runInTerminal(e.target.closest('[data-run]'));
    if (e.target.closest('[data-local]')) markLocal(e.target.closest('[data-id]').dataset.id);
  });
}
