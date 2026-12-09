// Journal page: posts and git activity of every project, day by day, with a project filter.

import { initPageHeader } from './page-header.js';
import { $, esc } from './util.js';
import { loadJournal, journalItems, lastSeen, markSeen, isNew, dayTitle, postHtml, entryHtml } from './journal-feed.js';
import { renderInto } from './markdown.js';

const view = { items: [], seen: 0, project: '', postsOnly: false };

function shown() {
  return view.items.filter(i => (!view.project || i.id === view.project) && (!view.postsOnly || i.kind === 'post'));
}

// Items grouped by day, in their (newest first) order.
function byDay(items) {
  const days = new Map();
  for (const i of items) (days.get(i.day) ?? days.set(i.day, []).get(i.day)).push(i);
  return [...days.entries()].sort(([a], [b]) => b.localeCompare(a));
}

function dayHtml(day, items, posts) {
  const title = dayTitle(day), cut = title.indexOf(' ');
  const html = items.map(i => (i.kind === 'post' ? postHtml(i, isNew(i, view.seen), posts.push(i) - 1) : entryHtml(i, isNew(i, view.seen))));
  return `<section class="j-day" id="j-${day}" aria-label="${esc(title)}">
    <h2 class="serif">${esc(title.slice(0, cut))} <em>${esc(title.slice(cut + 1))}</em></h2>
    ${html.join('')}
  </section>`;
}

function render() {
  const items = shown(), posts = [];
  $('#j-feed').innerHTML = items.length
    ? byDay(items).map(([day, list]) => dayHtml(day, list, posts)).join('')
    : '<p class="muted">Rien sur cette période.</p>';
  for (const [n, post] of posts.entries()) {
    renderInto(document.querySelector(`[data-post="${n}"]`), post.body, { projectId: post.id, docPath: 'docs/journal.md', known: new Set() });
  }
}

function intro(data) {
  const fresh = view.items.filter(i => isNew(i, view.seen)).length;
  const head = `Ce qui a bougé dans les projets ces ${data.days} derniers jours : billets du journal, commits, docs et stades.`;
  return fresh ? `${head} ${fresh} ${fresh > 1 ? 'nouveautés' : 'nouveauté'} depuis la dernière visite.` : head;
}

function fillProjects() {
  const names = new Map(view.items.map(i => [i.id, i.name]));
  const opts = [...names].sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  $('#j-project').insertAdjacentHTML('beforeend', opts.map(([id, name]) => `<option value="${esc(id)}">${esc(name)}</option>`).join(''));
  const wanted = new URLSearchParams(location.search).get('p');
  if (wanted && names.has(wanted)) $('#j-project').value = view.project = wanted;
}

async function start() {
  let data;
  try { data = await loadJournal(); } catch (e) { $('#j-intro').textContent = `Journal indisponible : ${e.message}`; return; }
  view.items = journalItems(data);
  view.seen = lastSeen();
  $('#j-intro').textContent = intro(data);
  fillProjects();
  render();
  markSeen();
  $('#j-project').addEventListener('change', e => { view.project = e.target.value; render(); });
  $('#j-posts').addEventListener('change', e => { view.postsOnly = e.target.checked; render(); });
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

start();

initPageHeader();
