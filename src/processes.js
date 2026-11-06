// Local projects started from the dashboard: start, stop, logs, open ports.

import net from 'node:net';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';

export const IS_WIN = process.platform === 'win32';
const LOG_LIMIT = 400;
const ANSI = /\x1b\[[0-9;?]*[A-Za-z]/g;

export const procs = new Map();

function logPusher(entry) {
  return buf => {
    for (const line of buf.toString().replace(ANSI, '').split(/\r?\n/)) {
      if (!line.trim()) continue;
      entry.logs.push(line);
      if (entry.logs.length > LOG_LIMIT) entry.logs.shift();
    }
  };
}

export function startProject(p) {
  if (!p.dir || !p.start) throw new Error('Ce projet n\'a pas de dossier local ou de commande "start".');
  if (!existsSync(p.dir)) throw new Error(`Dossier introuvable : ${p.dir}`);
  const current = procs.get(p.id);
  if (current?.running) return current;

  const child = spawn(p.start, {
    cwd: p.dir,
    shell: true,
    detached: !IS_WIN, // process group: lets us kill the children too (vite, next…)
    windowsHide: true,
    env: { ...process.env, BROWSER: 'none', FORCE_COLOR: '0' },
  });
  const entry = { pid: child.pid, running: true, startedAt: Date.now(), exitCode: null, logs: [`$ ${p.start}`] };
  const push = logPusher(entry);
  child.stdout.on('data', push);
  child.stderr.on('data', push);
  child.on('error', err => { push(`Erreur : ${err.message}`); entry.running = false; });
  child.on('exit', (code, signal) => {
    entry.running = false;
    // A stop requested from the dashboard is not a failure.
    entry.exitCode = entry.stopRequested ? null : code ?? signal;
    push(entry.stopRequested ? '— arrêté depuis le dashboard' : `— processus terminé (${code ?? signal})`);
  });
  procs.set(p.id, entry);
  return entry;
}

function killTree(entry, signal = 'SIGTERM') {
  if (IS_WIN) spawn('taskkill', ['/pid', String(entry.pid), '/T', '/F'], { windowsHide: true });
  else try { process.kill(-entry.pid, signal); } catch { /* already stopped */ }
}

export function stopProject(id) {
  const entry = procs.get(id);
  if (!entry?.running) return;
  entry.stopRequested = true;
  killTree(entry);
  if (!IS_WIN) setTimeout(() => entry.running && killTree(entry, 'SIGKILL'), 4000);
}

function stopAll() {
  for (const entry of procs.values()) if (entry.running) killTree(entry);
}

export function installShutdownHandlers() {
  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, () => { stopAll(); setTimeout(() => process.exit(0), 300); });
  }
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

export async function portOpen(port) {
  if (!port) return false;
  const results = await Promise.all([probe('127.0.0.1', port), probe('::1', port)]);
  return results.some(Boolean);
}
