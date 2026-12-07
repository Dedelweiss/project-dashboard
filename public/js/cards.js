// Card view: one card per project, with preview, stats, status badges and actions.

import { esc, tipAttr, safeUrl, ago, whole } from './util.js';
import { state } from './state.js';
import { stageOf, portTaken, heat, syncState, isRunning } from './model.js';
import { syncHtml, langBar, spark, stackChips } from './indicators.js';
import { deployBadge, deployLink } from './deploy.js';
import { attention } from './focus.js';
import { categoryButton } from './categories.js';
import { icon } from './icons.js';

function localBadge(p, s) {
  if (s.managed && s.stale) return ['wait', 'Réglages modifiés depuis le lancement', 'La commande ou le port a changé dans project.yaml.<br>Relancez pour les appliquer.'];
  if (s.managed) return p.port && !s.portOpen ? ['wait', 'Démarrage…'] : ['ok live', `En cours${p.port ? ` · :${p.port}` : ''}`];
  if (portTaken(p)) {
    const u = s.portUsers?.[0];
    return ['wait', `Port :${p.port} occupé par ${u?.cmd ?? 'un autre programme'}`,
      `Ce n’est pas ce projet.<br>${(s.portUsers ?? []).map(x => `${esc(x.cmd)} (pid ${x.pid})<br>${esc(x.cwd ?? '?')}`).join('<br>')}<br><br>Arrêtez-le, ou changez le port dans project.yaml.`];
  }
  if (s.portOpen) return ['ok live', `Tourne (lancé ailleurs) · :${p.port}`];
  if (s.exitCode != null && s.exitCode !== 0) return ['bad', `Arrêté (code ${s.exitCode})`];
  return null; // stopped is the usual state: no badge
}

function onlineBadge(s) {
  if (!s.online) return ['wait', 'Vérification en ligne…'];
  if (s.online.up) return ['ok', `En ligne${s.online.code ? ` · ${s.online.code}` : ''}`];
  if (s.online.missing) return ['bad', `Introuvable · ${s.online.code}`,
    'Le serveur répond, mais il n’y a pas de site à cette adresse.<br>Vérifiez la clé <b>online</b> dans project.yaml.'];
  return ['bad', `Injoignable${s.online.code ? ` · ${s.online.code}` : ''}`];
}

function runButton(p, s) {
  const run = `${icon('play')}Lancer`, stop = `${icon('stop')}Arrêter`;
  if (p.dir && p.start && portTaken(p)) return `<button class="primary" disabled title="Le port ${p.port} est pris par un autre programme">${run}</button>`;
  if (p.dir && s.portOpen && !s.managed) return `<button data-act="stop" data-external="1" class="danger" title="Arrête le processus qui écoute sur ce port, s’il tourne dans le dossier du projet">${stop}</button>`;
  if (p.dir && p.start && s.managed && s.stale) return `<button data-act="restart" class="primary">${icon('restart')}Relancer</button><button data-act="stop" class="danger">${stop}</button>`;
  if (p.dir && p.start) return s.managed ? `<button data-act="stop" class="danger">${stop}</button>` : `<button data-act="start" class="primary">${run}</button>`;
  return null;
}

function openLink(url, label, enabled = true, why = '') {
  if (!enabled) return `<span class="btn open disabled" role="link" aria-disabled="true" title="${esc(why)}">${label}${icon('external')}</span>`;
  return `<a class="btn open" href="${esc(url)}" target="_blank" rel="noopener">${label}${icon('external')}</a>`;
}

// Main row: run/stop, then the places where the project can be opened.
export function mainActions(p, s) {
  const a = [runButton(p, s)];
  const local = safeUrl(p.localUrl);
  if (local) a.push(openLink(local, 'Local', s.portOpen && !portTaken(p), 'Lancez le projet pour l’ouvrir en local'));
  if (safeUrl(p.online)) a.push(openLink(p.online, 'En ligne'));
  return a.filter(Boolean);
}

