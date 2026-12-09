// "Reprendre là où j'en étais": the few projects worked on lately, with where they were left and what comes next.

import { $, esc, ago } from './util.js';
import { state } from './state.js';
import { stageOf, workCommit } from './model.js';
import { pickupList } from './focus.js';
import { mainActions, toolsMenu, badges, sheetUrl } from './actions.js';
import { icon } from './icons.js';

// Where the project was left: the resume note, or failing that the last commit message.
function leftAt(p) {
  if (p.note) return `<p class="left">Note du ${ago(p.note.at)} : ${esc(p.note.text)}</p>`;
  const c = workCommit(p);
  return c ? `<p class="left">Dernier commit ${ago(c.date)} : « ${esc(c.message)} »</p>` : '';
}

// The next step, and the following ones in a fold that opens with the keyboard or a tap (not a tooltip).
function nextStep(p) {
  if (!p.next.length) return '';
  const rest = p.next.slice(1), n = rest.length;
  const more = n ? `<details class="then-more"><summary>${n} autre${n > 1 ? 's' : ''} étape${n > 1 ? 's' : ''}</summary>
    <ul>${rest.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
  return `<p class="then">Suite : ${esc(p.next[0])}</p>${more}`;
}

// Only the first project gets the filled button: it is the one to pick up next.
function tile(p, last, first) {
  return `<article class="pick" data-id="${p.id}" tabindex="-1">
    <div class="pick-top"><h3 class="serif"><a href="${sheetUrl(p)}">${esc(p.name)}</a></h3><span class="mono muted">${esc(stageOf(p.stage).label)}</span></div>
    ${badges(p)}${nextStep(p)}${leftAt(p)}
    <div class="actions">
      <button class="${first ? 'primary' : 'claude-btn'}" data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">${icon('sparkle')}Reprendre avec Claude</button>
      ${mainActions(p).join('')}
      <button class="tool" data-act="note">${icon('pencil')}Note de reprise</button>
      ${toolsMenu(p, last)}
    </div>
  </article>`;
}

// Redrawn only when its content changes (status is polled often); an open "⋯" menu survives the redraw.
export function renderPickup() {
  const box = $('#pickup'), list = pickupList(state.projects);
  const html = `<h2 class="label" id="pickup-title">Reprendre là où j’en étais</h2>${list.length
    ? list.map((p, i) => tile(p, i === list.length - 1, i === 0)).join('')
    : '<p class="muted">Aucun projet touché ces trois dernières semaines.</p>'}`;
  if (box.lastHtml === html) return;
  // Folds the user opened (the "⋯" menu, the other steps) survive the redraw.
  const open = [...box.querySelectorAll('.pick details[open]')].map(d => [d.closest('.pick').dataset.id, d.className]);
  box.innerHTML = html;
  box.lastHtml = html;
  for (const [id, cls] of open) box.querySelector(`.pick[data-id="${id}"] details.${cls.split(' ')[0]}`)?.setAttribute('open', '');
}
