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
export const lastCommitTime = p => (p.git?.lastCommit ? new Date(p.git.lastCommit.date).getTime() : 0);
export const daysSince = p => (lastCommitTime(p) ? (Date.now() - lastCommitTime(p)) / DAY : null);

export function heat(p) {
  const d = daysSince(p);
  if (d == null || norm(p.stage) === 'en pause' || isArchived(p)) return null;
  if (d < 7) return { k: 'good', l: 'Actif' };
  if (d < 30) return { k: 'warning', l: 'Ralenti' };
  return { k: 'serious', l: `Dormant · ${Math.floor(d)} j` };
}

export function syncState(p) {
  if (!p.dir || isArchived(p)) return null;
  const g = p.git;
  if (!g) return { k: 'serious', l: 'Pas de git', tip: 'Rien n’est versionné : aucun historique, aucune sauvegarde.' };
  if (!g.sync?.hasRemote) return { k: 'serious', l: 'Aucun remote', tip: 'Les commits n’existent que sur ce Mac. Si le disque lâche, ils sont perdus.<br>Ex. : <b>gh repo create --private --source . --push</b>' };
  if (g.sync.unpushed > 0) return { k: 'warning', l: `${g.sync.unpushed} commit${g.sync.unpushed > 1 ? 's' : ''} non poussé${g.sync.unpushed > 1 ? 's' : ''}`, tip: 'Présents sur aucune branche distante (état au dernier fetch).' };
  const days = g.dirty && g.sync.dirtySince ? (Date.now() - new Date(g.sync.dirtySince)) / DAY : 0;
  if (days >= 7) return { k: 'warning', l: `Modifs non commitées depuis ${Math.floor(days)} j`, tip: `${g.dirty} fichier${g.dirty > 1 ? 's' : ''} modifié${g.dirty > 1 ? 's' : ''} hors de tout commit.` };
  return { k: 'ok' };
}

export const needsBackup = p => ['serious', 'warning'].includes(syncState(p)?.k);