// Tool row: the everyday tools stay visible, the occasional ones go into the "⋯" menu.
// Labels sit in .lbl so that a narrow card can fold them down to the icons.
function toolActions(p, s) {
  const t = [], lbl = text => `<span class="lbl">${text}</span>`;
  if (p.dir) t.push(`<button class="tool claude" data-act="claude" aria-label="Claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">${icon('sparkle')}${lbl('Claude')}</button>`);
  if (p.dir) t.push(`<a class="btn tool" href="/docs.html?p=${p.id}" aria-label="Docs" title="Fiche du projet et ses documents Markdown, exportables en PDF">${icon('doc')}${lbl('Docs')}${p.docCount ? `<span class="n">${p.docCount}</span>` : ''}</a>`);
  if (p.dir && p.start) t.push(`<button class="tool" data-act="logs" aria-label="Logs" title="Sortie du projet lancé depuis le dashboard">${icon('logs')}${lbl('Logs')}</button>`);
  if (p.dir) t.push(`<button class="tool" data-act="note" aria-label="Note de reprise" title="Note de reprise : où j’en suis, la prochaine étape">${icon('pencil')}${lbl('Note')}</button>`);
  const menu = moreMenu(p, s);
  if (menu) t.push(menu);
  return t;
}

function moreMenu(p, s) {
  const m = [];
  if (p.source === 'manifest' && p.dir) m.push(`<button class="tool" data-act="sheet" title="Nom, stade, commande de lancement, port… (project.yaml)">${icon('sliders')}Réglages</button>`);
  m.push(deployLink(s.deploy));
  if (p.editorUrl) m.push(`<a class="btn tool" href="${esc(p.editorUrl)}" title="${esc(p.dir)}">${icon('code')}Éditeur</a>`);
  const repo = safeUrl(p.repo) ?? safeUrl(p.git?.remote);
  if (repo) m.push(`<a class="btn tool" href="${esc(repo)}" target="_blank" rel="noopener">${icon('branch')}Repo</a>`);
  const items = m.filter(Boolean);
  return items.length ? `<details class="more"><summary class="tool" aria-label="Plus d’outils" title="Plus d’outils">⋯</summary><div class="menu">${items.join('')}</div></details>` : null;
}

export function statusZone(p) {
  const s = state.status[p.id] ?? {};
  const badges = [];
  if (p.dir) badges.push(localBadge(p, s));
  if (safeUrl(p.online)) badges.push(onlineBadge(s));
  badges.push(deployBadge(s.deploy));
  for (const issue of attention(p)) if (issue.card) badges.push(['bad', issue.l, issue.tip]);
  const shown = badges.filter(Boolean), main = mainActions(p, s), tools = toolActions(p, s);
  return (shown.length ? `<div class="badges">${shown.map(([k, t, tip]) => `<span class="badge ${k}" ${tip ? tipAttr(tip) : ''}><span class="dot"></span>${esc(t)}</span>`).join('')}</div>` : '')
    + (main.length ? `<div class="actions">${main.join('')}</div>` : '')
    + (tools.length ? `<div class="actions tools">${tools.join('')}</div>` : '');
}

export function thumbKey(p) {
  const v = state.status[p.id]?.preview;
  return v ? [v.at, v.capturing, v.possible, v.error, v.disabled].join('|') : '';
}

// One or two letters standing for the project when there is no capture.
function monogram(name) {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '?').slice(0, 2)).toUpperCase();
}

// Same box as a capture, so that every card keeps the same top and the titles line up.
const placeholder = (p, inner = '') =>
  `<div class="thumb-empty"><span class="mark" aria-hidden="true">${esc(monogram(p.name))}</span>${inner}</div>`;

export function thumb(p) {
  const v = state.status[p.id]?.preview;
  if (!v || v.disabled) return placeholder(p);
  if (v.at && !v.capturing) {
    const cap = v.custom ? '' : `<span class="cap">${esc(v.source)} · ${ago(new Date(v.at).toISOString())}</span>`;
    return `<button class="thumb ${v.mobile ? 'mobile' : ''}" data-act="zoom" aria-label="Agrandir l’aperçu">
      <img src="/api/projects/${p.id}/preview.png?t=${v.at}" alt="Aperçu de ${esc(p.name)}" loading="lazy">${cap}</button>`;
  }
  if (v.capturing) return placeholder(p, '<span class="cap"><span class="spin"></span>Capture de l’aperçu…</span>');
  if (v.possible) return placeholder(p, `${v.error ? `<span class="cap err">${esc(v.error)}</span>` : ''}<button class="capture" data-act="capture">${icon('camera')}Capturer l’aperçu</button>`);
  if (p.localUrl) return placeholder(p, '<span class="cap">Aperçu au prochain lancement</span>');
  return placeholder(p);
}

