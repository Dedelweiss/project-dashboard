// What can be done with a project, shared by "Aujourd'hui" and the table: run and open buttons,
// the "⋯" menu of tools, and the status badges (running, online, deploy, issues).

import { esc, tipAttr, safeUrl } from './util.js';
import { state } from './state.js';
import { portTaken } from './model.js';
import { deployBadge, deployLink } from './deploy.js';
import { attention } from './focus.js';
import { icon } from './icons.js';

export const sheetUrl = p => `/docs.html?p=${encodeURIComponent(p.id)}`;

function localBadge(p, s) {
  if (s.managed && s.stale) return ['wait', 'Réglages modifiés depuis le lancement', 'La commande ou le port a changé dans project.yaml.<br>Relancez pour les appliquer.'];
  if (s.managed) return p.port && !s.portOpen ? ['wait', 'Démarrage…'] : ['ok', `tourne${p.port ? ` sur localhost:${p.port}` : ''}`];
  if (portTaken(p)) {
    const u = s.portUsers?.[0];
    return ['wait', `Port :${p.port} occupé par ${u?.cmd ?? 'un autre programme'}`,
      `Ce n’est pas ce projet.<br>${(s.portUsers ?? []).map(x => `${esc(x.cmd)} (pid ${x.pid})<br>${esc(x.cwd ?? '?')}`).join('<br>')}<br><br>Arrêtez-le, ou changez le port dans project.yaml.`];
  }
  if (s.portOpen) return ['ok', `tourne sur localhost:${p.port} (lancé ailleurs)`];
  if (s.exitCode != null && s.exitCode !== 0) return ['bad', `Arrêté (code ${s.exitCode})`];
  return null; // stopped is the usual state: no badge
}

function onlineBadge(s) {
  if (!s.online) return ['wait', 'Vérification en ligne…'];
  if (s.online.up) return null; // a site that answers needs no badge
  if (s.online.missing) return ['bad', `Site introuvable (${s.online.code})`,
    'Le serveur répond, mais il n’y a pas de site à cette adresse.<br>Vérifiez la clé <b>online</b> dans project.yaml.'];
  return ['bad', `Site injoignable${s.online.code ? ` (${s.online.code})` : ''}`];
}

export function badges(p) {
  const s = state.status[p.id] ?? {}, list = [];
  if (p.dir) list.push(localBadge(p, s));
  if (safeUrl(p.online)) list.push(onlineBadge(s));
  list.push(deployBadge(s.deploy));
  for (const issue of attention(p)) if (issue.card) list.push(['bad', issue.l, issue.tip]);
  const shown = list.filter(Boolean);
  return shown.length ? `<div class="badges">${shown.map(([k, t, tip]) => `<span class="badge ${k}" ${tip ? tipAttr(tip) : ''}><span class="dot"></span>${esc(t)}</span>`).join('')}</div>` : '';
}

function runButton(p, s) {
  const run = `${icon('play')}Lancer`, stop = 'Arrêter';
  if (p.dir && p.start && portTaken(p)) return `<button class="primary" disabled title="Le port ${p.port} est pris par un autre programme">${run}</button>`;
  if (p.dir && s.portOpen && !s.managed) return `<button data-act="stop" data-external="1" class="danger" title="Arrête le processus qui écoute sur ce port, s’il tourne dans le dossier du projet">${stop}</button>`;
  if (p.dir && p.start && s.managed && s.stale) return `<button data-act="restart" class="primary">${icon('restart')}Relancer</button><button data-act="stop" class="danger">${stop}</button>`;
  if (p.dir && p.start) return s.managed ? `<button data-act="stop" class="danger">${stop}</button>` : `<button data-act="start">${run}</button>`;
  return null;
}

function openLink(url, label, enabled, why) {
  if (!enabled) return `<span class="btn open disabled" role="link" aria-disabled="true" title="${esc(why)}">${label}</span>`;
  return `<a class="btn open" href="${esc(url)}" target="_blank" rel="noopener">${label}${icon('external')}</a>`;
}

// Open first (the usual reason to come), then run or stop. `full` adds the links that are not usable yet.
export function mainActions(p, full = true) {
  const s = state.status[p.id] ?? {}, a = [];
  const local = safeUrl(p.localUrl), up = s.portOpen && !portTaken(p);
  if (local && (up || full)) a.push(openLink(local, 'Ouvrir le site local', up, 'Lancez le projet pour l’ouvrir en local'));
  if (safeUrl(p.online)) a.push(openLink(p.online, 'En ligne', true));
  a.push(runButton(p, s));
  return a.filter(Boolean);
}

// Every other tool of a project, in one "⋯" menu (opens upwards near the bottom of a list).
export function toolsMenu(p, up = false) {
  const s = state.status[p.id] ?? {}, m = [], tool = (act, ico, label, tip) => `<button class="tool${act === 'claude' ? ' claude' : ''}" data-act="${act}" title="${tip}">${icon(ico)}${label}</button>`;
  if (p.dir) m.push(tool('claude', 'sparkle', 'Claude', 'Ouvrir Terminal dans le dossier du projet, avec Claude Code'));
  if (p.dir) m.push(tool('note', 'pencil', 'Note de reprise', 'Où j’en suis, la prochaine étape'));
  if (p.dir) m.push(`<a class="btn tool" href="${sheetUrl(p)}">${icon('doc')}Fiche et docs${p.docCount ? ` <span class="n">${p.docCount}</span>` : ''}</a>`);
  if (p.dir && p.start) m.push(tool('logs', 'logs', 'Logs', 'Sortie du projet lancé depuis le dashboard'));
  m.push(tool('category', 'tag', 'Catégorie', 'Ranger le projet dans une catégorie'));
  if (p.source === 'manifest' && p.dir) m.push(tool('sheet', 'sliders', 'Réglages', 'Nom, stade, commande de lancement, port… (project.yaml)'));
  m.push(deployLink(s.deploy));
  if (p.editorUrl) m.push(`<a class="btn tool" href="${esc(p.editorUrl)}" title="${esc(p.dir)}">${icon('code')}Éditeur</a>`);
  const repo = safeUrl(p.repo) ?? safeUrl(p.git?.remote);
  if (repo) m.push(`<a class="btn tool" href="${esc(repo)}" target="_blank" rel="noopener">${icon('branch')}Repo</a>`);
  return `<details class="more${up ? ' up' : ''}"><summary aria-label="Plus d’actions pour ${esc(p.name)}" title="Plus d’actions">⋯</summary><div class="menu">${m.filter(Boolean).join('')}</div></details>`;
}
