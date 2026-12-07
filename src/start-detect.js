// Guesses how to start a project folder and on which port, to pre-fill the "add" form.
// Only reads files: nothing is run. A wrong guess is fixed in the form.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

// Default port of common dev servers, by package.json dependency.
const NODE_PORTS = [['next', 3000], ['astro', 4321], ['vite', 5173], ['@sveltejs/kit', 5173], ['react-scripts', 3000], ['nuxt', 3000]];
const PYTHON_ENTRIES = ['app/server.py', 'server.py', 'app.py', 'main.py', 'app/main.py'];
const MAKE_TARGETS = ['dev', 'run', 'serve', 'start'];

const readText = file => readFile(file, 'utf8').catch(() => null);

// A port written in a command or in the code: --port 8770, -p 3000, PORT=5173, listen(8080),
// else the last number of the first line that talks about a port ("… else 8765").
export function portInText(text) {
  if (!text) return null;
  const explicit = text.match(/(?:--port[ =]|-p\s+|\bPORT\s*=\s*|\.listen\(\s*)(\d{4,5})\b/);
  if (explicit) return Number(explicit[1]);
  const line = text.split('\n').find(l => /port/i.test(l) && /\b[1-9]\d{3,4}\b/.test(l));
  const last = line?.match(/\b[1-9]\d{3,4}\b/g)?.at(-1);
  return last ? Number(last) : null;
}

function fromPackage(pkg) {
  const script = ['dev', 'start'].find(s => pkg.scripts?.[s]);
  if (!script) return null;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const port = portInText(pkg.scripts[script]) ?? NODE_PORTS.find(([d]) => deps[d])?.[1] ?? null;
  return { start: `npm run ${script}`, port };
}

async function fromPython(dir) {
  const python = existsSync(path.join(dir, '.venv/bin/python')) ? '.venv/bin/python' : 'python3';
  if (existsSync(path.join(dir, 'manage.py'))) return { start: `${python} manage.py runserver`, port: 8000 };
  const entry = PYTHON_ENTRIES.find(f => existsSync(path.join(dir, f)));
  return entry ? { start: `${python} ${entry}`, port: portInText(await readText(path.join(dir, entry))) } : null;
}

async function fromMakefile(dir) {
  const text = await readText(path.join(dir, 'Makefile'));
  const target = text && MAKE_TARGETS.find(t => new RegExp(`^${t}:`, 'm').test(text));
  return target ? { start: `make ${target}`, port: null } : null;
}

// { start, port } — empty start and null port when nothing is recognised.
export async function detectStart(dir, pkg = {}) {
  return fromPackage(pkg)
    ?? await fromPython(dir)
    ?? await fromMakefile(dir)
    ?? (existsSync(path.join(dir, 'Cargo.toml')) ? { start: 'cargo run', port: null } : null)
    ?? { start: '', port: null };
}

// The port itself when free, else the next one that no project declares and nothing listens on.
export async function freePort(port, declared, isOpen) {
  if (!port) return null;
  for (let p = port; p < port + 50 && p < 65536; p++) {
    if (!declared.has(p) && !(await isOpen(p))) return p;
  }
  return port;
}
