#!/usr/bin/env node
// Mini-dashboard local de projets.
// Scanne des dossiers à la recherche de project.yaml, affiche l'état git,
// vérifie les versions en ligne et lance/arrête les projets locaux.

import http from 'node:http';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import { readFile, readdir, copyFile, stat, mkdir, mkdtemp, writeFile, rename, rm } from 'node:fs/promises';
import { existsSync, realpathSync } from 'node:fs';
import { spawn, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = process.env.DASHBOARD_CONFIG || path.join(ROOT, 'dashboard.config.json');
const EXAMPLE_CONFIG = path.join(ROOT, 'dashboard.config.example.json');
const MANIFEST_NAMES = ['project.yaml', 'project.yml'];
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'target', 'vendor', '.next', '.nuxt', '.venv', 'venv', '__pycache__']);
const IS_WIN = process.platform === 'win32';
const LOG_LIMIT = 400;
const GIT_TTL = 20_000;
const ONLINE_TTL = 60_000;
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;

// ---------- Configuration ----------

function expandHome(p) {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(os.homedir(), p.slice(2));
  return path.resolve(p);
}

async function loadConfig() {
  if (!existsSync(CONFIG_PATH)) {
    await copyFile(EXAMPLE_CONFIG, CONFIG_PATH);
    console.log(`→ Config créée à partir de l'exemple : ${CONFIG_PATH} (à adapter)`);
  }
  const raw = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  return {
    port: raw.port ?? 4321,
    roots: (raw.roots ?? []).map(expandHome),
    scanDepth: raw.scanDepth ?? 2,
    editorScheme: raw.editorScheme ?? 'vscode',
    projects: raw.projects ?? [],
    chromePath: raw.chromePath ?? null,
    previews: raw.previews ?? true,
  };
}

// ---------- Lecture de project.yaml ----------
// Parseur volontairement minimal (zéro dépendance) pour le sous-ensemble de YAML utilisé :
//   clé: valeur | clé: [a, b] | clé:\n  - item | "chaînes entre guillemets" | # commentaires

function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) { if (c === quote) quote = null; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function parseScalar(raw) {
  const v = raw.trim();
  if (!v) return null;
  if (v.length > 1 && ((v[0] === '"' && v.at(-1) === '"') || (v[0] === "'" && v.at(-1) === "'"))) return v.slice(1, -1);
  if (v.startsWith('[')) {
    if (!v.endsWith(']')) throw new Error('liste [ ] non fermée');
    return v.slice(1, -1).split(',').map(parseScalar).filter(x => x !== null && x !== '');
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === 'true' || v === 'false') return v === 'true';
  return v;
}

function parseManifest(text) {
  const out = {};
  let listKey = null;
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = stripComment(raw).replace(/\s+$/, '');
    if (!line.trim()) return;
    const item = line.match(/^\s*-\s+(.*)$/);
    if (item) {
      if (!listKey) throw new Error(`ligne ${i + 1} : élément de liste sans clé`);
      out[listKey].push(parseScalar(item[1]));
      return;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:(?:\s+(.*))?$/);
    if (!kv) throw new Error(`ligne ${i + 1} : format non reconnu`);
    const [, key, value = ''] = kv;
    if (value.trim() === '') { out[key] = []; listKey = key; }
    else { out[key] = parseScalar(value); listKey = null; }
  });
  for (const k of Object.keys(out)) if (Array.isArray(out[k]) && !out[k].length) out[k] = null;
  return out;
}

// ---------- Découverte des projets ----------

async function findManifests(dir, depth) {
  for (const n of MANIFEST_NAMES) {
    const f = path.join(dir, n);
    if (existsSync(f)) return [f];
  }
  if (depth <= 0) return [];
  let entries;
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return []; }
  const subs = entries.filter(e => e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name));
  const nested = await Promise.all(subs.map(e => findManifests(path.join(dir, e.name), depth - 1)));
  return nested.flat();
}

const idOf = key => crypto.createHash('sha1').update(key).digest('hex').slice(0, 10);
const asList = v => (Array.isArray(v) ? v.map(String) : v ? [String(v)] : []);

function normalize(m, dir, source) {
  const name = m.name ?? (dir ? path.basename(dir) : 'Sans nom');
  return {
    id: idOf(dir ?? `cfg:${name}`),
    name,
    source,
    description: m.description ?? '',
    stage: String(m.stage ?? 'idée'),
    tags: asList(m.tags),
    stack: asList(m.stack),
    start: m.start ?? null,
    port: m.port ? Number(m.port) : null,
    localUrl: m.url ?? (m.port ? `http://localhost:${m.port}` : null),
    online: m.online ?? null,
    repo: m.repo ?? null,
    next: asList(m.next),
    preview: m.preview ?? null, // false = pas d'aperçu ; chaîne = image du projet à afficher
    dir: dir ?? null,
    error: null,
  };
}

