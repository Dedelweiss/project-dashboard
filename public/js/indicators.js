// Small visual indicators shared by cards, table and overview:
// heat and backup badges, language bars, activity sparkline, stack chips.

import { esc, tipAttr, whole, weekLabel } from './util.js';
import { state } from './state.js';
import { isArchived } from './model.js';

// Backup state: alerts get a coloured dot, notes and "up to date" stay quiet.
export function syncHtml(st) {
  if (!st) return '';
  if (st.k === 'ok') return `<span class="sync-ok" ${tipAttr('Tout est commité et poussé (état au dernier fetch).')}>à jour</span>`;
  if (st.k === 'note') return `<span class="sync-note" ${tipAttr(st.tip)}>${esc(st.l)}</span>`;
  return `<span class="heat ${st.k}" ${tipAttr(st.tip)}><span class="dot"></span>${esc(st.l)}</span>`;
}
export const heatHtml = h => (h ? `<span class="heat ${h.k}"><span class="dot"></span>${esc(h.l)}</span>` : '');

// The 7 most used languages (all projects) get a fixed slot;
// the colour follows the language, not its rank in a project. The rest = "Autre".
export function langPalette() {
  const tot = {};
  const ids = new Set(state.projects.filter(p => !isArchived(p)).map(p => p.id));
  for (const [id, s] of Object.entries(state.stats)) if (ids.has(id)) for (const [l, n] of Object.entries(s.languages ?? {})) tot[l] = (tot[l] ?? 0) + n;
  const ranked = Object.entries(tot).sort((a, b) => b[1] - a[1]);
  const map = {};
  ranked.slice(0, 7).forEach(([l], i) => { map[l] = { c: `var(--series-${i + 1})`, o: i }; });
  return { map, ranked, total: ranked.reduce((a, [, n]) => a + n, 0) };
}
export const langColor = (l, pal) => pal.map[l]?.c ?? 'var(--series-other)';

export function langGroups(langs, pal) {
  const total = Object.values(langs ?? {}).reduce((a, b) => a + b, 0);
  if (!total) return { total: 0, segs: [] };
  const groups = {};
  for (const [l, n] of Object.entries(langs)) {
    const k = pal.map[l] && n / total >= 0.005 ? l : 'Autre';
    groups[k] = (groups[k] ?? 0) + n;
  }
  const segs = Object.entries(groups).sort((a, b) => (pal.map[a[0]]?.o ?? 99) - (pal.map[b[0]]?.o ?? 99));
  return { total, segs };
}

export function langBar(langs, pal, cls = '') {
  const { total, segs } = langGroups(langs, pal);
  if (!total) return '';
  return `<div class="lbar ${cls}" role="img" aria-label="Langages">${segs.map(([l, n]) =>
    `<span style="flex:${n};background:${langColor(l, pal)}" ${tipAttr(`<b>${esc(l)}</b><br>${Math.round(n / total * 100)} % · ${whole.format(n)} lignes`)}></span>`).join('')}</div>`;
}

export function langText(langs, pal, max = 3) {
  const { total, segs } = langGroups(langs, pal);
  return [...segs].sort((a, b) => b[1] - a[1]).slice(0, max)
    .map(([l, n]) => `${esc(l)} ${Math.round(n / total * 100)} %`).join(' · ');
}

export function spark(weeks) {
  if (!weeks) return '';
  const max = Math.max(1, ...weeks);
  return `<div class="spark" role="img" aria-label="Commits sur 12 semaines">${weeks.map((v, i) =>
    `<div class="col ${v ? '' : 'nil'}" ${tipAttr(`${weekLabel(i)}<br><b>${v} commit${v > 1 ? 's' : ''}</b>`)}><div class="b" style="height:${v ? Math.max(8, v / max * 100) : 0}%"></div></div>`).join('')}</div>`;
}

export function stackChips(list, max = 6) {
  if (!list?.length) return '';
  const shown = list.slice(0, max).map(t => `<button class="schip" data-stack="${esc(t)}" aria-pressed="${state.stackFilter === t}">${esc(t)}</button>`).join('');
  return `<div class="tags">${shown}${list.length > max ? `<span class="tag" ${tipAttr(list.slice(max).map(esc).join('<br>'))}>+${list.length - max}</span>` : ''}</div>`;
}
