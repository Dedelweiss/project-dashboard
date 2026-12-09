// What a project's data means: stage, running state, activity heat, backup state.

import { norm, DAY } from './util.js';
import { state } from './state.js';

const STAGES = {
  'en ligne': { label: 'En ligne', c: 'var(--s-online)', o: 1 },
  'mvp': { label: 'MVP', c: 'var(--s-mvp)', o: 2 },
  'prototype': { label: 'Prototype', c: 'var(--s-proto)', o: 3 },
  'idee': { label: 'Idée', c: 'var(--s-idee)', o: 4 },
  'en pause': { label: 'En pause', c: 'var(--s-pause)', o: 5 },
  'abandonne': { label: 'Abandonné', c: 'var(--s-pause)', o: 6 },
  'archive': { label: 'Archivé', c: 'var(--s-pause)', o: 7 },
};
const ARCHIVED = new Set(['archive', 'abandonne']);
export const IN_PROGRESS = new Set(['idee', 'prototype', 'mvp']);
export const isArchived = p => ARCHIVED.has(norm(p.stage));
export const stageOf = s => STAGES[norm(s)] ?? { label: s || '—', c: 'var(--muted)', o: 9, custom: true };

export const portTaken = p => !!(state.status[p.id]?.portOpen && state.status[p.id]?.portOwner === 'other');
export const isRunning = p => !!(state.status[p.id]?.managed || (state.status[p.id]?.portOpen && !portTaken(p)));
// Up = it answers: started by the dashboard and its port open, or running from elsewhere.
export function isUp(p) {
  const s = state.status[p.id] ?? {};
  return s.managed ? !s.stale && (!p.port || !!s.portOpen) : !!s.portOpen && !portTaken(p);
}
export const lastCommitTime = p => (p.git?.lastCommit ? new Date(p.git.lastCommit.date).getTime() : 0);
// Last real work: docs passes left out (see src/git.js), the last commit when git did not say.
export const lastWorkTime = p => (p.git?.lastWork ? new Date(p.git.lastWork).getTime() : lastCommitTime(p));
// The commit to show beside a project: the newest that is not a docs pass.
export const workCommit = p => p.git?.workCommit ?? p.git?.lastCommit ?? null;
export const daysSince = p => (lastWorkTime(p) ? (Date.now() - lastWorkTime(p)) / DAY : null);

export function heat(p) {
  const d = daysSince(p);
  if (d == null || norm(p.stage) === 'en pause' || isArchived(p)) return null;
  if (d < 7) return { k: 'good', l: 'Actif' };
  if (d < 30) return { k: 'warning', l: 'Ralenti' };
  return { k: 'serious', l: `Dormant depuis ${Math.floor(d)} j` };
}

const STALE_DAYS = 7; // unsaved work older than this is an alert, younger is work in progress
const NO_REMOTE_TIP = 'Les commits n’existent que sur ce Mac. Si le disque lâche, ils sont perdus.<br>Ex. : <b>gh repo create --private --source . --push</b><br><br>Projet volontairement local ? Réglages › Sauvegarde.';

// Days since the oldest uncommitted change, 0 when the work tree is clean.
const dirtyDays = g => (g.dirty && g.sync?.dirtySince ? (Date.now() - new Date(g.sync.dirtySince)) / DAY : 0);

// Backup state. k: 'serious' | 'warning' = work at risk (an alert), 'note' = worth knowing, 'ok'.
// dirty: true when the label already tells about the uncommitted changes.
export function syncState(p) {
  if (!p.dir || isArchived(p)) return null;
  const g = p.git;
  if (!g) return { k: 'serious', l: 'Pas de git', tip: 'Rien n’est versionné : aucun historique, aucune sauvegarde.' };
  const localOnly = !g.sync?.hasRemote && p.backup === 'local';
  if (!g.sync?.hasRemote && !localOnly) return { k: 'serious', l: 'Pas de dépôt distant', tip: NO_REMOTE_TIP };
  const unpushed = g.sync?.unpushed ?? 0, days = dirtyDays(g);
  const toPush = `${unpushed} commit${unpushed > 1 ? 's' : ''} à pousser`;
  if (unpushed > 0 && (daysSince(p) ?? 0) >= STALE_DAYS) return { k: 'warning', l: toPush, tip: `Commits présents sur aucune branche distante, et plus rien depuis ${Math.floor(daysSince(p))} j (état au dernier fetch).` };
  if (days >= STALE_DAYS) return { k: 'warning', dirty: true, l: `Fichiers modifiés depuis ${Math.floor(days)} j`, tip: `${g.dirty} fichier${g.dirty > 1 ? 's' : ''} modifié${g.dirty > 1 ? 's' : ''} hors de tout commit.` };
  if (unpushed > 0) return { k: 'note', l: toPush, tip: 'Commits récents, présents sur aucune branche distante (état au dernier fetch).' };
  if (localOnly) return { k: 'note', l: 'Local uniquement', tip: 'Projet déclaré sans dépôt distant (Réglages › Sauvegarde).' };
  return { k: 'ok' };
}

export const needsBackup = p => ['serious', 'warning'].includes(syncState(p)?.k);
