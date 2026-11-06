// Docs page of a project: documents grouped by type, rendered Markdown, PDF / Markdown / print export.

import { $, esc, ago, toast, apiError } from './util.js';
import { renderInto, drawDiagrams } from './markdown.js';

const params = new URLSearchParams(location.search);
const projectId = params.get('p') ?? '';
const printMode = params.get('print') === '1';
const dark = () => !printMode && matchMedia('(prefers-color-scheme: dark)').matches;
let docs = [], project = null, current = null;

const EMPTY = `<h2>Aucun document</h2>
  <p>Le dashboard lit les fichiers <code>.md</code> à la racine du projet, les <code>README.md</code> des sous-dossiers,
  et tout ce qui se trouve dans <code>docs/</code>, <code>spec/</code>, <code>marketing/</code>, <code>commercial/</code> ou <code>design/</code>.</p>
  <p>Le type (cahier des charges, marketing, commercial…) est deviné d’après le nom ; pour le fixer, commencez le fichier par :</p>
  <pre><code>---\ntype: Cahier des charges\n---</code></pre>
  <p>Les schémas s’écrivent dans un bloc <code>\`\`\`mermaid</code>.</p>`;

function navHtml() {
  const groups = Map.groupBy(docs, d => d.type);
  return [...groups].map(([type, list]) => `<div class="dgroup"><h2>${esc(type)} <span class="n">${list.length}</span></h2>
    ${list.map(d => `<a href="?p=${projectId}&f=${encodeURIComponent(d.path)}" data-doc="${esc(d.path)}" aria-current="${d.path === current?.path}">
      <span class="t">${esc(d.title)}</span><span class="p mono">${esc(d.path)}</span></a>`).join('')}</div>`).join('');
}

function pickHtml() {
  const groups = Map.groupBy(docs, d => d.type);
  return [...groups].map(([type, list]) => `<optgroup label="${esc(type)}">${list.map(d =>
    `<option value="${esc(d.path)}" ${d.path === current?.path ? 'selected' : ''}>${esc(d.title)}</option>`).join('')}</optgroup>`).join('');
}

function drawNav() {
  $('#dnav').innerHTML = navHtml();
  $('#dpick').innerHTML = pickHtml();
}

async function show(path, push) {
  const r = await fetch(`/api/projects/${projectId}/doc?f=${encodeURIComponent(path)}`);
  if (!r.ok) throw new Error(await apiError(r));
  current = await r.json();
  if (push) history.pushState(null, '', `?p=${projectId}&f=${encodeURIComponent(path)}`);
  document.title = `${current.title} · ${project.name}`;
  $('#dmeta').innerHTML = `<span class="dtype">${esc(current.type)}</span><span class="mono">${esc(current.path)}</span><span>modifié ${ago(current.at)}</span>`;
  renderInto($('#doc'), current.text, { projectId, docPath: current.path, known: new Set(docs.map(d => d.path)) });
  drawNav();
  $('#dtools').hidden = false;
  if (!printMode) scrollTo(0, 0);
  await drawDiagrams($('#doc'), { dark: dark() });
}

async function load() {
  const r = await fetch(`/api/projects/${projectId}/docs`);
  if (!r.ok) throw new Error(await apiError(r));
  ({ docs, project } = await r.json());
  $('#dproject').innerHTML = `${esc(project.name)} <small>Docs · ${docs.length}</small>`;
  $('#dpick-wrap').hidden = !docs.length;
  if (!docs.length) { document.title = `Docs · ${project.name}`; $('#doc').innerHTML = EMPTY; drawNav(); return; }
  const wanted = params.get('f');
  await show(docs.some(d => d.path === wanted) ? wanted : docs[0].path, false);
}

function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const fileName = (cd, fallback) => decodeURIComponent(cd?.match(/filename\*=UTF-8''([^;]+)/)?.[1] ?? '') || fallback;

async function exportPdf() {
  const b = $('#dpdf');
  b.disabled = true; b.textContent = 'Export en cours…';
  try {
    const r = await fetch(`/api/projects/${projectId}/doc.pdf?f=${encodeURIComponent(current.path)}`, { headers: { 'X-Dashboard': '1' } });
    if (!r.ok) return toast(await apiError(r));
    download(await r.blob(), fileName(r.headers.get('content-disposition'), `${current.title}.pdf`));
  } catch { toast('Serveur injoignable'); } finally { b.disabled = false; b.textContent = '⬇ PDF'; }
}

function initEvents() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-doc]');
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    show(a.dataset.doc, true).catch(err => toast(err.message));
  });
  $('#dpick').addEventListener('change', e => show(e.target.value, true).catch(err => toast(err.message)));
  $('#dpdf').addEventListener('click', exportPdf);
  $('#dmd').addEventListener('click', () => download(new Blob([current.text], { type: 'text/markdown' }), current.path.split('/').pop()));
  $('#dprint').addEventListener('click', () => print());
  addEventListener('popstate', () => {
    const f = new URLSearchParams(location.search).get('f');
    if (f) show(f, false).catch(err => toast(err.message));
  });
}

if (printMode) document.body.classList.add('print');
initEvents();
load()
  .then(() => { document.body.dataset.ready = '1'; })
  .catch(err => {
    document.body.dataset.ready = 'error';
    $('#doc').innerHTML = `<p class="error">${esc(err.message || 'Erreur')}</p><p><a href="/">← Retour aux projets</a></p>`;
  });
