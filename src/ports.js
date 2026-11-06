// Who holds a project's port, and stopping a project started outside the dashboard.

import path from 'node:path';
import { realpathSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { IS_WIN, procs } from './processes.js';

function run(cmd, args) {
  return new Promise(res => execFile(cmd, args, { timeout: 4000 }, (err, out) => res(err ? '' : out)));
}
const realDir = d => { try { return realpathSync(d); } catch { return d; } };

const within = (root, dir) => {
  const rel = path.relative(realDir(root), realDir(dir));
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

// Who listens on a port: [{ pid, cmd, cwd }], or null when it cannot be known (Windows, no lsof).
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

// 'project': the port is held by a process in the project folder; 'other': by another program;
// 'unknown': cannot tell (then we assume it is the project, as before).
export async function portOwner(p, open) {
  if (!open || !p.port) return { owner: null, users: [] };
  if (procs.get(p.id)?.running) return { owner: 'project', users: [] };
  const list = await portListeners(p.port);
  if (!list || !p.dir) return { owner: 'unknown', users: [] };
  if (list.some(l => l.cwd && within(p.dir, l.cwd))) return { owner: 'project', users: [] };
  return { owner: 'other', users: list.map(({ cmd, cwd, pid }) => ({ cmd, cwd, pid })) };
}

// Only stops processes that listen on the port AND run inside the project folder.
export async function stopExternal(p) {
  if (IS_WIN) throw new Error('Arrêter un projet lancé hors du dashboard n\'est pas pris en charge sous Windows.');
  if (!p.port || !p.dir) throw new Error('Ce projet n\'a pas de port configuré.');
  listenerCache.delete(p.port);
  const list = await portListeners(p.port);
  if (!list) throw new Error(`Rien n'écoute sur le port ${p.port} (ou lsof est absent).`);
  const owned = list.filter(l => l.cwd && within(p.dir, l.cwd)).map(l => l.pid);
  if (!owned.length) throw new Error(`Le port ${p.port} est utilisé par un programme qui ne tourne pas dans le dossier du projet : arrêt refusé par sécurité.`);
  for (const pid of owned) try { process.kill(pid, 'SIGTERM'); } catch { /* already stopped */ }
  setTimeout(() => { for (const pid of owned) try { process.kill(pid, 0); process.kill(pid, 'SIGKILL'); } catch { /* stopped */ } }, 4000);
  listenerCache.delete(p.port);
}
