// "Quoi de neuf" on "Aujourd'hui": the latest journal items, the new ones marked, and the count of
// new items beside "Journal" in the header. Loaded on its own, every few minutes (not every 2 s).

import { $, esc, ago } from './util.js';
import { loadJournal, journalItems, lastSeen, isNew, itemSummary, groupByProjectDay, collapseDocPasses } from './journal-feed.js';

const SHOWN = 5;
const EVERY = 5 * 60_000;

// The newest item of the day, and how many others the journal has for that project that day.
const lineText = g => itemSummary(g) + (g.more.length ? ` (et ${g.more.length} ${g.more.length > 1 ? 'autres' : 'autre'})` : '');

// One line for a docs pass made on several projects the same day.
const passLine = (g, seen) => `<li${isNew(g, seen) ? ' class="fresh"' : ''}>
      <a href="/journal.html#j-${esc(g.day)}">${g.ids.length} projets</a>
      <span class="what" title="${esc(g.names.join(', '))}">Docs mises à jour : ${esc(g.names.slice(0, 3).join(', '))}${g.names.length > 3 ? ` et ${g.names.length - 3} autres` : ''}</span>
      <span class="time">${esc(ago(g.at))}</span>
    </li>`;

function newsHtml(items, seen) {
  const fresh = items.filter(i => isNew(i, seen)).length;
  const lead = fresh ? `${fresh} ${fresh > 1 ? 'nouveautés' : 'nouveauté'} depuis la dernière lecture du journal.` : 'Rien de neuf depuis la dernière lecture du journal.';
  return `<h2 class="serif">Quoi de neuf</h2>
    <p class="muted">${lead}</p>
    <ul>${collapseDocPasses(groupByProjectDay(items)).slice(0, SHOWN).map(g => (g.pass ? passLine(g, seen) : `<li${[g, ...g.more].some(i => isNew(i, seen)) ? ' class="fresh"' : ''}>
      <a href="/journal.html#j-${esc(g.day)}">${esc(g.name)}</a>
      <span class="what">${esc(lineText(g))}</span>
      <span class="time">${esc(ago(g.at))}</span>
    </li>`)).join('')}</ul>
    <a class="all" href="/journal.html">Lire le journal</a>`;
}

function badge(count) {
  const link = $('#journal-link');
  link.querySelector('.n').textContent = count || '';
  link.setAttribute('aria-label', count ? `Journal, ${count} ${count > 1 ? 'nouveautés' : 'nouveauté'}` : 'Journal');
}

async function loadNews() {
  let data;
  try { data = await loadJournal(); } catch { return; } // the block simply stays empty
  const items = journalItems(data), seen = lastSeen();
  $('#news').innerHTML = items.length ? newsHtml(items, seen) : '';
  badge(items.filter(i => isNew(i, seen)).length);
}

export function initNews() {
  loadNews();
  setInterval(() => { if (!document.hidden) loadNews(); }, EVERY);
  window.addEventListener('focus', loadNews);
}