async function discover(cfg) {
  const projects = [];
  const files = (await Promise.all(cfg.roots.map(r => findManifests(r, cfg.scanDepth)))).flat();
  for (const file of files) {
    const dir = path.dirname(file);
    try {
      const m = parseManifest(await readFile(file, 'utf8'));
      projects.push(normalize(m, dir, 'manifest'));
    } catch (e) {
      const p = normalize({}, dir, 'manifest');
      p.error = `project.yaml invalide : ${e.message.split('\n')[0]}`;
      projects.push(p);
    }
  }
  for (const m of cfg.projects) {
    projects.push(normalize(m, m.dir ? expandHome(m.dir) : null, 'config'));
  }
  return [...new Map(projects.map(p => [p.id, p])).values()];
}

// ---------- Git ----------

const gitCache = new Map();

function git(dir, args) {
  return new Promise(res =>
    execFile('git', args, { cwd: dir, timeout: 8000, windowsHide: true, maxBuffer: 64 * 1024 * 1024 }, (err, out) => res(err ? null : out.trim())),
  );
}

function toWebUrl(remote) {
  const ssh = remote.match(/^git@([^:]+):(.+?)(\.git)?$/);
  if (ssh) return `https://${ssh[1]}/${ssh[2]}`;
  return remote.replace(/\.git$/, '').replace(/^https?:\/\/[^@/]+@/, 'https://');
}

// Date de la plus ancienne modification non commitée (sur 200 fichiers au plus).
async function oldestChange(dir, list) {
  const files = (list ?? '').split('\0').filter(Boolean).slice(0, 200);
  let oldest = null;
  for (const f of files) {
    try {
      const t = (await stat(path.join(dir, f))).mtimeMs;
      if (oldest == null || t < oldest) oldest = t;
    } catch { /* supprimé */ }
  }
  return oldest ? new Date(oldest).toISOString() : null;
}

async function gitInfo(dir) {
  if (!dir || !existsSync(dir)) return null;
  const cached = gitCache.get(dir);
  if (cached && Date.now() - cached.at < GIT_TTL) return cached.value;
  let value = null;
  if ((await git(dir, ['rev-parse', '--is-inside-work-tree'])) === 'true') {
    const [branch, log, status, remote, remotes, changed] = await Promise.all([
      git(dir, ['rev-parse', '--abbrev-ref', 'HEAD']),
      git(dir, ['log', '-1', '--format=%cI%x1f%s']),
      git(dir, ['status', '--porcelain']),
      git(dir, ['remote', 'get-url', 'origin']),
      git(dir, ['remote']),
      git(dir, ['ls-files', '-m', '-o', '--exclude-standard', '-z']),
    ]);
    const [date, message] = (log ?? '').split('\x1f');
    const hasRemote = !!remotes;
    // Commits présents sur aucune branche distante, toutes branches locales confondues (sans fetch).
    const unpushed = hasRemote ? Number(await git(dir, ['rev-list', '--count', '--branches', '--not', '--remotes'])) || 0 : null;
    value = {
      branch,
      lastCommit: date ? { date, message } : null,
      dirty: status ? status.split('\n').filter(Boolean).length : 0,
      remote: remote ? toWebUrl(remote) : null,
      sync: { hasRemote, unpushed, dirtySince: await oldestChange(dir, changed) },
    };
  }
  gitCache.set(dir, { at: Date.now(), value });
  return value;
}

// ---------- Statistiques : stack, langages, activité ----------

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

