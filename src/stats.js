// Project statistics: stack, lines of code per language, commit activity.

import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { SKIP_DIRS } from './discovery.js';
import { git } from './git.js';
import { detectStack, NATIVE_DIRS, MOBILE_STACKS } from './stack.js';

const STATS_TTL = 10 * 60_000;
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 1024 * 1024;
const DAY = 864e5;

const LANGS = {
  ts: 'TypeScript', tsx: 'TypeScript', mts: 'TypeScript', cts: 'TypeScript',
  js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  css: 'CSS', scss: 'CSS', sass: 'CSS', less: 'CSS', html: 'HTML', htm: 'HTML',
  vue: 'Vue', svelte: 'Svelte', astro: 'Astro', py: 'Python', rs: 'Rust', scala: 'Scala', sc: 'Scala',
  java: 'Java', kt: 'Kotlin', kts: 'Kotlin', go: 'Go', dart: 'Dart', swift: 'Swift', rb: 'Ruby', php: 'PHP',
  c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++', cs: 'C#', sql: 'SQL', sh: 'Shell', bash: 'Shell', zsh: 'Shell',
  lua: 'Lua', gd: 'GDScript',
};
const SKIP_FILE = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$|\.min\.(js|css)$|\.d\.ts$/;

export const statsCache = new Map();

async function walk(dir, base = dir, out = []) {
  if (out.length >= MAX_FILES) return out;
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name.startsWith('.') || SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walk(full, base, out);
    else if (e.isFile()) out.push(path.relative(base, full));
  }
  return out;
}

const langOf = f => LANGS[path.extname(f).slice(1).toLowerCase()];

// Line count of a text file, or null if it is too big or binary.
async function countLines(full) {
  if ((await stat(full)).size > MAX_FILE_BYTES) return null;
  const buf = await readFile(full);
  if (buf.subarray(0, 8000).includes(0)) return null; // binary
  let lines = 0, pos = -1;
  while ((pos = buf.indexOf(10, pos + 1)) !== -1) lines++;
  if (buf.length && buf[buf.length - 1] !== 10) lines++;
  return lines;
}

async function countLanguages(dir, files) {
  const langs = {};
  const todo = files.filter(f => !SKIP_FILE.test(f.replace(/\\/g, '/')) && langOf(f)).slice(0, MAX_FILES);
  let i = 0;
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (i < todo.length) {
      const f = todo[i++];
      try {
        const lines = await countLines(path.join(dir, f));
        if (lines == null) continue;
        langs[langOf(f)] = (langs[langOf(f)] ?? 0) + lines;
      } catch { /* file deleted in the meantime */ }
    }
  }));
  return langs;
}

// 12 sliding 7-day windows; the last one ends now.
async function activity(dir) {
  const [count, roots, recent] = await Promise.all([
    git(dir, ['rev-list', '--count', 'HEAD']),
    git(dir, ['log', '--max-parents=0', '--format=%cI']),
    git(dir, ['log', '--since=12 weeks ago', '--format=%cI']),
  ]);
  const now = Date.now();
  const dates = (recent ?? '').split('\n').filter(Boolean).map(d => new Date(d).getTime());
  const weeks = Array(12).fill(0);
  for (const t of dates) {
    const w = Math.floor((now - t) / (7 * DAY));
    if (w >= 0 && w < 12) weeks[11 - w]++;
  }
  return {
    total: Number(count) || 0,
    first: roots ? roots.split('\n').pop() : null,
    last30: dates.filter(t => now - t < 30 * DAY).length,
    weeks,
  };
}

async function listFiles(dir, isGit) {
  if (!isGit) return walk(dir);
  return (await git(dir, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']) ?? '').split('\0').filter(Boolean);
}

export async function projectStats(p) {
  if (!p.dir || !existsSync(p.dir)) return { stack: p.stack, languages: {}, loc: 0, files: 0, activity: null };
  const isGit = (await git(p.dir, ['rev-parse', '--is-inside-work-tree'])) === 'true';
  const head = isGit ? await git(p.dir, ['rev-parse', 'HEAD']) : null;
  const dirty = isGit ? (await git(p.dir, ['status', '--porcelain']))?.length ?? 0 : 0;
  const signature = `${head}|${dirty}|${p.stack.join(',')}`;
  const cached = statsCache.get(p.dir);
  if (cached && cached.signature === signature && Date.now() - cached.at < STATS_TTL) return cached.value;

  const files = await listFiles(p.dir, isGit);
  const stack = await detectStack(p.dir, p.stack);
  const mobile = stack.some(t => MOBILE_STACKS.has(t));
  const codeFiles = mobile ? files.filter(f => !f.split(/[\\/]/).some(seg => NATIVE_DIRS.has(seg))) : files;
  const [languages, act] = await Promise.all([
    countLanguages(p.dir, codeFiles),
    isGit && head ? activity(p.dir) : null,
  ]);
  const value = { stack, languages, loc: Object.values(languages).reduce((a, b) => a + b, 0), files: files.length, activity: act };
  statsCache.set(p.dir, { at: Date.now(), signature, value });
  return value;
}
