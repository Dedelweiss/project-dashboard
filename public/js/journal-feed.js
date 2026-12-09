// The journal's data and its wording, shared by the journal page and the "Quoi de neuf" block:
// written posts and git entries in one list, what is new since the last visit, one-line summaries.

import { esc, getJson, DAY } from './util.js';
import { stageOf } from './model.js';

const SEEN_KEY = 'journalSeen';
const FIRST_VISIT = 7 * DAY; // with no visit yet, the last week counts as new

export const loadJournal = () => getJson('/api/journal');

// Posts and entries in one list, newest first: [{ kind: 'post' | 'entry', id, name, day, at, ... }].
export function journalItems(data) {
  return [
    ...data.posts.map(p => ({ kind: 'post', ...p })),
    ...data.entries.map(e => ({ kind: 'entry', ...e })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

// Time of the last visit to the journal page (ms).
export function lastSeen() {
  let v = null;
  try { v = Number(localStorage.getItem(SEEN_KEY)) || null; } catch { /* private mode */ }
  return v ?? Date.now() - FIRST_VISIT;
}

export function markSeen() {
  try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch { /* not remembered */ }
}

export const isNew = (item, seen) => Date.parse(item.at) > seen;

const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const stageLabel = s => stageOf(s).label.toLowerCase();

// "Mardi 8 décembre", with the year when it is not the current one.
export function dayTitle(day) {
  const d = new Date(`${day}T12:00:00`);
  const opts = { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) };
  const s = d.toLocaleDateString('fr-FR', opts);
  return s[0].toUpperCase() + s.slice(1);
}

// The facts of a git entry, most telling first, as plain-text phrases. The page lists the new
// documents as links instead (withCreated: false).
export function entryFacts(e, { withCreated = true } = {}) {
  const facts = [];
  if (e.isNew) facts.push('Nouveau projet');
  if (e.stage) facts.push(`Passe de ${stageLabel(e.stage.from)} à ${stageLabel(e.stage.to)}`);
  const created = e.docs.filter(d => d.created), updated = e.docs.filter(d => !d.created);
  if (created.length && withCreated) facts.push(`${created.length > 1 ? 'Nouvelles docs' : 'Nouvelle doc'} : ${created.map(d => d.title).join(', ')}`);
  if (updated.length) facts.push(`${plural(updated.length, 'doc mise', 'docs mises')} à jour`);
  return facts;
}

// One line for the "Quoi de neuf" block.
export function itemSummary(item) {
  if (item.kind === 'post') return item.title;
  const facts = entryFacts(item);
  if (facts.length && !facts[0].endsWith('à jour')) return facts[0];
  const n = item.commits.length;
  return n === 1 ? item.commits[0].subject : `${n} commits, dont « ${item.commits[0].subject} »`;
}

// "Quoi de neuf" shows one line per project and day, newest first: [{ ...lead, at, more }]. The lead is
// the day's newest written post (it reads better than a list of commits), else its git entry; at is the
// time of the newest item; more holds the others.
export function groupByProjectDay(items) {
  const groups = new Map();
  for (const item of items) {
    const key = `${item.id}|${item.day}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return [...groups.values()].map(list => {
    const lead = list.find(i => i.kind === 'post') ?? list[0];
    return { ...lead, at: list[0].at, more: list.filter(i => i !== lead) };
  });
}

const sheet = (id, f) => `/docs.html?p=${encodeURIComponent(id)}${f ? `&f=${encodeURIComponent(f)}` : ''}`;
const newMark = fresh => (fresh ? '<span class="j-new mono">nouveau</span>' : '');

// A written post; its Markdown body is rendered afterwards into [data-post].
export function postHtml(post, fresh, n) {
  return `<article class="j-post">
    <p class="j-meta"><a href="${sheet(post.id)}">${esc(post.name)}</a>${newMark(fresh)}</p>
    <h3 class="serif">${esc(post.title)}</h3>
    <div class="prose" data-post="${n}"></div>
  </article>`;
}

function docLinks(e) {
  const created = e.docs.filter(d => d.created);
  if (!created.length) return '';
  return `<ul class="j-docs">${created.map(d => `<li><a href="${sheet(e.id, d.path)}">${esc(d.title)}</a></li>`).join('')}</ul>`;
}

const VISIBLE_COMMITS = 3;
const commitLi = c => `<li><span class="mono muted">${esc(c.sha)}</span> ${esc(c.subject)}</li>`;

// The first commit messages, the others folded.
function commitList(e) {
  const rest = e.commits.slice(VISIBLE_COMMITS);
  return `<ul class="j-commits">${e.commits.slice(0, VISIBLE_COMMITS).map(commitLi).join('')}</ul>
    ${rest.length ? `<details class="j-more"><summary>${plural(rest.length, 'autre commit', 'autres commits')}</summary>
      <ul class="j-commits">${rest.map(commitLi).join('')}</ul></details>` : ''}`;
}

// A day of git activity in one project.
export function entryHtml(e, fresh) {
  const facts = entryFacts(e, { withCreated: false });
  return `<div class="j-entry">
    <p class="j-meta"><a href="${sheet(e.id)}">${esc(e.name)}</a>${newMark(fresh)}</p>
    ${facts.length ? `<p class="j-facts">${facts.map(esc).join('. ')}.</p>` : ''}
    ${docLinks(e)}
    ${commitList(e)}
  </div>`;
}

// A docs pass made on every project at once ("Docs: …" commits only) would fill "Quoi de neuf" with the
// same line: the groups of one day that are only that become one line { pass, day, at, ids, names }.
const docsOnly = g => g.kind !== 'post' && !g.stage && !g.isNew && !g.more.length && g.commits.length && g.commits.every(c => /^Docs:/.test(c.subject));
export function collapseDocPasses(groups) {
  const out = [], passes = new Map();
  for (const g of groups) {
    if (!docsOnly(g)) { out.push(g); continue; }
    const p = passes.get(g.day);
    if (p) { p.ids.push(g.id); p.names.push(g.name); continue; }
    const pass = { pass: true, day: g.day, at: g.at, ids: [g.id], names: [g.name], solo: g };
    passes.set(g.day, pass); out.push(pass);
  }
  return out.map(x => (x.pass && x.ids.length === 1 ? x.solo : x));
}
