// Top of "Aujourd'hui" (under the projects to pick up on a phone): one ridge per project drawn from its
// commits of the last 12 weeks, the summary of one project beside it.
// Colour says the state: orange = running on this Mac, ink with a ring after the name = online, grey = the rest.
// The summary follows the mouse (name or ridge); a click pins a project; otherwise it shows the first one to pick up.
// The names are one tab stop: the arrow keys move between them (roving tabindex).

import { $, esc, ago, shortDate, weekStart, safeUrl } from './util.js';
import { state } from './state.js';
import { isArchived, lastCommitTime, isRunning } from './model.js';
import { ridgePaths, RIDGE_WIDTH } from './ridge-path.js';
import { mainActions, sheetUrl } from './actions.js';
import { pickupList } from './focus.js';

const AMP = 64; // tallest peak, px
// Rows 14 px apart with a mouse (compact); 24 px on a phone or a touch screen, a target a finger can hit.
const COARSE = matchMedia('(max-width: 720px), (pointer: coarse)');
const rowPx = () => (COARSE.matches ? 24 : 14);
let hover = null; // id of the project under the mouse

const projects = () => state.projects.filter(p => !isArchived(p)).sort((a, b) => lastCommitTime(b) - lastCommitTime(a));
const weeksOf = p => state.stats[p.id]?.activity?.weeks ?? [];
const isOnline = p => !!(safeUrl(p.online) && state.status[p.id]?.online?.up);
const tone = p => (isRunning(p) ? 'run' : isOnline(p) ? 'web' : '');

// The pinned project, else the first one to pick up (same answer as the column below), else the latest.
function selected(list) {
  const inList = id => list.find(p => p.id === id);
  return inList(state.ridge) ?? inList(pickupList(state.projects)[0]?.id) ?? list[0];
}

function ridgeSvg(p, i, n, max, row, on) {
  const { line, area } = ridgePaths(weeksOf(p), max, AMP + 2 + i * row, AMP);
  return `<svg viewBox="0 0 ${RIDGE_WIDTH} ${AMP + 2 + (n - 1) * row}" preserveAspectRatio="none" class="ridge ${tone(p)}${on ? ' on' : ''}">
    <path d="${area}" class="fill"></path><path d="${line}" class="line" vector-effect="non-scaling-stroke"></path></svg>`;
}

function where(p) {
  const s = state.status[p.id] ?? {}, web = safeUrl(p.online);
  const parts = [];
  if (isRunning(p)) parts.push(`<span class="accent">tourne sur localhost:${esc(p.port)}</span>`);
  else if (p.port) parts.push('<span>arrêté</span>');
  if (web) parts.push(s.online?.up ? `<span>en ligne : ${esc(new URL(web).host)}</span>` : '<span>en ligne, ne répond pas</span>');
  return parts.length ? `<span class="mono muted where">${parts.join('')}</span>` : '';
}

function summary(p) {
  const total = weeksOf(p).reduce((a, b) => a + b, 0);
  return `<div class="ridge-summary" data-id="${p.id}">
    ${where(p)}
    <a class="serif name" href="${sheetUrl(p)}">${esc(p.name)}</a>
    <span class="mono muted">${total} commit${total > 1 ? 's' : ''} en 12 semaines${p.git?.lastCommit ? `, dernier ${ago(p.git.lastCommit.date)}` : ''}</span>
    ${p.next[0] ? `<span>Suite : ${esc(p.next[0])}</span>` : ''}
    <div class="actions">${mainActions(p, false).join('')}</div>
  </div>`;
}

const HEAD = `<div class="ridge-head"><h2 class="label">Activité des 12 dernières semaines</h2>
  <p class="ridge-legend mono"><span class="run">tourne</span><span class="web">en ligne</span><span>autres</span></p></div>`;

function put(box, html) {
  if (box.lastHtml === html) return;
  box.innerHTML = html;
  box.lastHtml = html;
}

function chart(list, sel, shown) {
  const row = rowPx(), max = Math.max(1, ...list.flatMap(weeksOf));
  return `<div class="ridge-chart" style="--rows:${list.length};--row:${row}px">
      <div class="ridge-names" role="group" aria-label="Choisir un projet (flèches haut et bas)">${list.map(p =>
        `<button data-ridge="${p.id}" class="${tone(p)}${p === shown ? ' on' : ''}" aria-pressed="${p === sel}" tabindex="${p === sel ? 0 : -1}">${esc(p.name)}</button>`).join('')}</div>
      <div class="ridge-plot"><div class="ridge-stack" aria-hidden="true">${list.map((p, i) => ridgeSvg(p, i, list.length, max, row, p === shown)).join('')}</div>
        <div class="ridge-axis mono"><span>${shortDate(weekStart(0))}</span><span>${shortDate(weekStart(4))}</span><span>${shortDate(weekStart(8))}</span><span>aujourd’hui</span></div></div>
    </div>`;
}

export function renderRidges() {
  const box = $('#ridges'), list = projects().slice(0, 14);
  if (!list.length) return put(box, '');
  // Stats come later than the projects: keep the room the chart will take, so nothing jumps.
  if (!state.statsLoaded) return put(box, `${HEAD}<p class="loading ridge-wait" style="--rows:${list.length};--row:${rowPx()}px">Chargement de l’activité…</p>`);
  const sel = selected(list), shown = list.find(p => p.id === hover) ?? sel;
  put(box, `${HEAD}${chart(list, sel, shown)}<div aria-live="polite">${summary(shown)}</div>`);
}

// The project whose baseline is nearest the pointer, from its height in the plot.
function rowAt(plot, y) {
  const names = plot.parentElement.querySelectorAll('[data-ridge]'), row = rowPx();
  const top = plot.querySelector('.ridge-stack').getBoundingClientRect().top;
  const i = Math.round((y - top - AMP) / row);
  return names[Math.max(0, Math.min(names.length - 1, i))]?.dataset.ridge;
}

function setHover(id) {
  if (id === hover) return;
  hover = id;
  renderRidges();
}

// Mouse: the summary follows the name or ridge under the pointer. Arrow keys move the pinned project.
export function initRidges(render) {
  const box = $('#ridges');
  box.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const name = e.target.closest('[data-ridge]'), plot = e.target.closest('.ridge-plot');
    if (name) setHover(name.dataset.ridge);
    else if (plot) setHover(rowAt(plot, e.clientY));
  });
  box.addEventListener('pointerleave', () => setHover(null));
  box.addEventListener('click', e => { if (e.target.closest('.ridge-plot') && hover) { state.ridge = hover; render(); } });
  box.addEventListener('keydown', e => {
    const b = e.target.closest('[data-ridge]'), step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!b || !step) return;
    e.preventDefault();
    const names = [...b.parentElement.children], next = names[(names.indexOf(b) + step + names.length) % names.length];
    state.ridge = next.dataset.ridge;
    hover = null;
    render();
    $(`#ridges [data-ridge="${state.ridge}"]`)?.focus();
  });
  COARSE.addEventListener('change', () => renderRidges());
}
