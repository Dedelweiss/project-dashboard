// "Quoi de neuf" on "Aujourd'hui": the latest journal items, the new ones marked, and the count of
// new items beside "Journal" in the header. Loaded on its own, every few minutes (not every 2 s).

import { $, esc, ago } from './util.js';
import { loadJournal, journalItems, lastSeen, isNew, itemSummary } from './journal-feed.js';

const SHOWN = 5;
const EVERY = 5 * 60_000;

function newsHtml(items, seen) {
  const fresh = items.filter(i => isNew(i, seen)).length;
  const lead = fresh ? `${fresh} ${fresh > 1 ? 'nouveautés' : 'nouveauté'} depuis la dernière lecture du journal.` : 'Rien de neuf depuis la dernière lecture du journal.';
  return `<h2 class="serif">Quoi de neuf</h2>
    <p class="muted">${lead}</p>
    <ul>${items.slice(0, SHOWN).map(i => `<li${isNew(i, seen) ? ' class="fresh"' : ''}>
      <a href="/journal.html#j-${esc(i.day)}">${esc(i.name)}</a>
      <span class="what">${esc(itemSummary(i))}</span>
      <span class="mono muted">${esc(ago(i.at))}</span>
    </li>`).join('')}</ul>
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