// Ordre = priorité d'affichage (frameworks d'abord, outillage ensuite).
const NPM_STACK = [
  ['next', 'Next.js'], ['nuxt', 'Nuxt'], ['@sveltejs/kit', 'SvelteKit'], ['astro', 'Astro'], ['@angular/core', 'Angular'],
  ['react-native', 'React Native'], ['expo', 'Expo'], ['react', 'React'], ['vue', 'Vue'], ['svelte', 'Svelte'], ['solid-js', 'Solid'],
  ['electron', 'Electron'], ['@capacitor/core', 'Capacitor'], ['phaser', 'Phaser'], ['three', 'Three.js'], ['pixi.js', 'PixiJS'],
  ['express', 'Express'], ['fastify', 'Fastify'], ['hono', 'Hono'], ['@nestjs/core', 'NestJS'],
  ['@supabase/supabase-js', 'Supabase'], ['firebase', 'Firebase'], ['prisma', 'Prisma'], ['@prisma/client', 'Prisma'],
  ['drizzle-orm', 'Drizzle'], ['mongoose', 'MongoDB'], ['stripe', 'Stripe'], ['openai', 'OpenAI'], ['@anthropic-ai/sdk', 'Claude API'],
  ['tailwindcss', 'Tailwind'], ['zustand', 'Zustand'], ['@reduxjs/toolkit', 'Redux'], ['@tanstack/react-query', 'TanStack Query'],
  ['pdf-lib', 'pdf-lib'], ['pdfjs-dist', 'PDF.js'], ['vite', 'Vite'], ['vitest', 'Vitest'], ['jest', 'Jest'], ['@playwright/test', 'Playwright'],
];
const FILE_STACK = [
  ['Cargo.toml', 'Rust'], ['build.sbt', 'Scala'], ['pom.xml', 'Maven'], ['build.gradle', 'Gradle'], ['build.gradle.kts', 'Gradle'],
  ['go.mod', 'Go'], ['pubspec.yaml', 'Flutter'], ['Package.swift', 'Swift'], ['Gemfile', 'Ruby'], ['composer.json', 'PHP'],
  ['pyproject.toml', 'Python'], ['requirements.txt', 'Python'], ['project.godot', 'Godot'],
  ['Dockerfile', 'Docker'], ['docker-compose.yml', 'Docker'], ['compose.yaml', 'Docker'],
  ['vercel.json', 'Vercel'], ['.vercel', 'Vercel'], ['netlify.toml', 'Netlify'], ['supabase', 'Supabase'],
];
// Dossiers natifs générés par Expo / React Native / Flutter : bruit pour la stack et les langages.
const NATIVE_DIRS = new Set(['android', 'ios', 'windows', 'linux', 'macos']);
const MOBILE_STACKS = new Set(['Expo', 'React Native', 'Flutter', 'Capacitor']);
const MONOREPO_DIRS = new Set(['apps', 'packages']);

const PY_STACK = [['django', 'Django'], ['fastapi', 'FastAPI'], ['flask', 'Flask'], ['streamlit', 'Streamlit']];

async function subDirs(dir) {
  try {
    return (await readdir(dir, { withFileTypes: true }))
      .filter(e => e.isDirectory() && !e.name.startsWith('.') && !SKIP_DIRS.has(e.name) && !NATIVE_DIRS.has(e.name))
      .map(e => path.join(dir, e.name));
  } catch { return []; }
}

// Racine + sous-dossiers directs (frontend/, backend/…) + apps/* et packages/* des monorepos.
async function detectStack(dir, declared) {
  const found = new Set(declared);
  const children = await subDirs(dir);
  const nested = await Promise.all(children.filter(d => MONOREPO_DIRS.has(path.basename(d))).map(subDirs));
  const dirs = [dir, ...children, ...nested.flat()];
  const deps = new Set();
  for (const d of dirs) {
    try {
      const pkg = JSON.parse(await readFile(path.join(d, 'package.json'), 'utf8'));
      for (const k of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) deps.add(k);
    } catch { /* pas de package.json */ }
  }
  for (const [name, label] of NPM_STACK) if (deps.has(name)) found.add(label);
  for (const d of dirs) for (const [f, label] of FILE_STACK) if (existsSync(path.join(d, f))) found.add(label);
  const py = (await readFile(path.join(dir, 'requirements.txt'), 'utf8').catch(() => ''))
    + (await readFile(path.join(dir, 'pyproject.toml'), 'utf8').catch(() => ''));
  for (const [k, label] of PY_STACK) if (new RegExp(`\\b${k}\\b`, 'i').test(py)) found.add(label);
  return [...found];
}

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

async function countLanguages(dir, files) {
  const langs = {};
  const todo = files
    .filter(f => !SKIP_FILE.test(f.replace(/\\/g, '/')) && LANGS[path.extname(f).slice(1).toLowerCase()])
    .slice(0, MAX_FILES);
  let i = 0;
  await Promise.all(Array.from({ length: 24 }, async () => {
    while (i < todo.length) {
      const f = todo[i++];
      try {
        const full = path.join(dir, f);
        if ((await stat(full)).size > MAX_FILE_BYTES) continue;
        const buf = await readFile(full);
        if (buf.subarray(0, 8000).includes(0)) continue; // binaire
        let lines = 0, pos = -1;
        while ((pos = buf.indexOf(10, pos + 1)) !== -1) lines++;
        if (buf.length && buf[buf.length - 1] !== 10) lines++;
        const lang = LANGS[path.extname(f).slice(1).toLowerCase()];
        langs[lang] = (langs[lang] ?? 0) + lines;
      } catch { /* fichier supprimé entre-temps */ }
    }
  }));
  return langs;
}

// 12 fenêtres glissantes de 7 jours ; la dernière se termine maintenant.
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

