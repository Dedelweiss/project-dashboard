// Project sheet: what the dashboard knows about the project, its PRESENTATION.md, and its documents.

import { esc, ago, safeUrl, compact } from './util.js';
import { state } from './state.js';
import { stageOf, heat } from './model.js';
import { langPalette, langBar, langText } from './indicators.js';
import { docsOf, presentationOf, fetchDoc } from './docs-data.js';
import { pagesHtml, annexesHtml } from './docs-pages.js';
import { dropRenderedHead } from './docs-header.js';
import { renderInto, drawDiagrams } from './markdown.js';

// Every sheet shows the same facts in the same order; a missing one says so.
const fact = (label, value) => `<div class="fact"><dt>${label}</dt><dd>${value || '<span class="todo">à compléter</span>'}</dd></div>`;

// Everything that can be done with the project. Dialogs (note, logs, settings, category) open on the main page.
function actions(p) {
  const dialog = (open, label) => `<a class="btn" href="/?p=${encodeURIComponent(p.id)}&open=${open}">${label}</a>`;
  const out = (url, label, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;
  const repo = safeUrl(p.repo) ?? safeUrl(p.git?.remote);
  const l = [
    safeUrl(p.localUrl) && out(p.localUrl, 'Site local', 'btn primary'),
    safeUrl(p.online) && out(p.online, 'En ligne'),
    p.dir && `<button data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">Claude</button>`,
    p.dir && dialog('note', 'Note de reprise'),
    p.dir && p.start && dialog('logs', 'Logs'),
    p.editorUrl && `<a class="btn" href="${esc(p.editorUrl)}">Éditeur</a>`,
    repo && out(repo, 'Repo'),
    p.source === 'manifest' && p.dir && dialog('sheet', 'Réglages'),
    dialog('category', 'Catégorie'),
  ].filter(Boolean);
  return `<div class="fiche-actions actions no-print" data-id="${esc(p.id)}">${l.join('')}</div>`;
}

function facts(p) {
  const s = state.stats[p.id] ?? {}, act = s.activity, pal = langPalette(), h = heat(p);
  return `<dl class="facts">
    ${fact('Stade', esc(stageOf(p.stage).label))}
    ${fact('Catégorie', esc(p.category ?? ''))}
    ${fact('Stack', esc((s.stack ?? p.stack).join(', ')))}
    ${fact('Langages', s.languages ? `${langBar(s.languages, pal)}<span class="mono small">${langText(s.languages, pal)}</span>` : '')}
    ${fact('Taille', s.loc ? `${compact.format(s.loc)} lignes de code` : '')}
    ${fact('Activité', act ? `${act.last30} commit${act.last30 > 1 ? 's' : ''} sur 30 jours, ${act.total} au total${h ? `, ${esc(h.l).toLowerCase()}` : ''}` : '')}
    ${fact('En ligne', safeUrl(p.online) ? `<a href="${esc(p.online)}" target="_blank" rel="noopener">${esc(p.online.replace(/^https?:\/\//, ''))}</a>` : (p.git ? '' : 'Non suivi par git'))}
    ${fact('Dernier commit', p.git?.lastCommit ? `${ago(p.git.lastCommit.date)} : ${esc(p.git.lastCommit.message)}` : '')}
  </dl>`;
}

// The planned steps live in the presentation when there is one: shown once.
function extras(p, hasPres) {
  const next = !hasPres && p.next.length ? `<div class="fbox"><h3>Suite prévue</h3><ul>${p.next.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
  const note = p.note ? `<div class="fbox"><h3>Dernière note de reprise, ${ago(p.note.at)}</h3><p>${esc(p.note.text)}</p></div>` : '';
  return next || note ? `<div class="fboxes">${next}${note}</div>` : '';
}

const NO_PRESENTATION = `<div class="fbox hint"><h3>Pas encore de présentation</h3>
  <p>Ajoutez un <code>PRESENTATION.md</code> à la racine du projet : le problème, pour qui, ce que fait l’application, comment elle marche (avec un schéma <code>mermaid</code>), où elle en est. Il s’affichera ici et dans l’export PDF de la fiche.</p></div>`;

// Fills `el` with the sheet; resolves once the presentation and its diagrams are drawn.
export async function renderFiche(el, p, { dark }) {
  const pres = presentationOf(p.id);
  const lead = pres?.summary ?? p.description; // one summary, the presentation's when written
  el.innerHTML = `<div class="fiche-head">
      <h1 class="serif">${esc(p.name)}</h1>
      ${lead ? `<p class="lead">${esc(lead)}</p>` : ''}${actions(p)}
    </div>
    ${facts(p)}${extras(p, Boolean(pres))}${pagesHtml(p)}
    <section class="prose fpres" id="fpres">${pres ? '<p class="muted">Chargement de la présentation…</p>' : NO_PRESENTATION}</section>
    ${annexesHtml(p)}`;
  if (!pres) return;
  const doc = await fetchDoc(p.id, pres.path);
  const box = el.querySelector('#fpres');
  renderInto(box, doc.text, { projectId: p.id, docPath: doc.path, known: new Set(docsOf(p.id).map(d => d.path)) });
  dropRenderedHead(box); // the sheet already shows the name and the summary
  await drawDiagrams(box, { dark });
}
