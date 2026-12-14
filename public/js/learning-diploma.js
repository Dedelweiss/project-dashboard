// What is obtained, set like a diploma: small in the "Obtenu" list (what goes on the portfolio),
// large once, at the moment it is obtained.

import { esc, safeUrl } from './util.js';
import { tier, TIERS, obtainedList, lastActivity } from './learning-model.js';
import { longDate } from './learning-overview.js';

export function diplomaHtml(t) {
  const date = t.obtained?.date || lastActivity(t), badge = safeUrl(t.obtained?.badgeUrl);
  return `<article class="diploma dip-${tier(t)}">
    <p class="dip-kind">${TIERS[tier(t)].got}</p>
    <h3 class="dip-title serif">${esc(t.title)}</h3>
    <span class="dip-rule" aria-hidden="true"></span>
    <p class="dip-by">${esc(t.provider)}${t.code ? ` <span class="mono">${esc(t.code)}</span>` : ''}</p>
    <p class="dip-date serif"><em>${date ? `le ${longDate(date)}` : ''}</em></p>
    ${badge ? `<p class="dip-link"><a href="${esc(badge)}" target="_blank" rel="noopener noreferrer">Voir le badge ↗</a></p>` : ''}</article>`;
}

export function shelfHtml(tracks) {
  const got = obtainedList(tracks);
  if (!got.length) return '';
  return `<div class="cat-head"><h2 id="shelf-title">Obtenu</h2><span class="mono muted">${got.length}</span></div>
    <ul class="shelf">${got.map(t => `<li id="dip-${esc(t.id)}">${diplomaHtml(t)}</li>`).join('')}</ul>`;
}

// The reward: the diploma alone on screen, then back to the page where it now sits in "Obtenu".
export function showDiploma(t, still) {
  const dlg = document.getElementById('diploma');
  const missing = tier(t) !== 'course' && !t.obtained?.badgeUrl;
  dlg.querySelector('.reward-body').innerHTML = `${diplomaHtml(t)}
    <p class="reward-line muted">Ajouté à la liste « Obtenu », celle du portfolio.${missing ? ' Ajoute le lien du badge dès que tu l’as.' : ''}</p>`;
  dlg.classList.toggle('is-playing', !still);
  dlg.showModal();
  dlg.querySelector('[data-close]').focus();
  dlg.addEventListener('close', () => {
    const item = document.getElementById(`dip-${t.id}`);
    if (!item) return;
    // After the browser has given the focus back to the line (which scrolls), not before.
    requestAnimationFrame(() => {
      item.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
      item.classList.add('is-new');
    });
  }, { once: true });
}
