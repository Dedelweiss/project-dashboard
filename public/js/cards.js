// Card view: one card per project, with preview, stats, status badges and actions.

import { esc, tipAttr, safeUrl, ago, compact, whole } from './util.js';
import { state } from './state.js';
import { stageOf, portTaken, heat, syncState } from './model.js';
import { heatHtml, syncHtml, langBar, langText, spark, stackChips } from './indicators.js';
import { deployBadge, deployLink } from './deploy.js';
import { attention } from './focus.js';
import { categoryButton } from './categories.js';

function localBadge(p, s) {
  if (s.managed) return p.port && !s.portOpen ? ['wait', 'Démarrage…'] : ['ok', `En cours${p.port ? ` · :${p.port}` : ''}`];
  if (portTaken(p)) {
    const u = s.portUsers?.[0];
    return ['wait', `Port :${p.port} occupé par ${u?.cmd ?? 'un autre programme'}`,
      `Ce n’est pas ce projet.<br>${(s.portUsers ?? []).map(x => `${esc(x.cmd)} (pid ${x.pid})<br>${esc(x.cwd ?? '?')}`).join('<br>')}<br><br>Arrêtez-le, ou changez le port dans project.yaml.`];
  }
  if (s.portOpen) return ['ok', `Tourne (lancé ailleurs) · :${p.port}`];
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
  if (p.dir && p.start && portTaken(p)) return `<button class="primary" disabled title="Le port ${p.port} est pris par un autre programme">▶ Lancer</button>`;
  if (p.dir && s.portOpen && !s.managed) return '<button data-act="stop" data-external="1" class="danger" title="Arrête le processus qui écoute sur ce port, s’il tourne dans le dossier du projet">■ Arrêter</button>';
  if (p.dir && p.start) return s.managed ? '<button data-act="stop" class="danger">■ Arrêter</button>' : '<button data-act="start" class="primary">▶ Lancer</button>';
  return null;
}

function actions(p, s) {
  const a = [runButton(p, s)];
  const local = safeUrl(p.localUrl);
  if (local) a.push(`<a class="btn ${s.portOpen && !portTaken(p) ? '' : 'disabled'}" href="${esc(local)}" target="_blank" rel="noopener">Local ↗</a>`);
  if (safeUrl(p.online)) a.push(`<a class="btn" href="${esc(p.online)}" target="_blank" rel="noopener">En ligne ↗</a>`);
  a.push(deployLink(s.deploy));
  if (p.dir && p.start) a.push('<button data-act="logs">Logs</button>');
  if (p.dir) a.push(`<a class="btn ghost" href="/docs.html?p=${p.id}" title="Fiche du projet et ses documents Markdown, exportables en PDF">Fiche${p.docCount ? ` & docs · ${p.docCount}` : ''}</a>`);
  if (p.dir) a.push('<button class="ghost" data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">✳ Claude</button>');
  if (p.dir) a.push(`<button class="ghost" data-act="note">✎ ${p.note ? 'Note' : 'Note de reprise'}</button>`);
  if (p.editorUrl) a.push(`<a class="btn ghost" href="${esc(p.editorUrl)}" title="${esc(p.dir)}">Éditeur</a>`);
  const repo = safeUrl(p.repo) ?? safeUrl(p.git?.remote);
  if (repo) a.push(`<a class="btn ghost" href="${esc(repo)}" target="_blank" rel="noopener">Repo</a>`);
  return a.filter(Boolean);
}

export function statusZone(p) {
  const s = state.status[p.id] ?? {};
  const badges = [];
  if (p.dir) badges.push(localBadge(p, s));
  if (safeUrl(p.online)) badges.push(onlineBadge(s));
  badges.push(deployBadge(s.deploy));
  for (const issue of attention(p)) if (issue.card) badges.push(['bad', issue.l, issue.tip]);
  const shown = badges.filter(Boolean), a = actions(p, s);
  return (shown.length ? `<div class="badges">${shown.map(([k, t, tip]) => `<span class="badge ${k}" ${tip ? tipAttr(tip) : ''}><span class="dot"></span>${esc(t)}</span>`).join('')}</div>` : '')
    + (a.length ? `<div class="actions">${a.join('')}</div>` : '');
}

