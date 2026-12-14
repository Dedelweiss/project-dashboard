// Top of the Formations page: where things stand overall (one bar, a few figures) and what to do next.

import { esc, safeUrl } from './util.js';
import { doneCount, finished, tier, TIERS, totals } from './learning-model.js';
export const longDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
export const shortDay = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

// The shape that tells the three tiers apart, everywhere on the page.
export const markHtml = t => `<span class="mark mark-${tier(t)}" aria-hidden="true"></span>`;

// One stretch per course, as long as its number of steps, filled with what is done.
function barHtml(tracks) {
  return `<div class="all-bar" aria-hidden="true">${tracks.map(t => {
    const share = t.steps.length ? doneCount(t) / t.steps.length : 0;
    return `<span class="all-seg${finished(t) ? ' is-finished' : ''}" style="flex-grow:${Math.max(t.steps.length, 1)}"
      title="${esc(t.title)} : ${doneCount(t)}/${t.steps.length}"><i style="width:${(finished(t) ? 1 : share) * 100}%"></i></span>`;
  }).join('')}</div>`;
}

function figuresHtml(tracks) {
  const { per, steps, done, last } = totals(tracks);
  const figure = (label, value) => `<div><dt>${label}</dt><dd class="num">${value}</dd></div>`;
  const tiers = Object.entries(per).map(([key, n]) => figure(TIERS[key].tally, `${n.done}<small>/${n.of}</small>`));
  const lastLine = last ? `Dernière avancée le ${longDate(last)}` : 'Aucune étape cochée pour l’instant';
  return `<dl class="figures-row">${figure('Étapes faites', `${done}<small>/${steps}</small>`)}${tiers.join('')}</dl>
    <p class="last-line mono muted">${lastLine}</p>`;
}

export function overviewHtml(tracks) {
  return `${figuresHtml(tracks)}${barHtml(tracks)}`;
}

function actionsHtml(t, step) {
  const url = safeUrl(step?.url) || safeUrl(t.url);
  const open = url ? `<a class="btn primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer" data-open-next>Ouvrir le cours ↗</a>` : '';
  if (step) return `${open}<button type="button" data-tick-next>Marquer comme fait <kbd>x</kbd></button>`;
  return `${open}<button type="button" data-obtain="${esc(t.id)}">${tier(t) === 'cert' ? 'J’ai la certification' : 'J’ai le badge'}</button>`;
}

// next comes from nextStep(); null when everything is finished.
export function nextHtml(tracks, next) {
  if (!next) return `<h2 id="next-title">Ensuite</h2><p class="next-step serif">Tout est fait.</p>
    <p class="muted">Ajoute une formation dans <code>learning.json</code> pour la suite.</p>`;
  const t = tracks.find(x => x.id === next.track), step = t.steps.find(s => s.id === next.step);
  const what = step ? esc(step.title) : (tier(t) === 'cert' ? 'Toutes les étapes sont faites : reste l’examen.' : 'Toutes les étapes sont faites : reste le badge.');
  const where = step ? `Étape ${next.index} sur ${t.steps.length}` : `${t.steps.length} étapes sur ${t.steps.length}`;
  return `<h2 id="next-title">Ensuite</h2>
    <div class="next-body"><p class="next-course">${markHtml(t)}<span>${esc(t.title)}</span><span class="muted">${esc(t.provider)}</span></p>
      <p class="next-step serif">${what}</p><p class="mono muted">${where}</p></div>
    <div class="next-actions">${actionsHtml(t, step)}</div>`;
}
