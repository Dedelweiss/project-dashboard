// Formations page: where things stand, what to do next, the register of courses and what is obtained.
// Ticking a step saves it at once (learning.json); obtaining a certification or a badge shows its diploma once.

import { initPageHeader } from './page-header.js';
import { $, getJson, toast } from './util.js';
import { finished, nextStep } from './learning-model.js';
import { overviewHtml, nextHtml } from './learning-overview.js';
import { registerHtml } from './learning-view.js';
import { shelfHtml, showDiploma } from './learning-diploma.js';
import { initKeys } from './learning-keys.js';

const OPEN_KEY = 'learning-open';
const state = { tracks: [], open: new Set(readOpen()) };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = id => state.tracks.find(t => t.id === id);

function readOpen() { try { return JSON.parse(localStorage.getItem(OPEN_KEY)) || []; } catch { return []; } }
function saveOpen() { try { localStorage.setItem(OPEN_KEY, JSON.stringify([...state.open])); } catch { /* not remembered */ } }

async function post(action, body) {
  const r = await fetch(`/api/learning/${action}`, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || 'Enregistrement impossible.');
  state.tracks = data.tracks;
}

// Redraws everything, then puts the focus back on the same control (found by its data attributes).
function render(focus) {
  $('#learn-overview').innerHTML = overviewHtml(state.tracks);
  $('#learn-next').innerHTML = nextHtml(state.tracks, nextStep(state.tracks));
  $('#learn-register').innerHTML = registerHtml(state.tracks, state.open);
  const shelf = shelfHtml(state.tracks);
  $('#learn-shelf').innerHTML = shelf;
  $('#learn-shelf').hidden = !shelf;
  if (focus) document.querySelector(focus)?.focus();
}

// Saves one step, redraws, and shows the diploma when that step finishes a course.
async function saveStep(track, step, done, focus) {
  const before = finished(byId(track));
  await post('step', { track, step, done });
  render(focus);
  const t = byId(track);
  if (!before && finished(t)) showDiploma(t, still());
}

async function tick(input) {
  const { track, step } = input.dataset;
  try { await saveStep(track, step, input.checked, `input[data-track="${track}"][data-step="${step}"]`); } catch (e) { input.checked = !input.checked; toast(e.message); }
}

// From the keyboard or the "Ensuite" button: the first unticked step of a course (the one in "Ensuite" by default).
// Quick presses wait for each other, so that two presses tick two steps and not the same one twice.
let ticking = Promise.resolve();
const tickNext = trackId => (ticking = ticking.then(() => tickNextNow(trackId)));

async function tickNextNow(trackId) {
  const t = byId(trackId ?? nextStep(state.tracks)?.track), step = t?.steps.find(s => !t.done[s.id]);
  if (!step) return toast(t ? 'Toutes les étapes de cette formation sont faites.' : 'Rien à cocher.');
  const focus = trackId ? `#track-${t.id} .row-toggle` : '[data-tick-next]';
  try { await saveStep(t.id, step.id, true, focus); } catch (e) { return toast(e.message); }
  toast(`Fait : ${step.title}`, { label: 'Annuler', run: () => saveStep(t.id, step.id, false, focus).catch(e => toast(e.message)) });
}

function toggleRow(button) {
  const id = button.closest('.row').dataset.id;
  if (state.open.has(id)) state.open.delete(id); else state.open.add(id);
  saveOpen();
  render(`#track-${id} .row-toggle`);
}

async function addStep(form) {
  const track = form.dataset.add, { title, url } = form.elements;
  try { await post('add-step', { track, title: title.value, url: url.value }); } catch (e) { return toast(e.message); }
  render(`#track-${track} .add-step summary`);
  toast('Étape ajoutée.');
}

function openObtain(id) {
  const dlg = $('#obtain'), t = byId(id);
  dlg.dataset.track = id;
  $('#obtain-title').textContent = t.title;
  $('#obtain-head strong').textContent = t.kind === 'certification' ? 'Certification obtenue' : 'Badge obtenu';
  const today = new Date().toLocaleDateString('sv-SE');
  Object.assign($('#obtain-date'), { value: today, max: today });
  $('#obtain-badge').value = '';
  dlg.showModal();
}

async function saveObtain(e) {
  e.preventDefault();
  const dlg = $('#obtain'), track = dlg.dataset.track;
  try { await post('obtained', { track, date: $('#obtain-date').value, badgeUrl: $('#obtain-badge').value }); } catch (err) { return toast(err.message); }
  dlg.close();
  render();
  showDiploma(byId(track), still());
}

async function unobtain(id) {
  try { await post('obtained', { track: id, obtained: false }); } catch (e) { return toast(e.message); }
  render(`[data-obtain="${id}"]`);
  toast('Obtention retirée.');
}

function onClick(e) {
  const b = e.target.closest('.row-toggle, [data-tick-next], [data-obtain], [data-unobtain]');
  if (!b) return;
  if (b.matches('.row-toggle')) toggleRow(b);
  else if (b.matches('[data-tick-next]')) tickNext(null);
  else if (b.dataset.obtain) openObtain(b.dataset.obtain);
  else unobtain(b.dataset.unobtain);
}

function wire() {
  const main = $('main');
  main.addEventListener('click', onClick);
  main.addEventListener('change', e => { if (e.target.matches('input[type=checkbox][data-step]')) tick(e.target); });
  main.addEventListener('submit', e => { if (e.target.matches('[data-add]')) { e.preventDefault(); addStep(e.target); } });
  $('#obtain-form').addEventListener('submit', saveObtain);
  $('#obtain-cancel').addEventListener('click', () => $('#obtain').close());
  $('#diploma [data-close]').addEventListener('click', () => $('#diploma').close());
  initKeys({ tickNext });
}

initPageHeader();
wire();
getJson('/api/learning').then(d => { state.tracks = d.tracks; render(); }).catch(() => { $('#learn-next').textContent = 'Le fichier learning.json est illisible.'; });
