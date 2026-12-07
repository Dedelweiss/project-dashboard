// Local projects started from the dashboard: start, stop, logs, open ports.

import net from 'node:net';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { notify } from './notify.js';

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
  // start and port are kept to notice when project.yaml changes while the project runs.
  const entry = { pid: child.pid, running: true, startedAt: Date.now(), exitCode: null, start: p.start, port: p.port, logs: [`$ ${p.start}`] };
  const push = logPusher(entry);
  child.stdout.on('data', push);
  child.stderr.on('data', push);
  child.on('error', err => { push(`Erreur : ${err.message}`); entry.running = false; });
  child.on('exit', (code, signal) => {
    entry.running = false;
    // A stop requested from the dashboard is not a failure.
    entry.exitCode = entry.stopRequested ? null : code ?? signal;
    push(entry.stopRequested ? '— arrêté depuis le dashboard' : `— processus terminé (${code ?? signal})`);
    // Stopped on its own with an error (not by the dashboard, nor while it shuts down): tell the user.
    if (!entry.stopRequested && !shuttingDown && code !== 0) notify(`${p.name} s’est arrêté`, `Code ${code ?? signal} · ${entry.logs.at(-2) ?? 'voir les logs dans le dashboard'}`);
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

// Launched with another command or port than the current project.yaml says.
export const isStale = p => { const e = procs.get(p.id); return !!(e?.running && (e.start !== p.start || e.port !== p.port)); };

// Stops, waits for the exit (6 s at most), then starts with the current settings.
export async function restartProject(p) {
  const entry = procs.get(p.id);
  stopProject(p.id);
  for (let i = 0; entry?.running && i < 60; i++) await new Promise(r => setTimeout(r, 100));
  if (entry?.running) throw new Error('Le projet ne s’est pas arrêté : réessayez.');
  return startProject(p);
}

export const runningIds = () => [...procs].filter(([, e]) => e.running).map(([id]) => id);

function stopAll() {
  for (const entry of procs.values()) if (entry.running) killTree(entry);
}

// beforeStop(ids) receives the running projects, so that they can be started again after a restart.
let beforeStop = () => {};
let shuttingDown = false;

// Stops the started projects, then exits. A non-zero code asks launchd to start the dashboard again.
export function shutdown(code = 0) {
  shuttingDown = true;
  beforeStop(runningIds());
  stopAll();
  setTimeout(() => process.exit(code), 300);
}

export function installShutdownHandlers(onStop = () => {}) {
  beforeStop = onStop;
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => shutdown(0));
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
