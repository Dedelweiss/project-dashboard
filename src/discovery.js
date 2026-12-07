// Project discovery: project.yaml files under the configured roots, plus projects listed in the config.

import path from 'node:path';
import crypto from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { expandHome } from './config.js';
import { parseManifest } from './manifest.js';

export const MANIFEST_NAMES = ['project.yaml', 'project.yml'];
export const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'out', 'target', 'vendor', '.next', '.nuxt', '.venv', 'venv', '__pycache__']);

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

export const idOf = key => crypto.createHash('sha1').update(key).digest('hex').slice(0, 10);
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
    category: m.category ? String(m.category) : null,
    stack: asList(m.stack),
    start: m.start ?? null,
    port: m.port ? Number(m.port) : null,
    localUrl: m.url ?? (m.port ? `http://localhost:${m.port}` : null),
    online: m.online ?? null,
    repo: m.repo ?? null,
    netlify: m.netlify ?? null, // Netlify site name or ID, when the online URL does not tell
    vercel: m.vercel ?? null,   // Vercel project name or ID, idem
    next: asList(m.next),
    constellation: m.constellation ? String(m.constellation) : null, // figure drawn in the page's sky
    backup: m.backup === 'local' ? 'local' : null, // 'local' = no remote on purpose, not an alert
    preview: m.preview ?? null, // false = no preview; string = project image to show
    dir: dir ?? null,
    error: null,
  };
}

export async function discover(cfg) {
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
