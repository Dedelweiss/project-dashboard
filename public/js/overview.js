// Overview above the list: key figures, weekly activity, languages, stacks.

import { $, esc, tipAttr, compact, whole, shortDate, weekStart, weekLabel } from './util.js';
import { state } from './state.js';
import { isArchived, syncState } from './model.js';
import { FOCUS, focusList, attention } from './focus.js';
import { langPalette, langGroups, langBar, langColor } from './indicators.js';
import { introOverview } from './intro.js';

// n: the raw number, fmt: 'whole' | 'compact' (how the first-load count-up writes it).
const kpi = (label, n, fmt, sub) =>
  `<div class="kpi"><div class="label">${label}</div><div class="value" data-n="${n}" data-fmt="${fmt}">${(fmt === 'compact' ? compact : whole).format(n)}</div><div class="sub">${sub}</div></div>`;
const names = list => list.map(p => esc(p.name)).join('<br>') || '—';

// A tile that filters the list on click (again to clear).
function focusKpi(key, sub, tip) {
  const list = focusList(key), on = state.filter === `focus:${key}`;
  const hint = list.length ? `${tip(list)}<br><br><i>${on ? 'Cliquer pour tout réafficher' : 'Cliquer pour ne voir qu’eux'}</i>` : '';
  return `<button class="kpi focus ${key}" data-filter="${on ? 'all' : `focus:${key}`}" aria-pressed="${on}" ${list.length ? tipAttr(hint) : 'disabled'}>
    <div class="label">${FOCUS[key].label}</div><div class="value" data-n="${list.length}" data-fmt="whole">${list.length}</div><div class="sub">${sub}</div></button>`;
}

function kpis(all, current, langCount) {
  const commits30 = all.reduce((a, { s }) => a + (s.activity?.last30 ?? 0), 0);
  const loc = all.reduce((a, { s }) => a + (s.loc ?? 0), 0);
  return `<div class="kpis">
      ${focusKpi('active', `sur ${current.length} projets`, names)}
      ${kpi('Commits · 30 jours', commits30, 'whole', 'tous projets confondus')}
      ${focusKpi('dormant', 'idée, proto ou MVP sans commit depuis 30 j', names)}
      ${focusKpi('backup', 'sans remote, ou travail non sauvegardé depuis 7 j', l => l.map(p => `${esc(p.name)} — ${esc(syncState(p).l)}`).join('<br>'))}
      ${focusKpi('check', 'site, déploiement, port ou stade incohérent', l => l.map(p => `${esc(p.name)} — ${attention(p).map(a => esc(a.l)).join(', ')}`).join('<br>'))}
      ${kpi('Lignes de code', loc, 'compact', `${langCount} langages`)}
    </div>`;
}

function weekColumn(all, v, i, max) {
  const per = all.filter(({ s }) => s.activity?.weeks[i]).sort((a, b) => b.s.activity.weeks[i] - a.s.activity.weeks[i])
    .slice(0, 4).map(({ p, s }) => `${esc(p.name)} : ${s.activity.weeks[i]}`).join('<br>');
  return `<div class="col ${v ? '' : 'nil'}" ${tipAttr(`${weekLabel(i)}<br><b>${v} commit${v > 1 ? 's' : ''}</b>${per ? `<br>${per}` : ''}`)}><div class="b" style="height:${max ? v / max * 100 : 0}%;--i:${i}"></div></div>`;
}

function activityBars(all) {
  const weeks = Array(12).fill(0);
  for (const { s } of all) s.activity?.weeks.forEach((v, i) => { weeks[i] += v; });
  const max = Math.max(...weeks);
  return `<div class="bars" role="img" aria-label="Commits par semaine, tous projets">
      ${max ? `<div class="gl" style="top:0"><span>${max}</span></div><div class="gl" style="top:50%"><span>${Math.round(max / 2)}</span></div>` : ''}
      ${weeks.map((v, i) => weekColumn(all, v, i, max)).join('')}
    </div>
    <div class="xlabels"><span>${shortDate(weekStart(0))}</span><span>${shortDate(weekStart(4))}</span><span>${shortDate(weekStart(8))}</span><span>aujourd’hui</span></div>`;
}

function languageLegend(langTotals, pal) {
  const { total, segs } = langGroups(langTotals, pal);
  if (!segs.length) return '<div class="loading">Aucun code local analysé.</div>';
  return `${langBar(langTotals, pal, 'big')}<ul class="legend">${[...segs].sort((a, b) => b[1] - a[1]).map(([l, n]) =>
    `<li><span class="dot" style="--c:${langColor(l, pal)}"></span><span class="name">${esc(l)}</span><span class="v">${Math.round(n / total * 100)} %</span><span class="v mono">${compact.format(n)}</span></li>`).join('')}</ul>`;
}

function stackList(all) {
  const stackCount = {};
  for (const { s } of all) for (const t of s.stack ?? []) stackCount[t] = (stackCount[t] ?? 0) + 1;
  const list = Object.entries(stackCount).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!list.length) return '<div class="loading">Aucune stack détectée.</div>';
  return `<div class="stacks">${list.map(([t, n]) => `<button class="schip" data-stack="${esc(t)}" aria-pressed="${state.stackFilter === t}">${esc(t)} <span class="n">${n}</span></button>`).join('')}</div>`;
}

export function renderOverview() {
  if (!state.projects.length) { $('#overview').innerHTML = ''; return; }
  if (!state.statsLoaded) { $('#overview').innerHTML = '<div class="loading">Analyse des projets (stacks, langages, activité)…</div>'; return; }
  const pal = langPalette();
  const current = state.projects.filter(p => !isArchived(p));
  const all = current.map(p => ({ p, s: state.stats[p.id] ?? {} }));
  const langTotals = Object.fromEntries(pal.ranked);
  const toggle = `<button class="ghost" data-toggle-panels aria-expanded="${!state.hidePanels}">${state.hidePanels ? 'Afficher les graphiques' : 'Masquer les graphiques'}</button>`;
  $('#overview').innerHTML = `
    <div class="sec-head"><h2>Vue d’ensemble</h2>${toggle}</div>
    ${kpis(all, current, Object.keys(langTotals).length)}
    ${state.hidePanels ? '' : `<div class="panels">
      <div class="panel"><h3>Activité <span>commits / semaine · 12 sem.</span></h3>${activityBars(all)}</div>
      <div class="panel"><h3>Langages <span>lignes de code</span></h3>${languageLegend(langTotals, pal)}</div>
      <div class="panel wide"><h3>Stacks <span>cliquer pour filtrer</span></h3>${stackList(all)}</div>
    </div>`}`;
  introOverview($('#overview'));
}