const DEFAULT_BRANCHES = new Set(['main', 'master']);

// When the project was last touched; a green dot while it is active.
function whenHtml(p) {
  const c = p.git?.lastCommit, h = heat(p);
  if (!c) return null;
  const tip = `${h ? `<b>${esc(h.l)}</b><br>` : ''}Dernier commit : ${esc(c.message)}`;
  return `<span class="when" ${tipAttr(tip)}>${h?.k === 'good' ? '<span class="dot"></span>' : ''}${ago(c.date)}</span>`;
}

// 12-week sparkline, with the commit counts in its label.
function activityHtml(act) {
  if (!act) return '';
  const first = act.first ? ` · premier commit le ${new Date(act.first).toLocaleDateString('fr-FR')}` : '';
  return `<span class="act" title="${act.last30} commit${act.last30 > 1 ? 's' : ''} sur 30 j · ${whole.format(act.total)} au total${first}">${spark(act.weeks)}</span>`;
}

// One quiet line: last commit, backup state, uncommitted changes, and the branch when it is not the
// default one (last, so that a long name is what gets cut).
function gitLine(p, act) {
  const g = p.git, sync = syncState(p);
  const items = [
    whenHtml(p),
    syncHtml(sync),
    g?.dirty && !sync?.dirty ? `<span ${tipAttr(`${g.dirty} fichier${g.dirty > 1 ? 's' : ''} modifié${g.dirty > 1 ? 's' : ''}, pas encore commité${g.dirty > 1 ? 's' : ''}`)}>${g.dirty} modif${g.dirty > 1 ? 's' : ''}</span>` : null,
    !p.dir && '<span>en ligne uniquement</span>',
    g?.branch && !DEFAULT_BRANCHES.has(g.branch) && `<span class="branch" title="Branche ${esc(g.branch)}">${icon('branch')}<span>${esc(g.branch)}</span></span>`,
  ].filter(Boolean);
  if (!items.length && !act) return '';
  return `<div class="gitline"><div class="facts">${items.join('')}</div>${activityHtml(act)}</div>`;
}

// Category (a button to change it) and tags, as a small line above the name.
const eyebrow = p => `<div class="eyebrow">${categoryButton(p)}${p.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;

export function card(p, pal) {
  const st = stageOf(p.stage), s = state.stats[p.id];
  return `<article class="card${isRunning(p) ? ' running' : ''}${heat(p)?.k === 'serious' ? ' dormant' : ''}" data-id="${p.id}" style="--c:${st.c}">
    <div class="thumb-zone" data-key="${esc(thumbKey(p))}">${thumb(p)}</div>
    <div class="head">${eyebrow(p)}
      <div class="top"><h2 title="${esc(p.name)}">${esc(p.name)}</h2><span class="stage"><span class="dot"></span>${esc(st.label)}</span></div></div>
    ${p.error ? `<div class="error">${esc(p.error)}</div>` : ''}
    ${p.description ? `<p class="desc" title="${esc(p.description)}">${esc(p.description)}</p>` : ''}
    ${stackChips(s?.stack ?? p.stack, 5)}
    ${p.next.length ? `<div class="next"><div class="label">Suite</div><ul>${p.next.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
    ${p.note ? `<div class="note" data-act="note" ${tipAttr('Cliquer pour modifier ou voir l’historique')}><div class="label">Reprise · ${ago(p.note.at)}</div><p>${esc(p.note.text)}</p></div>` : ''}
    <div class="foot">
      ${langBar(s?.languages, pal)}
      ${gitLine(p, s?.activity)}
      <div class="status-zone">${statusZone(p)}</div>
    </div>
  </article>`;
}