const statsCache = new Map();

async function projectStats(p) {
  if (!p.dir || !existsSync(p.dir)) return { stack: p.stack, languages: {}, loc: 0, files: 0, activity: null };
  const isGit = (await git(p.dir, ['rev-parse', '--is-inside-work-tree'])) === 'true';
  const head = isGit ? await git(p.dir, ['rev-parse', 'HEAD']) : null;
  const dirty = isGit ? (await git(p.dir, ['status', '--porcelain']))?.length ?? 0 : 0;
  const signature = `${head}|${dirty}|${p.stack.join(',')}`;
  const cached = statsCache.get(p.dir);
  if (cached && cached.signature === signature && Date.now() - cached.at < STATS_TTL) return cached.value;

  const files = isGit
    ? (await git(p.dir, ['ls-files', '-z', '--cached', '--others', '--exclude-standard']) ?? '').split('\0').filter(Boolean)
    : await walk(p.dir);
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

// ---------- Statut en ligne ----------

const onlineCache = new Map();

async function checkOnline(url) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'project-dashboard' } });
    r.body?.cancel().catch(() => {});
    return { up: r.status < 500, code: r.status };
  } catch {
    return { up: false, code: null };
  }
}

// Renvoie la dernière valeur connue et rafraîchit en arrière-plan si elle est périmée.
function onlineStatus(url) {
  if (!url) return null;
  let entry = onlineCache.get(url);
  if (!entry) { entry = { at: 0, value: null, pending: false }; onlineCache.set(url, entry); }
  if (!entry.pending && Date.now() - entry.at > ONLINE_TTL) {
    entry.pending = true;
    checkOnline(url).then(v => { entry.value = v; entry.at = Date.now(); entry.pending = false; });
  }
  return entry.value;
}

// ---------- Processus locaux ----------

const procs = new Map();

function startProject(p) {
  if (!p.dir || !p.start) throw new Error('Ce projet n\'a pas de dossier local ou de commande "start".');
  if (!existsSync(p.dir)) throw new Error(`Dossier introuvable : ${p.dir}`);
  const current = procs.get(p.id);
  if (current?.running) return current;

  const child = spawn(p.start, {
    cwd: p.dir,
    shell: true,
    detached: !IS_WIN, // groupe de processus : permet de tuer aussi les enfants (vite, next…)
    windowsHide: true,
    env: { ...process.env, BROWSER: 'none', FORCE_COLOR: '0' },
  });
  const entry = { pid: child.pid, running: true, startedAt: Date.now(), exitCode: null, logs: [`$ ${p.start}`] };
  const push = buf => {
    for (const line of buf.toString().replace(ANSI, '').split(/\r?\n/)) {
      if (!line.trim()) continue;
      entry.logs.push(line);
      if (entry.logs.length > LOG_LIMIT) entry.logs.shift();
    }
  };
  child.stdout.on('data', push);
  child.stderr.on('data', push);
  child.on('error', err => { push(`Erreur : ${err.message}`); entry.running = false; });
  child.on('exit', (code, signal) => {
    entry.running = false;
    // Un arrêt demandé depuis le dashboard n'est pas un échec.
    entry.exitCode = entry.stopRequested ? null : code ?? signal;
    push(entry.stopRequested ? '— arrêté depuis le dashboard' : `— processus terminé (${code ?? signal})`);
  });
  procs.set(p.id, entry);
  return entry;
}

function killTree(entry, signal = 'SIGTERM') {
  if (IS_WIN) spawn('taskkill', ['/pid', String(entry.pid), '/T', '/F'], { windowsHide: true });
  else try { process.kill(-entry.pid, signal); } catch { /* déjà arrêté */ }
}

function stopProject(id) {
  const entry = procs.get(id);
  if (!entry?.running) return;
  entry.stopRequested = true;
  killTree(entry);
  if (!IS_WIN) setTimeout(() => entry.running && killTree(entry, 'SIGKILL'), 4000);
}

function stopAll() {
  for (const entry of procs.values()) if (entry.running) killTree(entry);
}
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { stopAll(); setTimeout(() => process.exit(0), 300); });
}

function probe(host, port) {
  return new Promise(res => {
    const s = net.connect({ host, port });
    const done = v => { s.destroy(); res(v); };
    s.setTimeout(400, () => done(false));
    s.once('connect', () => done(true));
    s.once('error', () => done(false));
  });
}

async function portOpen(port) {
  if (!port) return false;
  const results = await Promise.all([probe('127.0.0.1', port), probe('::1', port)]);
  return results.some(Boolean);
}

// ---------- Notes de reprise (.reprise.md dans le projet) ----------

const NOTES_FILE = '.reprise.md';
const NOTES_MAX = 50;

