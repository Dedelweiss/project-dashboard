// The register of the Formations page: one line per course, grouped by category; its steps unfold under it.

import { esc, safeUrl } from './util.js';
import { doneCount, finished, awarded, tier, TIERS, byCategory } from './learning-model.js';
import { longDate, shortDay, markHtml } from './learning-overview.js';

const ext = (url, text, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${label ? ` aria-label="${esc(label)}"` : ''}>${text} ↗</a>`;

// One small block per step: the course's own progress, step by step.
const segmentsHtml = t => `<span class="row-bar${finished(t) ? ' is-finished' : ''}" aria-hidden="true">${t.steps.map(s => `<i${t.done[s.id] || finished(t) ? ' class="on"' : ''}></i>`).join('')}</span>`;

function statusHtml(t) {
  if (finished(t)) return `<span class="row-status is-done">${t.obtained ? `${TIERS[tier(t)].got} le ${shortDay(t.obtained.date)}` : 'Terminé'}</span>`;
  const step = t.steps.find(s => !t.done[s.id]);
  if (step) return `<span class="row-status muted">${esc(step.title)}</span>`;
  return `<span class="row-status">${tier(t) === 'cert' ? 'Reste l’examen' : 'Reste le badge'}</span>`;
}

function kindHtml(t) {
  const code = t.code ? ` <span class="mono">${esc(t.code)}</span>` : '';
  return `<span class="row-kind muted">${TIERS[tier(t)].one}${code}, ${esc(t.provider)}</span>`;
}

function rowHeadHtml(t, open) {
  const url = safeUrl(t.url);
  return `<div class="row-head">
    <button type="button" class="row-toggle" aria-expanded="${open}" aria-controls="panel-${esc(t.id)}">
      ${markHtml(t)}<span class="row-name"><span class="row-title">${esc(t.title)}</span>${kindHtml(t)}</span></button>
    ${segmentsHtml(t)}<span class="row-count num">${doneCount(t)}<small>/${t.steps.length}</small></span>
    ${statusHtml(t)}<span class="row-open">${url ? ext(url, 'Ouvrir', `Ouvrir ${t.title} dans un nouvel onglet`) : ''}</span></div>`;
}

function stepHtml(t, s, nextId) {
  const done = t.done[s.id], url = safeUrl(s.url);
  const meta = [s.weight ? `${s.weight} % de l’examen` : '', done ? `fait le ${shortDay(done)}` : ''].filter(Boolean).join(', ');
  return `<li${s.id === nextId ? ' class="is-next"' : ''}>
    <label><input type="checkbox" data-track="${esc(t.id)}" data-step="${esc(s.id)}"${done ? ' checked' : ''}>
      <span>${esc(s.title)}</span></label>
    ${meta ? `<span class="step-meta mono muted">${meta}</span>` : ''}
    ${url ? `<span class="step-open">${ext(url, 'Ouvrir', `Ouvrir ${s.title}`)}</span>` : ''}</li>`;
}

function footHtml(t) {
  if (!awarded(t)) return finished(t) ? `<p class="done-line">Cours terminé.${tier(t) === 'badge' ? ' Pense à télécharger le badge.' : ''}</p>` : '';
  if (!t.obtained) return `<button type="button" data-obtain="${esc(t.id)}">${tier(t) === 'cert' ? 'J’ai la certification' : 'J’ai le badge'}</button>`;
  const badge = safeUrl(t.obtained.badgeUrl);
  return `<p class="done-line">Obtenue le ${longDate(t.obtained.date)}${badge ? `, ${ext(badge, 'voir le badge')}` : ''}.
    <button type="button" class="link" data-unobtain="${esc(t.id)}">Retirer</button></p>`;
}

const addHtml = t => `<details class="add-step"><summary>Ajouter une étape</summary>
  <form data-add="${esc(t.id)}"><label>Titre<input name="title" required maxlength="200"></label>
  <label>Lien, facultatif<input name="url" type="url" placeholder="https://"></label><button>Ajouter</button></form></details>`;

function panelHtml(t, open) {
  const facts = (t.facts || []).map(esc).join(', ');
  const next = t.steps.find(s => !t.done[s.id])?.id;
  const longList = t.steps.length > 8 ? ' is-long' : '';
  return `<div class="row-panel" id="panel-${esc(t.id)}"${open ? '' : ' hidden'}>
    ${facts ? `<p class="facts muted">${facts}</p>` : ''}${t.note ? `<p class="note muted">${esc(t.note)}</p>` : ''}
    ${t.steps.length ? `<ol class="steps${longList}">${t.steps.map(s => stepHtml(t, s, next)).join('')}</ol>` : ''}
    <div class="panel-foot">${footHtml(t)}${addHtml(t)}</div></div>`;
}

export const rowHtml = (t, open) => `<li class="row${finished(t) ? ' is-finished' : ''}" id="track-${esc(t.id)}" data-id="${esc(t.id)}">
  ${rowHeadHtml(t, open)}${panelHtml(t, open)}</li>`;

// openIds: the courses unfolded, kept by the page across redraws.
export function registerHtml(tracks, openIds) {
  return byCategory(tracks).map(({ name, tracks: list }) => {
    const got = list.filter(finished).length;
    return `<section class="cat" aria-label="${esc(name)}"><div class="cat-head"><h2>${esc(name)}</h2>
      <span class="mono muted">${got}/${list.length} terminées</span></div>
      <ul class="rows">${list.map(t => rowHtml(t, openIds.has(t.id))).join('')}</ul></section>`;
  }).join('');
}
