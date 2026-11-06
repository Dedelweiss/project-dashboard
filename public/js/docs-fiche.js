// Project sheet: what the dashboard knows about the project, its PRESENTATION.md, and its documents.

import { esc, ago, safeUrl, compact } from './util.js';
import { state } from './state.js';
import { stageOf, heat } from './model.js';
import { langPalette, langBar, langText } from './indicators.js';
import { docsOf, presentationOf, fetchDoc } from './docs-data.js';
import { renderInto, drawDiagrams } from './markdown.js';

const fact = (label, value) => (value ? `<div class="fact"><dt>${label}</dt><dd>${value}</dd></div>` : '');

function links(p) {
  const l = [
    safeUrl(p.online) && `<a class="btn" href="${esc(p.online)}" target="_blank" rel="noopener">En ligne ↗</a>`,
    safeUrl(p.repo ?? p.git?.remote) && `<a class="btn ghost" href="${esc(p.repo ?? p.git.remote)}" target="_blank" rel="noopener">Repo ↗</a>`,
  ].filter(Boolean);
  return l.length ? `<div class="fiche-links">${l.join('')}</div>` : '';
}

function facts(p) {
  const s = state.stats[p.id] ?? {}, act = s.activity, pal = langPalette(), h = heat(p);
  return `<dl class="facts">
    ${fact('Stade', esc(stageOf(p.stage).label))}
    ${fact('Catégorie', esc(p.category ?? ''))}
    ${fact('Stack', esc((s.stack ?? p.stack).join(', ')))}
    ${fact('Langages', s.languages ? `${langBar(s.languages, pal)}<span class="mono small">${langText(s.languages, pal)}</span>` : '')}
    ${fact('Taille', s.loc ? `${compact.format(s.loc)} lignes de code` : '')}
    ${fact('Activité', act ? `${act.last30} commit${act.last30 > 1 ? 's' : ''} sur 30 jours · ${act.total} au total${h ? ` · ${esc(h.l)}` : ''}` : '')}
    ${fact('Dernier commit', p.git?.lastCommit ? `${ago(p.git.lastCommit.date)} — ${esc(p.git.lastCommit.message)}` : '')}
  </dl>`;
}

function extras(p) {
  const next = p.next.length ? `<div class="fbox"><h3>Suite prévue</h3><ul>${p.next.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
  const note = p.note ? `<div class="fbox"><h3>Dernière note de reprise · ${ago(p.note.at)}</h3><p>${esc(p.note.text)}</p></div>` : '';
  return next || note ? `<div class="fboxes">${next}${note}</div>` : '';
}

function docList(p) {
  const docs = docsOf(p.id).filter(d => d.type !== 'Présentation');
  if (!docs.length) return '';
  const groups = Map.groupBy(docs, d => d.type);
  return `<section class="fdocs"><h2>Documents du projet</h2>${[...groups].map(([t, l]) => `<h3>${esc(t)}</h3><div class="dlist">${l.map(d =>
    `<a href="?p=${p.id}&f=${encodeURIComponent(d.path)}" data-go="${p.id}" data-f="${esc(d.path)}"><span class="t">${esc(d.title)}</span><span class="p mono">${esc(d.path)}</span></a>`).join('')}</div>`).join('')}</section>`;
}

const NO_PRESENTATION = `<div class="fbox hint"><h3>Pas encore de présentation</h3>
  <p>Ajoutez un <code>PRESENTATION.md</code> à la racine du projet : le problème, pour qui, ce que fait l’application, comment elle marche (avec un schéma <code>mermaid</code>), où elle en est. Il s’affichera ici et dans l’export PDF de la fiche.</p></div>`;

// Fills `el` with the sheet; resolves once the presentation and its diagrams are drawn.
export async function renderFiche(el, p, { dark }) {
  const pres = presentationOf(p.id);
  el.innerHTML = `<div class="fiche-head" style="--c:${stageOf(p.stage).c}">
      <span class="kicker">Fiche projet</span><h1>${esc(p.name)}</h1>
      ${p.description ? `<p class="lead">${esc(p.description)}</p>` : ''}${links(p)}
    </div>
    ${facts(p)}${extras(p)}
    <section class="prose fpres" id="fpres">${pres ? '<p class="muted">Chargement de la présentation…</p>' : NO_PRESENTATION}</section>
    ${docList(p)}`;
  if (!pres) return;
  const doc = await fetchDoc(p.id, pres.path);
  const box = el.querySelector('#fpres');
  renderInto(box, doc.text, { projectId: p.id, docPath: doc.path, known: new Set(docsOf(p.id).map(d => d.path)) });
  box.querySelector('h1')?.remove(); // the sheet already shows the name
  await drawDiagrams(box, { dark });
}