function parseNotes(text) {
  const parts = text.split(/^## (\d{4}-\d{2}-\d{2} \d{2}:\d{2})\s*$/m);
  const entries = [];
  for (let i = 1; i < parts.length; i += 2) {
    entries.push({ at: new Date(parts[i].replace(' ', 'T')).toISOString(), text: parts[i + 1].trim().replace(/^\\##/gm, '##') });
  }
  return entries;
}

async function readNotes(dir) {
  if (!dir) return [];
  try { return parseNotes(await readFile(path.join(dir, NOTES_FILE), 'utf8')); } catch { return []; }
}

const stamp = d => {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
};

async function addNote(dir, text) {
  const clean = String(text ?? '').trim().replace(/\r\n/g, '\n').replace(/^##/gm, '\\##');
  if (!clean) throw new Error('La note est vide.');
  const entries = (await readNotes(dir)).slice(0, NOTES_MAX - 1);
  const body = ['<!-- Notes de reprise (dashboard projets). La plus récente en haut. -->', '',
    `## ${stamp(new Date())}`, '', clean, '',
    ...entries.flatMap(e => [`## ${stamp(new Date(e.at))}`, '', e.text.replace(/^##/gm, '\\##'), '']),
  ].join('\n');
  const file = path.join(dir, NOTES_FILE), tmp = `${file}.tmp`;
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, file);
}

function readBody(req, limit = 20_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('Note trop longue (20 Ko max).')); req.destroy(); } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// ---------- Accès aux dossiers scannés ----------
// Lancé par launchd, Node peut se voir refuser ~/Documents par macOS (confidentialité) : on le signale.
async function rootsHealth(cfg) {
  return Promise.all(cfg.roots.map(async r => {
    try { await readdir(r); return { path: r, ok: true }; }
    catch (e) { return { path: r, ok: false, code: e.code, error: e.message }; }
  }));
}

// ---------- Aperçus (captures d'écran via le Chrome installé) ----------

const PREVIEW_DIR = path.join(ROOT, '.previews');
const PREVIEW_LOCAL_TTL = 6 * 3600_000;
const PREVIEW_RETRY = 10 * 60_000;
const CHROME_CANDIDATES = {
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  win32: [
    `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env['PROGRAMFILES(X86)']}\\Microsoft\\Edge\\Application\\msedge.exe`,
  ],
};

const previewMeta = new Map(); // id -> { at, source, url, mobile, error, failedAt }
const openSince = new Map();   // id -> date d'ouverture du port (laisser le serveur de dev démarrer)
const captureQueue = [];
let capturing = null;
let chromePath = null;

function findChrome(cfg) {
  const list = cfg.chromePath ? [cfg.chromePath] : CHROME_CANDIDATES[process.platform] ?? [];
  return list.find(p => p && existsSync(p)) ?? null;
}

async function loadPreviewMeta() {
  try {
    const m = JSON.parse(await readFile(path.join(PREVIEW_DIR, 'index.json'), 'utf8'));
    for (const [k, v] of Object.entries(m)) previewMeta.set(k, v);
  } catch { /* pas encore d'aperçus */ }
}
async function savePreviewMeta() {
  await mkdir(PREVIEW_DIR, { recursive: true });
  await writeFile(path.join(PREVIEW_DIR, 'index.json'), JSON.stringify(Object.fromEntries(previewMeta), null, 1));
}

const isMobile = p => (statsCache.get(p.dir)?.value?.stack ?? p.stack).some(t => MOBILE_STACKS.has(t));
// Les artifacts claude.ai demandent une connexion : la capture montrerait la page de login.
const capturableOnline = url => { try { return !/(^|\.)claude\.ai$/.test(new URL(url).hostname); } catch { return false; } };

function previewSource(p, portIsOpen) {
  if (p.preview === false || typeof p.preview === 'string') return null;
  if (portIsOpen && /^https?:\/\//.test(p.localUrl ?? '')) return { url: p.localUrl, source: 'local' };
  if (/^https?:\/\//.test(p.online ?? '') && capturableOnline(p.online)) return { url: p.online, source: 'en ligne' };
  return null;
}

// Capture via le protocole DevTools (le mode --screenshot de Chrome est peu fiable selon les versions).
async function cdpShot(wsUrl, url, w, h, mobile, out) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('connexion DevTools impossible')); });
  let seq = 0;
  const pending = new Map(), listeners = [];
  ws.onmessage = ev => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { res, rej } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? rej(new Error(msg.error.message)) : res(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const cmd = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  try {
    const { targetId } = await cmd('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cmd('Target.attachToTarget', { targetId, flatten: true });
    await cmd('Page.enable', {}, sessionId);
    await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }, sessionId);
    const loaded = new Promise(res => {
      listeners.push(m => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') res(); });
      setTimeout(res, 20_000); // serveur de dev lent : on capture quand même
    });
    const nav = await cmd('Page.navigate', { url }, sessionId);
    if (nav.errorText) throw new Error(`page inaccessible (${nav.errorText})`);
    await loaded;
    await new Promise(r => setTimeout(r, 1500)); // laisser le JS finir son rendu
    const { data } = await cmd('Page.captureScreenshot', { format: 'png' }, sessionId);
    const tmp = `${out}.tmp`;
    await writeFile(tmp, Buffer.from(data, 'base64'));
    await rename(tmp, out);
  } finally {
    try { ws.close(); } catch { /* déjà fermé */ }
  }
}

function capture(url, out, mobile) {
  return new Promise((resolve, reject) => {
    (async () => {
      await mkdir(PREVIEW_DIR, { recursive: true });
      const profile = await mkdtemp(path.join(os.tmpdir(), 'dash-chrome-'));
      const [w, h] = mobile ? [390, 844] : [1280, 800];
      const args = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
        '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync',
        '--disable-default-apps', '--metrics-recording-only', `--user-data-dir=${profile}`, '--remote-debugging-port=0', `--window-size=${w},${h}`];
      if (process.getuid?.() === 0) args.push('--no-sandbox'); // Chrome refuse le bac à sable en root (conteneurs)
      const child = spawn(chromePath, [...args, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
      let done = false, connected = false, err = '';
      const finish = e => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        try { child.kill('SIGKILL'); } catch { /* déjà arrêté */ }
        setTimeout(() => rm(profile, { recursive: true, force: true }).catch(() => {}), 1000);
        e ? reject(e) : resolve();
      };
      const timer = setTimeout(() => finish(new Error('délai dépassé (45 s)')), 45_000);
      child.on('error', finish);
      child.on('exit', () => finish(new Error('Chrome s\'est arrêté avant la capture')));
      child.stderr.on('data', d => {
        err += d;
        const m = err.match(/DevTools listening on (ws:\/\/\S+)/);
        if (!m || connected) return;
        connected = true;
        cdpShot(m[1], url, w, h, mobile, out).then(() => finish(), finish);
      });
    })().catch(reject);
  });
}

function requestCapture(p, src) {
  if (!chromePath || !src) return false;
  if (capturing === p.id || captureQueue.some(j => j.p.id === p.id)) return true;
  captureQueue.push({ p, ...src });
  runQueue();
  return true;
}

// Une seule capture à la fois : pas de rafale de Chrome.
async function runQueue() {
  if (capturing || !captureQueue.length) return;
  const { p, url, source } = captureQueue.shift();
  capturing = p.id;
  const mobile = isMobile(p);
  try {
    await capture(url, path.join(PREVIEW_DIR, `${p.id}.png`), mobile);
    previewMeta.set(p.id, { at: Date.now(), source, url, mobile });
  } catch (e) {
    previewMeta.set(p.id, { ...previewMeta.get(p.id), error: e.message, failedAt: Date.now() });
  }
  await savePreviewMeta().catch(() => {});
  capturing = null;
  runQueue();
}

// Capture automatique : à l'ouverture du port (après 5 s), ou une fois pour la version en ligne.
function autoPreview(cfg, p, portIsOpen) {
  if (!cfg.previews || !chromePath) return;
  if (portIsOpen) { if (!openSince.has(p.id)) openSince.set(p.id, Date.now()); } else openSince.delete(p.id);
  const meta = previewMeta.get(p.id);
  if (meta?.failedAt && Date.now() - meta.failedAt < PREVIEW_RETRY) return;
  if (portIsOpen && Date.now() - openSince.get(p.id) > 5000) {
    if (!meta?.at || meta.source !== 'local' || Date.now() - meta.at > PREVIEW_LOCAL_TTL) requestCapture(p, previewSource(p, true));
  } else if (!meta?.at) {
    requestCapture(p, previewSource(p, false));
  }
}

function previewState(p, portIsOpen) {
  const meta = previewMeta.get(p.id);
  if (typeof p.preview === 'string') return { at: 1, source: 'fichier', custom: true };
  return {
    at: meta?.at ?? null,
    source: meta?.source ?? null,
    mobile: meta?.mobile ?? isMobile(p),
    capturing: capturing === p.id || captureQueue.some(j => j.p.id === p.id),
    possible: !!chromePath && !!previewSource(p, portIsOpen),
    disabled: p.preview === false,
    error: meta?.failedAt && (!meta.at || meta.failedAt > meta.at) ? meta.error : null,
  };
}

// ---------- Arrêt d'un projet lancé hors du dashboard ----------

function run(cmd, args) {
  return new Promise(res => execFile(cmd, args, { timeout: 4000 }, (err, out) => res(err ? '' : out)));
}
const realDir = d => { try { return realpathSync(d); } catch { return d; } };

const within = (root, dir) => {
  const rel = path.relative(realDir(root), realDir(dir));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

// Qui écoute sur un port : [{ pid, cmd, cwd }], ou null si on ne peut pas le savoir (Windows, lsof absent).
const listenerCache = new Map();
async function portListeners(port) {
  if (IS_WIN) return null;
  const cached = listenerCache.get(port);
  if (cached && Date.now() - cached.at < 5000) return cached.value;
  const pids = [...new Set((await run('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'])).split('\n').map(Number).filter(Boolean))];
  let value = null;
  if (pids.length) {
    value = [];
    for (const pid of pids) {
      const lines = (await run('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fcn'])).split('\n');
      value.push({ pid, cmd: lines.find(l => l.startsWith('c'))?.slice(1) ?? '?', cwd: lines.find(l => l.startsWith('n'))?.slice(1) ?? null });
    }
  }
  listenerCache.set(port, { at: Date.now(), value });
  return value;
}

// 'project' : le port est tenu par un processus du dossier du projet ; 'other' : par un autre programme ;
// 'unknown' : impossible à dire (on suppose alors que c'est le projet, comme avant).
async function portOwner(p, open) {
  if (!open || !p.port) return { owner: null, users: [] };
  if (procs.get(p.id)?.running) return { owner: 'project', users: [] };
  const list = await portListeners(p.port);
  if (!list || !p.dir) return { owner: 'unknown', users: [] };
  if (list.some(l => l.cwd && within(p.dir, l.cwd))) return { owner: 'project', users: [] };
  return { owner: 'other', users: list.map(({ cmd, cwd, pid }) => ({ cmd, cwd, pid })) };
}

// N'arrête que les processus qui écoutent sur le port ET tournent dans le dossier du projet.
async function stopExternal(p) {
  if (IS_WIN) throw new Error('Arrêter un projet lancé hors du dashboard n\'est pas pris en charge sous Windows.');
  if (!p.port || !p.dir) throw new Error('Ce projet n\'a pas de port configuré.');
  listenerCache.delete(p.port);
  const list = await portListeners(p.port);
  if (!list) throw new Error(`Rien n'écoute sur le port ${p.port} (ou lsof est absent).`);
  const owned = list.filter(l => l.cwd && within(p.dir, l.cwd)).map(l => l.pid);
  if (!owned.length) throw new Error(`Le port ${p.port} est utilisé par un programme qui ne tourne pas dans le dossier du projet : arrêt refusé par sécurité.`);
  for (const pid of owned) try { process.kill(pid, 'SIGTERM'); } catch { /* déjà arrêté */ }
  setTimeout(() => { for (const pid of owned) try { process.kill(pid, 0); process.kill(pid, 'SIGKILL'); } catch { /* arrêté */ } }, 4000);
  listenerCache.delete(p.port);
}

// ---------- Serveur HTTP ----------

const config = await loadConfig();
chromePath = config.previews && typeof WebSocket !== 'undefined' ? findChrome(config) : null;
await loadPreviewMeta();
const ALLOWED_HOSTS = new Set([`localhost:${config.port}`, `127.0.0.1:${config.port}`, `[::1]:${config.port}`]);
let known = [];

async function findProject(id) {
  return known.find(p => p.id === id) ?? (known = await discover(await loadConfig())).find(p => p.id === id);
}

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

const server = http.createServer(async (req, res) => {
  try {
    // Protection contre le DNS rebinding : seul l'accès via localhost est accepté.
    if (!ALLOWED_HOSTS.has(req.headers.host)) return send(res, 403, { error: 'Hôte refusé' });
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/') {
      return send(res, 200, await readFile(path.join(ROOT, 'public', 'index.html')), 'text/html; charset=utf-8');
    }

    if (req.method === 'GET' && url.pathname === '/api/projects') {
      const cfg = await loadConfig();
      known = await discover(cfg);
      const list = await Promise.all(known.map(async p => ({
        ...p,
        git: await gitInfo(p.dir),
        note: (await readNotes(p.dir))[0] ?? null,
        editorUrl: p.dir ? `${cfg.editorScheme}://file/${encodeURI(p.dir.replace(/\\/g, '/').replace(/^\//, ''))}` : null,
      })));
      return send(res, 200, list);
    }

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return send(res, 200, { roots: await rootsHealth(await loadConfig()), previews: !!chromePath, node: process.version });
    }

    const nt = url.pathname.match(/^\/api\/projects\/([a-f0-9]{10})\/notes$/);
    if (nt) {
      const p = await findProject(nt[1]);
      if (!p) return send(res, 404, { error: 'Projet introuvable' });
      if (!p.dir) return send(res, 409, { error: 'Ce projet n\'a pas de dossier local.' });
      if (req.method === 'GET') return send(res, 200, { entries: await readNotes(p.dir) });
      if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée' });
      if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
      const { text } = JSON.parse(await readBody(req) || '{}');
      await addNote(p.dir, text);
      return send(res, 200, { entries: await readNotes(p.dir) });
    }

    if (req.method === 'GET' && url.pathname === '/api/stats') {
      if (!known.length) known = await discover(await loadConfig());
      const out = {};
      await Promise.all(known.map(async p => { out[p.id] = await projectStats(p); }));
      return send(res, 200, out);
    }

    if (req.method === 'GET' && url.pathname === '/api/status') {
      const out = {};
      await Promise.all(known.map(async p => {
        const e = procs.get(p.id);
        const open = await portOpen(p.port);
        const { owner, users } = await portOwner(p, open);
        const mine = open && owner !== 'other'; // ne pas confondre avec un autre programme sur le même port
        autoPreview(config, p, mine);
        out[p.id] = {
          preview: previewState(p, mine),
          portOwner: owner,
          portUsers: users,
          managed: !!e?.running,
          startedAt: e?.running ? e.startedAt : null,
          exitCode: e && !e.running ? e.exitCode : null,
          portOpen: open,
          online: onlineStatus(p.online),
        };
      }));
      return send(res, 200, out);
    }

    const pv = url.pathname.match(/^\/api\/projects\/([a-f0-9]{10})\/preview\.png$/);
    if (pv && req.method === 'GET') {
      const p = await findProject(pv[1]);
      if (!p) return send(res, 404, { error: 'Projet introuvable' });
      let file = path.join(PREVIEW_DIR, `${p.id}.png`);
      if (typeof p.preview === 'string' && p.dir) {
        file = path.resolve(p.dir, p.preview);
        const rel = path.relative(p.dir, file);
        if (rel.startsWith('..') || path.isAbsolute(rel)) return send(res, 403, { error: 'Chemin refusé' });
      }
      if (!existsSync(file)) return send(res, 404, { error: 'Pas d\'aperçu' });
      const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }[path.extname(file).toLowerCase()];
      if (!type) return send(res, 415, { error: 'Format d\'image non pris en charge' });
      return send(res, 200, await readFile(file), type);
    }

    const m = url.pathname.match(/^\/api\/projects\/([a-f0-9]{10})\/(start|stop|logs|preview)$/);
    if (m) {
      const [, id, action] = m;
      const p = await findProject(id);
      if (!p) return send(res, 404, { error: 'Projet introuvable' });
      if (action === 'logs' && req.method === 'GET') {
        const e = procs.get(id);
        return send(res, 200, { logs: e?.logs ?? [], running: !!e?.running });
      }
      if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée' });
      // Un site tiers ne peut pas envoyer cet en-tête sans pré-vérification CORS (refusée ici).
      if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
      if (action === 'start') startProject(p);
      else if (action === 'preview') {
        if (!chromePath) return send(res, 409, { error: 'Aucun Chrome trouvé pour les aperçus (voir chromePath dans la config).' });
        const open = await portOpen(p.port);
        const src = previewSource(p, open && (await portOwner(p, open)).owner !== 'other');
        if (!src) return send(res, 409, { error: 'Lancez le projet (ou ajoutez une URL en ligne) pour capturer un aperçu.' });
        const meta = previewMeta.get(p.id);
        if (meta) delete meta.failedAt;
        requestCapture(p, src);
      } else if (procs.get(id)?.running) stopProject(id);
      else await stopExternal(p);
      return send(res, 200, { ok: true });
    }

    send(res, 404, { error: 'Introuvable' });
  } catch (err) {
    send(res, 500, { error: err.message });
  }
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Le port ${config.port} est déjà utilisé : le dashboard tourne sans doute déjà (http://localhost:${config.port}).`);
    process.exit(0); // sortie « normale » : launchd ne relance pas en boucle
  }
  throw e;
});

server.listen(config.port, '127.0.0.1', () => {
  console.log(`Dashboard projets : http://localhost:${config.port}`);
  console.log(`Dossiers scannés : ${config.roots.join(', ') || '(aucun — voir dashboard.config.json)'}`);
  console.log(`Aperçus : ${chromePath ? `via ${chromePath}`
    : typeof WebSocket === 'undefined' ? `désactivés (Node 22 ou plus requis, vous avez ${process.version})` : 'désactivés (aucun Chrome trouvé)'}`);
});
