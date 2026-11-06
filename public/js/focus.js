// Groups of projects counted by the overview tiles, also usable as list filters,
// and the inconsistencies that make a project need a look.

import { norm, esc } from './util.js';
import { state } from './state.js';
import { isArchived, daysSince, IN_PROGRESS, needsBackup } from './model.js';

const DEPLOY_GRACE = 15 * 60_000; // time for the host to build a pushed commit

// Last commit pushed on the deployed branch, but newer than the production deploy.
function undeployed(p, d) {
  const g = p.git;
  if (d?.state !== 'ready' || !d.at || !g?.lastCommit || g.sync?.unpushed !== 0) return false;
  if (d.branch && g.branch !== d.branch) return false;
  return new Date(g.lastCommit.date) - new Date(d.at) > DEPLOY_GRACE;
}

// Issues of a project: { l: short text, tip, card: true when no card badge already shows it }.
export function attention(p) {
  if (isArchived(p)) return [];
  const s = state.status[p.id] ?? {}, d = s.deploy, out = [];
  const online = norm(p.stage) === 'en ligne';
  if (online && !p.online) out.push({ l: 'Stade « en ligne » sans adresse', tip: 'Ajoutez la clé <b>online</b> dans project.yaml.', card: true });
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
const active = p => daysSince(p) != null && daysSince(p) < 7;
const dormant = p => IN_PROGRESS.has(norm(p.stage)) && daysSince(p) != null && daysSince(p) >= 30;

// Overview tiles that filter the list on click.
export const FOCUS = {
  active: { label: 'Actifs cette semaine', test: active },
  dormant: { label: 'Dormants', test: dormant },
  backup: { label: 'À sauvegarder', test: needsBackup },
  check: { label: 'À vérifier', test: p => attention(p).length > 0 },
};

export const focusList = key => current().filter(FOCUS[key].test);

// Changes when the "À vérifier" tile must be redrawn.
export const attentionKey = () => current().map(p => attention(p).map(a => a.l).join(',')).join('|');
