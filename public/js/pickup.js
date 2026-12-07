// "À reprendre": the few projects worked on lately, with where they were left and what comes next.

import { $, esc, ago } from './util.js';
import { state } from './state.js';
import { stageOf } from './model.js';
import { pickupList, lastTouched } from './focus.js';
import { mainActions } from './cards.js';
import { icon } from './icons.js';

// Where the project was left: the resume note, or failing that the last commit message.
function leftAt(p) {
  if (p.note) return `<p class="left" title="${esc(p.note.text)}">${esc(p.note.text)}</p>`;
  const message = p.git?.lastCommit?.message;
  return message ? `<p class="left" title="${esc(message)}"><b>Dernier commit</b>${esc(message)}</p>` : '';
}

function nextStep(p) {
  if (!p.next.length) return '';
  const more = p.next.length > 1 ? ` <span class="muted" title="${esc(p.next.slice(1).join('\n'))}">+${p.next.length - 1}</span>` : '';
  return `<p class="then"><b>Suite</b>${esc(p.next[0])}${more}</p>`;
}

function tile(p) {
  const s = state.status[p.id] ?? {};
  return `<article class="pick" data-id="${p.id}" style="--c:${stageOf(p.stage).c}">
    <div class="top"><h3>${esc(p.name)}</h3><span class="muted">${ago(new Date(lastTouched(p)).toISOString())}</span></div>
    ${leftAt(p)}${nextStep(p)}
    <div class="actions">${mainActions(p, s).join('')}
      <button class="tool claude" data-act="claude" title="Ouvrir Terminal dans le dossier du projet, avec Claude Code">${icon('sparkle')}Claude</button>
      <button class="tool" data-act="note" title="Note de reprise : où j’en suis, la prochaine étape">${icon('pencil')}Note</button></div>
  </article>`;
}

// Shown above the unfiltered list only; redrawn only when its content changes (status is polled often).
export function renderPickup() {
  const box = $('#pickup');
  const unfiltered = state.filter === 'all' && !state.query && !state.stackFilter;
  const list = unfiltered ? pickupList(state.projects) : [];
  const fold = `<button class="ghost" data-toggle-pickup aria-expanded="${!state.hidePickup}">${state.hidePickup ? 'Afficher' : 'Masquer'}</button>`;
  const html = list.length ? `<div class="sec-head"><h2>À reprendre</h2>${fold}</div>${state.hidePickup ? '' : `<div class="picks">${list.map(tile).join('')}</div>`}` : '';
  if (box.lastHtml === html) return;
  box.innerHTML = html;
  box.lastHtml = html;
}
