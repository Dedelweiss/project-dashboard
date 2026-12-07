// The project.yaml form: create the file for a new folder, or edit an existing project's one.
// Errors and port warnings are shown under their field.

import { $, toast, apiError } from './util.js';
import { state, findProject } from './state.js';
import { loadProjects } from './render.js';
import { figureChoices } from './sky-figures.js';

let target = null; // { url, id?, version?, done(name) }
const form = () => $('#ut-form');

// The message line under a field, created on first use.
function messageOf(field) {
  const label = form().elements[field].closest('label');
  return label.querySelector('.ut-msg') ?? label.appendChild(Object.assign(document.createElement('small'), { className: 'ut-msg' }));
}

function setMessage(field, text, kind = 'warn') {
  const m = messageOf(field);
  m.textContent = text ?? '';
  m.dataset.kind = kind;
  form().elements[field].setAttribute('aria-invalid', String(kind === 'error' && !!text));
}

// The port written in the start command (--port 8770, -p 3000, PORT=5173), if any.
const commandPort = cmd => cmd.match(/(?:--port[ =]|-p\s+|\bPORT=)(\d{2,5})\b/)?.[1] ?? null;

// Non-blocking advice: another project on the same port, or a command that uses another port.
function checkPort() {
  const { port, start } = form().elements;
  const n = Number(port.value), inCmd = commandPort(start.value);
  const other = n && state.projects.find(p => p.id !== target?.id && p.dir && p.port === n);
  if (port.value && inCmd && inCmd !== port.value) setMessage('port', `La commande de lancement utilise le port ${inCmd}.`);
  else if (other) setMessage('port', `Déjà déclaré par ${other.name} : les deux ne pourront pas tourner en même temps.`);
  else setMessage('port', '');
}

// notes: { field: text } shown under the fields (e.g. why the suggested port differs from the code).
function fill(values, notes = {}) {
  form().reset();
  for (const el of form().querySelectorAll('.ut-msg')) el.textContent = '';
  for (const el of form().querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const [k, v] of Object.entries(values)) {
    const el = form().elements[k];
    if (!el || typeof v !== 'string') continue;
    // A value written by hand in project.yaml that the list does not offer is kept as its own choice.
    if (el.tagName === 'SELECT' && v && ![...el.options].some(o => o.value === v)) el.add(new Option(v, v));
    el.value = v;
  }
  checkPort();
  for (const [k, text] of Object.entries(notes)) setMessage(k, text);
}

function show(title, file, saveLabel) {
  $('#ut-title').textContent = title;
  $('#ut-dir').textContent = file;
  $('#ut-save').textContent = saveLabel;
  $('#add-project').showModal();
  form().elements.name.focus();
}

// New folder: values guessed by the server from the README, package.json or the code.
export function openCreate(folder, onDone) {
  target = { url: `/api/untracked/${folder.id}`, done: name => { toast(`${name} ajouté au dashboard`); onDone(); } };
  fill(folder.suggested, folder.suggested.notes);
  show(`Ajouter au dashboard · ${folder.folder}`, `Crée ${folder.shown}/project.yaml`, 'Ajouter au dashboard');
}

// Existing project: the form keys of its project.yaml; the rest of the file is kept on save.
export async function openEdit(id) {
  const p = findProject(id);
  if (!p) return;
  const r = await fetch(`/api/projects/${id}/manifest`);
  if (!r.ok) return toast(await apiError(r));
  const { file, version, fields } = await r.json();
  target = { url: `/api/projects/${id}/manifest`, id, version, done: () => toast('Réglages enregistrés') };
  fill(fields);
  show(`Réglages · ${p.name}`, `Modifie ${file} · commentaires et autres clés conservés`, 'Enregistrer');
}

async function submit(e) {
  e.preventDefault();
  const body = { ...Object.fromEntries(new FormData(form())), version: target.version };
  const btn = $('#ut-save');
  btn.disabled = true;
  const r = await fetch(target.url, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  btn.disabled = false;
  if (!r.ok) {
    const { error, field } = await r.json().catch(() => ({}));
    if (field && form().elements[field]) { setMessage(field, error, 'error'); return form().elements[field].focus(); }
    return toast(error || 'Erreur');
  }
  $('#add-project').close();
  target.done(body.name);
  await loadProjects();
}

export function initSheetForm() {
  for (const [value, label] of figureChoices()) form().elements.constellation.add(new Option(label, value));
  $('#ut-close').addEventListener('click', () => $('#add-project').close());
  form().addEventListener('submit', submit);
  form().addEventListener('input', e => {
    if (e.target.getAttribute('aria-invalid') === 'true') setMessage(e.target.name, '');
    if (['port', 'start'].includes(e.target.name)) checkPort();
  });
}
