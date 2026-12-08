// Languages panel of the overview: each language unfolds into the projects that use it.

import { esc, compact, whole } from './util.js';
import { langGroups, langBar, langColor } from './indicators.js';

// Languages whose project list is unfolded; kept across the periodic re-renders.
const openLangs = new Set();

// Same grouping as langGroups on the overall totals: minor languages fall under 'Autre'.
function groupOf(l, langTotals, pal, total) {
  return pal.map[l] && langTotals[l] / total >= 0.005 ? l : 'Autre';
}

// { group: [{ name, n, share, langs }] }, projects sorted by lines in that group.
export function languageUsage(all, langTotals, pal) {
  const total = Object.values(langTotals).reduce((a, b) => a + b, 0);
  const usage = {};
  for (const { p, s } of all) {
    const langs = s.languages ?? {};
    const loc = Object.values(langs).reduce((a, b) => a + b, 0);
    const byGroup = {};
    for (const [l, n] of Object.entries(langs)) {
      if (!n) continue;
      const g = groupOf(l, langTotals, pal, total);
      byGroup[g] ??= { n: 0, langs: [] };
      byGroup[g].n += n;
      byGroup[g].langs.push(l);
    }
    for (const [g, { n, langs: ls }] of Object.entries(byGroup)) {
      (usage[g] ??= []).push({ name: p.name, n, share: n / loc, langs: ls.sort() });
    }
  }
  for (const list of Object.values(usage)) list.sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  return usage;
}

function projectRows(group, list) {
  return `<ul class="lang-projects">${list.map(u => {
    const pct = Math.max(1, Math.round(u.share * 100));
    const detail = group === 'Autre' ? `<span class="sub">${u.langs.map(esc).join(', ')}</span>` : '';
    return `<li><span class="name">${esc(u.name)}${detail}</span><span class="v" title="Part du code de ce projet">${pct} %</span><span class="v mono" title="${whole.format(u.n)} lignes">${compact.format(u.n)}</span></li>`;
  }).join('')}</ul>`;
}

function languageRow(l, n, total, pal, list) {
  const count = list.length;
  return `<li><details data-lang="${esc(l)}" ${openLangs.has(l) ? 'open' : ''}>
    <summary><span class="dot" style="--c:${langColor(l, pal)}"></span><span class="name">${esc(l)} <span class="n">${count} projet${count > 1 ? 's' : ''}</span></span><span class="v">${Math.round(n / total * 100)} %</span><span class="v mono">${compact.format(n)}</span></summary>
    ${projectRows(l, list)}
  </details></li>`;
}

export function languageLegend(all, langTotals, pal) {
  const { total, segs } = langGroups(langTotals, pal);
  if (!segs.length) return '<div class="loading">Aucun code local analysé.</div>';
  const usage = languageUsage(all, langTotals, pal);
  const rows = [...segs].sort((a, b) => b[1] - a[1]).map(([l, n]) => languageRow(l, n, total, pal, usage[l] ?? []));
  return `${langBar(langTotals, pal, 'big')}<ul class="legend lang-legend">${rows.join('')}</ul>`;
}

// <details> toggles do not bubble: listen in the capture phase once.
export function trackLanguageToggles(root) {
  root.addEventListener('toggle', e => {
    const lang = e.target.dataset?.lang;
    if (lang == null) return;
    if (e.target.open) openLangs.add(lang); else openLangs.delete(lang);
  }, true);
}
