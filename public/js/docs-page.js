// Docs page: home (every project), project sheet (?p=), document (?p=&f=), search and type filter.

import { initPageHeader } from './page-header.js';
import { $, esc, toast, apiError } from './util.js';
import { loadAll, project, docsOf, fetchDoc, searchDocs, createPage } from './docs-data.js';
import { navHtml } from './docs-nav.js';
import { homeHtml } from './docs-home.js';
import { renderFiche } from './docs-fiche.js';
import { renderInto, drawDiagrams } from './markdown.js';
import { exportPdf, downloadMarkdown } from './docs-export.js';
import { docHeadHtml, dropRenderedHead } from './docs-header.js';

const printMode = new URLSearchParams(location.search).get('print') === '1';
const dark = () => !printMode && matchMedia('(prefers-color-scheme: dark)').matches;
const view = { current: { p: null, f: null }, type: '', query: '', results: null, doc: null };

const drawNav = () => { $('#dnav').innerHTML = navHtml(view); };

function tools(kind) {
  $('#dtools').hidden = kind === 'home';
  $('#dmd').hidden = kind !== 'doc';
}

async function showDoc(p, path) {
  const doc = view.doc = await fetchDoc(p.id, path);
  document.title = `${doc.title}, ${p.name}`;
  $('#dmain').innerHTML = `${docHeadHtml(p, doc)}<article class="prose" id="doc"></article>`;
  renderInto($('#doc'), doc.text, { projectId: p.id, docPath: doc.path, known: new Set(docsOf(p.id).map(d => d.path)) });
  dropRenderedHead($('#doc'));
  await drawDiagrams($('#doc'), { dark: dark() });
}

async function render() {
  const { p: pid, f } = view.current;
  const p = pid && project(pid);
  drawNav();
  if (!printMode) scrollTo(0, 0);
  if (!p) {
    document.title = 'Docs, mes projets';
    tools('home');
    $('#dmain').innerHTML = `<div class="dhome">${homeHtml(view.type)}</div>`;
    return;
  }
  tools(f ? 'doc' : 'fiche');
  if (f) return showDoc(p, f);
  view.doc = null;
  document.title = `Fiche de ${p.name}`;
  $('#dmain').innerHTML = '<div class="fiche" id="fiche"></div>';
  await renderFiche($('#fiche'), p, { dark: dark() });
}

function go(p, f, push = true) {
  view.current = { p: p || null, f: f || null };
  if (push) history.pushState(null, '', p ? `?p=${p}${f ? `&f=${encodeURIComponent(f)}` : ''}` : location.pathname);
  closeNavOnPhone();
  render().catch(err => toast(err.message));
}

function readUrl() {
  const q = new URLSearchParams(location.search);
  view.current = { p: q.get('p'), f: q.get('f') };
}

let searchTimer = null;
function onSearch(value) {
  view.query = value.trim();
  clearTimeout(searchTimer);
  if (view.query.length < 2) { view.results = null; drawNav(); return; }
  searchTimer = setTimeout(async () => {
    try { view.results = (await searchDocs(view.query)).results; drawNav(); } catch (err) { toast(err.message); }
  }, 200);
}

const closeNavOnPhone = () => { if (matchMedia('(max-width: 820px)').matches) $('#dside').open = false; };

// A missing standard page: written from its model in the project, then opened.
async function onCreate(button) {
  button.disabled = true;
  try {
    const path = await createPage(view.current.p, button.dataset.create);
    await loadAll();
    toast(`${path} créé à partir du modèle`);
    go(view.current.p, path);
  } catch (err) { toast(err.message); button.disabled = false; }
}

// "Claude" on a project sheet: Terminal opens in the project folder, with Claude Code.
async function openClaude(button) {
  button.disabled = true;
  const r = await fetch(`/api/projects/${button.closest('[data-id]').dataset.id}/claude`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
  toast(r.ok ? 'Claude Code ouvert dans Terminal' : await apiError(r));
  button.disabled = false;
}

function onClick(e) {
  const claude = e.target.closest('button[data-act="claude"]');
  if (claude) { openClaude(claude); return; }
  const c = e.target.closest('button[data-create]');
  if (c) { onCreate(c); return; }
  const t = e.target.closest('[data-type]');
  if (t) { view.type = t.dataset.type; if (!view.current.f) go(view.type ? null : view.current.p, null); else drawNav(); return; }
  const a = e.target.closest('a[data-go], a[data-doc]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  if ('go' in a.dataset) go(a.dataset.go, a.dataset.f);
  else go(view.current.p, a.dataset.doc); // link between documents of the same project
}

function initEvents() {
  document.addEventListener('click', onClick);
  $('#dq').addEventListener('input', e => onSearch(e.target.value));
  $('#dpdf').addEventListener('click', () => {
    const p = project(view.current.p);
    exportPdf(p.id, view.current.f, view.doc ? `${p.name} - ${view.doc.title}` : `${p.name} - Fiche projet`);
  });
  $('#dmd').addEventListener('click', () => view.doc && downloadMarkdown(view.doc));
  $('#dprint').addEventListener('click', () => print());
  addEventListener('popstate', () => { readUrl(); render().catch(err => toast(err.message)); });
}

if (printMode) document.body.classList.add('print');
if (matchMedia('(max-width: 820px)').matches) $('#dside').open = false;
readUrl();
initEvents();
loadAll()
  .then(render)
  .then(() => { document.body.dataset.ready = '1'; })
  .catch(err => {
    document.body.dataset.ready = 'error';
    $('#dmain').innerHTML = `<p class="error">${esc(err.message || 'Erreur')}</p><p><a href="/">Retour aux projets</a></p>`;
  });

initPageHeader();
