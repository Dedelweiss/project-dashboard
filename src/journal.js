// What happened in a project lately, read from git: commits grouped by day, documents created
// or changed, stage changes in project.yaml, and the first commit of a new project.

import { git } from './git.js';
import { listDocs } from './docs.js';
import { readPosts, POSTS_FILE } from './journal-posts.js';

export const WINDOW_DAYS = 60;
const TTL = 60_000;
const cache = new Map();
const RS = '\x1e', US = '\x1f';
// Working notes between sessions, not news.
const NOT_NEWS = new Set(['handoff.md', 'revue.md']);

// `git log --format=%x1e%H%x1f%cI%x1f%s --name-status` → [{ sha, date, subject, files: [{ status, path }] }].
export function parseLog(out) {
  return (out ?? '').split(RS).filter(r => r.trim()).map(rec => {
    const [head, ...lines] = rec.split('\n');
    const [sha, date, subject] = head.split(US);
    const files = lines.filter(Boolean).map(l => {
      const parts = l.split('\t');
      return { status: parts[0][0], path: parts[parts.length - 1] }; // a rename keeps its new path
    });
    return { sha, date, subject, files };
  });
}

// `git log -p -U0 --format=%x1e%cI -- project.yaml` → [{ date, from, to }], one per real change of `stage:`.
export function parseStages(out) {
  // The value without a trailing YAML comment ("en ligne # à vérifier") or quotes.
  const value = (rec, sign) => rec.match(new RegExp(`^\\${sign}stage:\\s*(.+)$`, 'm'))?.[1].replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, '');
  return (out ?? '').split(RS).filter(r => r.trim()).map(rec => {
    const date = rec.split('\n')[0].trim();
    return { date, from: value(rec, '-'), to: value(rec, '+') };
  }).filter(s => s.from && s.to && s.from !== s.to);
}

const dayOf = iso => iso.slice(0, 10); // the committer's own calendar day

function entryFor(byDay, p, date) {
  const day = dayOf(date);
  const e = byDay.get(day) ?? { id: p.id, name: p.name, day, at: date, commits: [], docs: [], stage: null, isNew: false };
  if (Date.parse(date) > Date.parse(e.at)) e.at = date;
  byDay.set(day, e);
  return e;
}

// One entry per day with activity, newest first.
export function buildEntries(p, { commits, stages, firstCommit, docTitles }) {
  const byDay = new Map();
  for (const c of commits) {
    const e = entryFor(byDay, p, c.date);
    e.commits.push({ sha: c.sha.slice(0, 7), subject: c.subject });
    for (const f of c.files) {
      const title = docTitles.get(f.path);
      if (!title || f.path === POSTS_FILE || NOT_NEWS.has(f.path.toLowerCase()) || e.docs.some(d => d.path === f.path)) continue;
      e.docs.push({ path: f.path, title, created: f.status === 'A' });
    }
  }
  for (const s of stages) entryFor(byDay, p, s.date).stage = { from: s.from, to: s.to };
  if (firstCommit && byDay.has(dayOf(firstCommit))) byDay.get(dayOf(firstCommit)).isNew = true;
  return [...byDay.values()].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

async function readGit(dir) {
  const since = `--since=${WINDOW_DAYS}.days`;
  const [log, stageLog, first] = await Promise.all([
    git(dir, ['log', since, '--no-merges', `--format=${RS}%H${US}%cI${US}%s`, '--name-status']),
    git(dir, ['log', since, '--no-merges', '-p', '-U0', `--format=${RS}%cI`, '--', 'project.yaml', 'project.yml']),
    git(dir, ['log', '--max-parents=0', '--format=%cI', 'HEAD']),
  ]);
  return { commits: parseLog(log), stages: parseStages(stageLog), firstCommit: first?.split('\n').pop() || null };
}

// { entries, posts } of one project, cached for a minute.
export async function projectJournal(p) {
  if (!p.dir) return { entries: [], posts: [] };
  const hit = cache.get(p.dir);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const [gitData, docs, posts] = await Promise.all([readGit(p.dir), listDocs(p.dir), readPosts(p.dir)]);
  const docTitles = new Map(docs.map(d => [d.path, d.title]));
  const value = {
    entries: buildEntries(p, { ...gitData, docTitles }),
    posts: posts.map(post => ({ id: p.id, name: p.name, ...post })),
  };
  cache.set(p.dir, { at: Date.now(), value });
  return value;
}
