// Git state of a project: branch, last commit, uncommitted changes, backup status.

import path from 'node:path';
import { stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';

const GIT_TTL = 20_000;
const gitCache = new Map();

export function git(dir, args) {
  return new Promise(res =>
    execFile('git', args, { cwd: dir, timeout: 8000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (err, out) => res(err ? null : out.trim())),
  );
}

function toWebUrl(remote) {
  const ssh = remote.match(/^git@([^:]+):(.+?)(\.git)?$/);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  return remote.replace(/\.git$/, '').replace(/^https?:\/\/[^@/]+@/, 'https://');
}

// Date of the oldest (or, with Math.max, newest) uncommitted change, looking at 200 files at most.
async function changeTime(dir, list, pick = Math.min) {
  const times = [];
  for (const f of list.slice(0, 200)) {
    try { times.push((await stat(path.join(dir, f))).mtimeMs); } catch { /* deleted */ }
  }
  return times.length ? new Date(pick(...times)).toISOString() : null;
}

// Docs passes often touch every project at once: their commits and files do not say where the work is.
const DOCS_COMMIT = '^Docs:';
const DOC_FILE = /(\.md$|(^|\/)project\.ya?ml$|^docs\/)/;

// Newest commit that is not a docs commit, on any branch: { date, message } or null.
async function workCommit(dir) {
  const out = await git(dir, ['log', '-1', '--all', '--format=%cI%x1f%s', '--invert-grep', `--grep=${DOCS_COMMIT}`]);
  const [date, message] = (out ?? '').split('\x1f');
  return date ? { date, message } : null;
}

// Last real work: the newest real commit, or the newest edited code file.
async function lastWork(commit, dir, changedFiles) {
  const edit = await changeTime(dir, changedFiles.filter(f => !DOC_FILE.test(f)), Math.max);
  const times = [commit?.date, edit].filter(Boolean).map(d => new Date(d).getTime());
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

// The dashboard's own manifest, while untracked, is not a change to save.
const MANIFEST = /(^|\/)project\.ya?ml$/;
const ownStatusLine = line => line.startsWith('?? ') && MANIFEST.test(line.slice(3));

async function readGitInfo(dir) {
  const [branch, log, status, remote, remotes, changed] = await Promise.all([
    git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']),
    git(dir, ['log', '-1', '--format=%cI%x1f%s']),
    git(dir, ['status', '--porcelain']),
    git(dir, ['remote', 'get-url', 'origin']),
    git(dir, ['remote']),
    git(dir, ['ls-files', '-m', '-o', '--exclude-standard', '-z']),
  ]);
  const lines = (status ?? '').split('\n').filter(Boolean);
  const changes = lines.filter(l => !ownStatusLine(l));
  const ignoreManifest = changes.length < lines.length;
  const changedFiles = (changed ?? '').split('\0').filter(f => f && !(ignoreManifest && MANIFEST.test(f)));
  const [date, message] = (log ?? '').split('\x1f');
  const hasRemote = !!remotes;
  const real = await workCommit(dir);
  // Commits on no remote branch, across all local branches (no fetch).
  const unpushed = hasRemote ? Number(await git(dir, ['rev-list', '--count', '--branches', '--not', '--remotes'])) || 0 : null;
  return {
    branch,
    lastCommit: date ? { date, message } : null,
    dirty: changes.length,
    remote: remote ? toWebUrl(remote) : null,
    workCommit: real,
    lastWork: await lastWork(real, dir, changedFiles),
    sync: { hasRemote, unpushed, dirtySince: await changeTime(dir, changedFiles) },
  };
}

export async function gitInfo(dir) {
  if (!dir || !existsSync(dir)) return null;
  const cached = gitCache.get(dir);
  if (cached && Date.now() - cached.at < GIT_TTL) return cached.value;
  let value = null;
  if ((await git(dir, ['rev-parse', '--is-inside-work-tree'])) === 'true') value = await readGitInfo(dir);
  gitCache.set(dir, { at: Date.now(), value });
  return value;
}
