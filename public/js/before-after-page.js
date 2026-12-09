// "Avant / après" page: the captures of every design pass, compared with a slider or side by side.

import { initPageHeader } from './page-header.js';
import { $, esc, getJson } from './util.js';
import { renderInto } from './markdown.js';
import { initCompare } from './before-after-compare.js';

const MODE_KEY = 'ba-mode';
const view = { passes: [], project: '', mode: localStorage.getItem(MODE_KEY) === 'side' ? 'side' : 'slider' };

const fileUrl = (pass, side, name) => `/api/projects/${encodeURIComponent(pass.id)}/file?f=${encodeURIComponent(`${pass.base}/${side}/${name}`)}`;
const isPhone = name => /phone|mobile|390/i.test(name);
const frDate = iso => iso.split('-').reverse().join('/');

function pairLabel(name) {
  const width = name.match(/(\d{3,4})/)?.[1];
  const kind = isPhone(name) ? 'Téléphone' : /desktop|bureau|1440/i.test(name) ? 'Bureau' : name.replace(/\.\w+$/, '');
  return width ? `${kind} <span class="mono">${esc(width)} px</span>` : esc(kind);
}

function img(pass, side, name, cls = '') {
  const alt = `${side === 'before' ? 'Avant' : 'Après'} : ${pass.name}, ${name}`;
  return `<img class="${cls}" src="${esc(fileUrl(pass, side, name))}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

function sliderHtml(pass, name) {
  return `<div class="ba-head">
      <span>${pairLabel(name)}</span>
      <label class="ba-range"><span>Avant</span><input type="range" min="0" max="100" value="50" aria-label="Position du curseur entre avant et après"><span>Après</span></label>
    </div>
    <div class="ba-compare" style="--pos: 50%">
      ${img(pass, 'before', name)}${img(pass, 'after', name, 'after')}<span class="ba-line" aria-hidden="true"></span>
    </div>`;
}

function sideHtml(pass, name) {
  return `<div class="ba-head"><span>${pairLabel(name)}</span></div>
    <div class="ba-side">
      <div><p class="muted">Avant</p>${img(pass, 'before', name)}</div>
      <div><p class="muted">Après</p>${img(pass, 'after', name)}</div>
    </div>`;
}

function pairHtml(pass, name) {
  const body = view.mode === 'side' ? sideHtml(pass, name) : sliderHtml(pass, name);
  return `<figure class="ba-pair${isPhone(name) ? ' phone' : ''}">${body}</figure>`;
}

function passHtml(pass, n) {
  const notes = pass.notes ? `<details class="ba-notes"><summary>Notes de la passe</summary><div class="prose" data-notes="${n}"></div></details>` : '';
  return `<section class="ba-pass" aria-label="${esc(`${pass.name}, ${pass.title}`)}">
    <div class="ba-title"><h2 class="serif">${esc(pass.title)}</h2>
    <p class="ba-meta"><a href="/docs.html?p=${encodeURIComponent(pass.id)}">${esc(pass.name)}</a> <span class="mono muted">${esc(frDate(pass.date))}</span></p></div>
    ${pass.pairs.map(name => pairHtml(pass, name)).join('')}
    ${notes}
  </section>`;
}

function render() {
  const shown = view.passes.filter(p => !view.project || p.id === view.project);
  const list = $('#ba-list');
  list.innerHTML = shown.length ? shown.map(passHtml).join('') : '<p class="muted">Aucune passe pour ce projet.</p>';
  shown.forEach((pass, n) => {
    const el = list.querySelector(`[data-notes="${n}"]`);
    if (el) renderInto(el, pass.notes, { projectId: pass.id, docPath: `${pass.base}/notes.md`, known: new Set() });
  });
  for (const fig of list.querySelectorAll('.ba-compare')) initCompare(fig);
}

function intro() {
  const projects = new Set(view.passes.map(p => p.id)).size;
  if (!view.passes.length) return 'Aucune capture pour l’instant. Une passe de design range les siennes dans docs/before-after/<date>-<sujet>/, dans before/ et after/.';
  const passes = `${view.passes.length} ${view.passes.length > 1 ? 'passes' : 'passe'} de design`;
  return `${passes} dans ${projects} ${projects > 1 ? 'projets' : 'projet'}. Faites glisser le curseur, ou passez en côte à côte.`;
}

function fillProjects() {
  const names = new Map(view.passes.map(p => [p.id, p.name]));
  const opts = [...names].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  $('#ba-project').insertAdjacentHTML('beforeend', opts.map(([id, name]) => `<option value="${esc(id)}">${esc(name)}</option>`).join(''));
  const wanted = new URLSearchParams(location.search).get('p');
  if (wanted && names.has(wanted)) $('#ba-project').value = view.project = wanted;
}

function wireControls() {
  $('#ba-project').addEventListener('change', e => { view.project = e.target.value; render(); });
  for (const radio of document.querySelectorAll('input[name="ba-mode"]')) {
    radio.checked = radio.value === view.mode;
    radio.addEventListener('change', e => { view.mode = e.target.value; localStorage.setItem(MODE_KEY, view.mode); render(); });
  }
}

async function start() {
  try { view.passes = await getJson('/api/before-after'); } catch (e) { $('#ba-intro').textContent = `Captures indisponibles : ${e.message}`; return; }
  $('#ba-intro').textContent = intro();
  fillProjects();
  wireControls();
  render();
}

start();

initPageHeader();
