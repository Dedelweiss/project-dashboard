// Groups of projects counted by the overview tiles, also usable as list filters,
// and the inconsistencies that make a project need a look.

import { norm, esc } from './util.js';
import { state } from './state.js';
import { isArchived, IN_PROGRESS, needsBackup, lastCommitTime } from './model.js';

const DEPLOY_GRACE = 15 * 60_000; // time for the host to build a pushed commit

// Last commit pushed on the deployed branch, but newer than the production deploy.
function undeployed(p, d) {
  const g = p.git;
  if (d?.state !== 'ready' || !d.at || !g?.lastCommit || g.sync?.unpushed !== 0) return false;
  if (d.branch && g.branch !== d.branch) return false;
  return new Date(g.lastCommit.date) - new Date(d.at) > DEPLOY_GRACE;
}

// Another current project that declares the same local port: both cannot run at once.
const portClash = p => p.port && p.dir && state.projects.find(o => o !== p && o.dir && o.port === p.port && !isArchived(o));

// Issues of a project: { l: short text, tip, card: true when no card badge already shows it }.
export function attention(p) {
  if (isArchived(p)) return [];
  const s = state.status[p.id] ?? {}, d = s.deploy, out = [];
  const online = norm(p.stage) === 'en ligne';
  if (online && !p.online) out.push({ l: 'Stade « en ligne » sans adresse', tip: 'Ajoutez la clé <b>online</b> dans project.yaml.', card: true });
  const clash = portClash(p);
  if (clash) out.push({ l: `Port :${p.port} aussi déclaré par ${clash.name}`, card: true,
    tip: 'Les deux projets ne peuvent pas tourner en même temps.<br>Changez le port de l’un des deux dans <b>Réglages</b>.' });
  if (s.online?.missing) out.push({ l: 'Site introuvable' });
  else if (s.online && !s.online.up) out.push({ l: 'Site injoignable' });
  if (d?.state === 'error') out.push({ l: 'Échec du dernier déploiement' });
  if (undeployed(p, d)) {
    out.push({ l: 'Dernier commit pas encore en ligne', card: true,
      tip: `Commit poussé sur ${esc(p.git.branch)}, mais le dernier déploiement en production est plus ancien.<br>Déploiement automatique coupé, ou commit ignoré par l’hébergeur ?` });
  }
  return out;
}

const current = () => state.projects.filter(p => !isArchived(p));
const DAY = 864e5;
// Last real work (docs passes left out, see src/git.js); the last commit when git did not say.
const lastWorkTime = p => (p.git?.lastWork ? new Date(p.git.lastWork).getTime() : lastCommitTime(p));
const workDays = p => (lastWorkTime(p) ? (Date.now() - lastWorkTime(p)) / DAY : null);

const active = p => workDays(p) != null && workDays(p) < 7;
const dormant = p => IN_PROGRESS.has(norm(p.stage)) && workDays(p) != null && workDays(p) >= 30;

// Overview tiles that filter the list on click.
export const FOCUS = {
  active: { label: 'Actifs cette semaine', test: active },
  dormant: { label: 'Dormants', test: dormant },
  backup: { label: 'À sauvegarder', test: needsBackup },
  check: { label: 'À vérifier', test: p => attention(p).length > 0 },
};

export const focusList = key => current().filter(FOCUS[key].test);

const PICKUP_DAYS = 21;

// Last time the project was worked on: its last real work or its last resume note.
export const lastTouched = p => Math.max(lastWorkTime(p), p.note ? new Date(p.note.at).getTime() : 0);

// Projects to pick up: local, neither paused nor archived, touched in the last three weeks; latest first.
export function pickupList(projects, max = 3, now = Date.now()) {
  return projects
    .filter(p => p.dir && !isArchived(p) && norm(p.stage) !== 'en pause' && now - lastTouched(p) < PICKUP_DAYS * DAY)
    .sort((a, b) => lastTouched(b) - lastTouched(a))
    .slice(0, max);
}

// Changes when the "À vérifier" tile must be redrawn.
export const attentionKey = () => current().map(p => attention(p).map(a => a.l).join(',')).join('|');
