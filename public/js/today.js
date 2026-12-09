// "Aujourd'hui": the date and a one-sentence summary, then (beside the projects to pick up)
// the other projects by stage and the work that only exists on this Mac.

import { $, esc, ago, DAY } from './util.js';
import { state } from './state.js';
import { isArchived, isRunning, stageOf, workCommit, syncState, needsBackup } from './model.js';
import { pickupList } from './focus.js';
import { sheetUrl } from './actions.js';

const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

// "d'aujourd'hui", "d'hier", "de vendredi" within a week, "du 20 novembre" beyond.
export function commitDay(t, now = Date.now()) {
  const d = new Date(t), today = new Date(now);
  const days = Math.round((new Date(today.toDateString()) - new Date(d.toDateString())) / DAY);
  if (days <= 0) return 'd’aujourd’hui';
  if (days === 1) return 'd’hier';
  if (days < 7) return `de ${d.toLocaleDateString('fr-FR', { weekday: 'long' })}`;
  return `du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
}

function sentence(current) {
  const running = current.filter(isRunning).length, risky = current.filter(needsBackup).length;
  const latest = [...current].filter(workCommit).sort((a, b) => new Date(workCommit(b).date) - new Date(workCommit(a).date))[0];
  const parts = [running ? `${plural(running, 'projet tourne', 'projets tournent')}.` : 'Aucun projet ne tourne.'];
  if (latest) parts.push(`Le dernier commit date ${commitDay(new Date(workCommit(latest).date).getTime())}, sur ${esc(latest.name)}.`);
  if (risky) parts.push(`${plural(risky, 'projet a', 'projets ont')} du travail qui n’est que sur ce Mac.`);
  return parts.join(' ');
}

function head(current) {
  const now = new Date(), day = now.toLocaleDateString('fr-FR', { weekday: 'long' });
  const date = now.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return `<h1 class="serif today-title">${day[0].toUpperCase()}${day.slice(1)} <em>${date}</em></h1>
    <p class="today-sum">${sentence(current)}</p>`;
}

function byStage(rest) {
  const groups = {};
  for (const p of rest) (groups[p.stage] ??= []).push(p);
  const sorted = Object.entries(groups).sort(([a], [b]) => stageOf(a).o - stageOf(b).o);
  if (!sorted.length) return '';
  return `<h2 class="label">Les autres, par stade</h2>${sorted.map(([stage, ps]) => `<div class="stage-group">
    <h3 class="serif">${esc(stageOf(stage).label)}</h3>
    <ul>${ps.map(p => `<li><a href="${sheetUrl(p)}">${esc(p.name)}</a><span class="time">${p.git?.lastCommit ? ago(p.git.lastCommit.date) : '—'}</span></li>`).join('')}</ul>
  </div>`).join('')}`;
}

function backupBox(current) {
  const list = current.filter(needsBackup);
  if (!list.length) return '';
  return `<h2 class="serif">À mettre à l’abri</h2>
    <p class="muted">${plural(list.length, 'projet a', 'projets ont')} du travail qui n’existe que sur ce Mac.</p>
    <ul>${list.slice(0, 6).map(p => `<li><a href="${sheetUrl(p)}">${esc(p.name)}</a><span class="muted">${esc(syncState(p).l)}</span></li>`).join('')}</ul>
    <button data-backup-guide>Ouvrir le guide de sauvegarde</button>`;
}

// Each block is redrawn only when its content changes (the status is polled every 2 s).
function put(sel, html) {
  const box = $(sel);
  if (box.lastHtml === html) return;
  box.innerHTML = html;
  box.lastHtml = html;
}

export function renderToday() {
  const current = state.projects.filter(p => !isArchived(p));
  if (!current.length) { put('#today-head', ''); put('#by-stage', ''); put('#backup-box', ''); return; }
  const picked = new Set(pickupList(state.projects).map(p => p.id));
  put('#today-head', head(current));
  put('#by-stage', byStage(current.filter(p => !picked.has(p.id))));
  put('#backup-box', backupBox(current));
}
