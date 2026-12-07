// Top of "Aujourd'hui": one ridge per project drawn from its commits of the last 12 weeks.
// Clicking a name selects that project: its ridge turns orange and its summary shows on the right.

import { $, esc, ago, shortDate, weekStart } from './util.js';
import { state, findProject } from './state.js';
import { isArchived, lastCommitTime } from './model.js';
import { ridgePaths, RIDGE_WIDTH } from './ridge-path.js';
import { mainActions, sheetUrl } from './actions.js';

const ROW = 14, AMP = 64; // px between baselines, tallest peak

const projects = () => state.projects.filter(p => !isArchived(p)).sort((a, b) => lastCommitTime(b) - lastCommitTime(a));
const weeksOf = p => state.stats[p.id]?.activity?.weeks ?? [];

function selected(list) {
  return findProject(state.ridge) && list.some(p => p.id === state.ridge) ? findProject(state.ridge) : list[0];
}

function ridgeSvg(p, i, n, max, on) {
  const { line, area } = ridgePaths(weeksOf(p), max, AMP + 2 + i * ROW, AMP);
  return `<svg viewBox="0 0 ${RIDGE_WIDTH} ${AMP + 2 + (n - 1) * ROW}" preserveAspectRatio="none" class="ridge${on ? ' on' : ''}">
    <path d="${area}" class="fill"></path><path d="${line}" class="line" vector-effect="non-scaling-stroke"></path></svg>`;
}

function summary(p) {
  const s = state.status[p.id] ?? {}, total = weeksOf(p).reduce((a, b) => a + b, 0);
  const up = s.managed || (s.portOpen && s.portOwner !== 'other');
  const where = up ? `tourne sur localhost:${esc(p.port)}` : p.port ? 'arrêté' : '';
  return `<div class="ridge-summary" data-id="${p.id}" aria-live="polite">
    ${where ? `<span class="mono${up ? ' accent' : ' muted'}">${where}</span>` : ''}
    <a class="serif name" href="${sheetUrl(p)}">${esc(p.name)}</a>
    <span class="mono muted">${total} commit${total > 1 ? 's' : ''} en 12 semaines${p.git?.lastCommit ? `, dernier ${ago(p.git.lastCommit.date)}` : ''}</span>
    ${p.next[0] ? `<span>Suite : ${esc(p.next[0])}</span>` : ''}
    <div class="actions">${mainActions(p, false).join('')}</div>
  </div>`;
}

export function renderRidges() {
  const box = $('#ridges'), list = projects().slice(0, 14);
  if (!list.length || !state.statsLoaded) { box.innerHTML = ''; box.lastHtml = ''; return; }
  const sel = selected(list), max = Math.max(1, ...list.flatMap(weeksOf));
  const html = `<div class="ridge-chart" style="--rows:${list.length}">
      <div class="ridge-names" role="group" aria-label="Choisir un projet">${list.map(p =>
        `<button data-ridge="${p.id}" aria-pressed="${p === sel}">${esc(p.name)}</button>`).join('')}</div>
      <div class="ridge-plot"><div class="ridge-stack" aria-hidden="true">${list.map((p, i) => ridgeSvg(p, i, list.length, max, p === sel)).join('')}</div>
        <div class="ridge-axis mono"><span>${shortDate(weekStart(0))}</span><span>${shortDate(weekStart(4))}</span><span>${shortDate(weekStart(8))}</span><span>aujourd’hui</span></div></div>
    </div>${summary(sel)}`;
  if (box.lastHtml === html) return;
  box.innerHTML = html;
  box.lastHtml = html;
}
