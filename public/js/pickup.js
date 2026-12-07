// "Reprendre là où j'en étais": the few projects worked on lately, with where they were left and what comes next.

import { $, esc, ago } from './util.js';
import { state } from './state.js';
import { stageOf } from './model.js';
import { pickupList } from './focus.js';
import { mainActions, toolsMenu, badges, sheetUrl } from './actions.js';
import { icon } from './icons.js';

// Where the project was left: the resume note, or failing that the last commit message.
function leftAt(p) {
  if (p.note) return `<p class="left">Note du ${ago(p.note.at)} : ${esc(p.note.text)}</p>`;
  const c = p.git?.lastCommit;
  return c ? `<p class="left">Dernier commit ${ago(c.date)} : « ${esc(c.message)} »</p>` : '';
}

function nextStep(p) {
  if (!p.next.length) return '';
  const more = p.next.length > 1 ? ` <span class="muted" title="${esc(p.next.slice(1).join('\n'))}">(+${p.next.length - 1})</span>` : '';
  return `<p class="then">Suite : ${esc(p.next[0])}${more}</p>`;
}

function tile(p, last) {
  return `<article class="pick" data-id="${p.id}" tabindex="-1">
    <div class="pick-top"><h3 class="serif"><a href="${sheetUrl(p)}">${esc(p.name)}</a></h3><span class="mono muted">${esc(stageOf(p.stage).label)}</span></div>
    ${badges(p)}${nextStep(p)}${leftAt(p)}
    <div class="actions">
      <button class="primary" data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">${icon('sparkle')}Reprendre avec Claude</button>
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
    ? list.map((p, i) => tile(p, i === list.length - 1)).join('')
    : '<p class="muted">Aucun projet touché ces trois dernières semaines.</p>'}`;
  if (box.lastHtml === html) return;
  const open = box.querySelector('.pick:has(details.more[open])')?.dataset.id;
  box.innerHTML = html;
  box.lastHtml = html;
  if (open) box.querySelector(`.pick[data-id="${open}"] details.more`)?.setAttribute('open', '');
}