export function thumbKey(p) {
  const v = state.status[p.id]?.preview;
  return v ? [v.at, v.capturing, v.possible, v.error, v.disabled].join('|') : '';
}

export function thumb(p) {
  const v = state.status[p.id]?.preview;
  if (!v || v.disabled) return '';
  if (v.at && !v.capturing) {
    const cap = v.custom ? '' : `<span class="cap">${esc(v.source)} · ${ago(new Date(v.at).toISOString())}</span>`;
    return `<button class="thumb ${v.mobile ? 'mobile' : ''}" data-act="zoom" aria-label="Agrandir l’aperçu">
      <img src="/api/projects/${p.id}/preview.png?t=${v.at}" alt="Aperçu de ${esc(p.name)}" loading="lazy">${cap}</button>`;
  }
  if (v.capturing) return '<div class="thumb-empty"><span class="spin"></span>Capture de l’aperçu…</div>';
  if (v.possible) return `<div class="thumb-empty">${v.error ? `<span class="err">${esc(v.error)}</span>` : 'Pas encore d’aperçu'}<button data-act="capture">📷 Capturer</button></div>`;
  if (p.localUrl) return '<div class="thumb-empty slim">Pas d’aperçu · il sera capturé au prochain lancement</div>';
  return '';
}

function metaLine(p) {
  const g = p.git;
  const meta = [
    heatHtml(heat(p)),
    syncHtml(syncState(p)),
    g?.branch && `⎇ ${esc(g.branch)}`,
    g?.lastCommit && `<span ${tipAttr(esc(g.lastCommit.message))}>dernier commit ${ago(g.lastCommit.date)}</span>`,
    g?.dirty ? `<span class="warn">${g.dirty} modif${g.dirty > 1 ? 's' : ''} non commitée${g.dirty > 1 ? 's' : ''}</span>` : null,
    !p.dir && 'en ligne uniquement',
  ].filter(Boolean);
  return meta.length ? `<div class="meta mono">${meta.join('<span>·</span>')}</div>` : '';
}

function statBlock(s, pal) {
  const act = s?.activity;
  if (!s || !(s.loc || act)) return '';
  return `<div class="stats">
      ${langBar(s.languages, pal)}
      <div class="srow mono"><span class="langs">${langText(s.languages, pal)}</span>${s.loc ? `<span>${compact.format(s.loc)} lignes</span>` : ''}</div>
      ${act ? `<div class="srow mono"><span class="act">${spark(act.weeks)}<span>${act.last30} commit${act.last30 > 1 ? 's' : ''} · 30 j</span></span><span ${tipAttr(act.first ? `Premier commit : ${new Date(act.first).toLocaleDateString('fr-FR')}` : '')}>${whole.format(act.total)} au total</span></div>` : ''}
    </div>`;
}

export function card(p, pal) {
  const st = stageOf(p.stage), s = state.stats[p.id];
  return `<article class="card" data-id="${p.id}" style="--c:${st.c}">
    <div class="thumb-zone" data-key="${esc(thumbKey(p))}">${thumb(p)}</div>
    <div class="top"><h2 title="${esc(p.name)}">${esc(p.name)}</h2><span class="stage"><span class="dot"></span>${esc(st.label)}</span></div>
    ${p.error ? `<div class="error">${esc(p.error)}</div>` : ''}
    ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
    ${stackChips(s?.stack ?? p.stack)}
    <div class="tags">${categoryButton(p)}${p.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    ${p.next.length ? `<div class="next"><div class="label">Suite</div><ul>${p.next.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
    ${p.note ? `<div class="note" data-act="note" ${tipAttr('Cliquer pour modifier ou voir l’historique')}><div class="label">Reprise · ${ago(p.note.at)}</div><p>${esc(p.note.text)}</p></div>` : ''}
    ${statBlock(s, pal)}
    ${metaLine(p)}
    <div class="status-zone">${statusZone(p)}</div>
  </article>`;
}
