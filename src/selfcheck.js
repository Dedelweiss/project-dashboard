// Self-check: can the dashboard still read its own files? macOS can withdraw a background Node's access
// to ~/Documents while it runs: every request then fails although the port still answers.

import os from 'node:os';
import path from 'node:path';
import { open } from 'node:fs/promises';
import { statSync, writeFileSync } from 'node:fs';
import { ROOT } from './config.js';

const OWN_FILES = [path.join(ROOT, 'public', 'index.html'), path.join(ROOT, 'server.js')];
const LAUNCHD_LABEL = 'local.project-dashboard'; // same label as tools/agent.js
const STAMP = path.join(os.tmpdir(), 'project-dashboard-autorestart');
const AUTO_RESTART_GAP = 30 * 60_000;

export const DENIED = new Set(['EPERM', 'EACCES']);

// Started by launchd (npm run agent:install): exiting with an error gets the dashboard started again.
export const supervised = () => process.env.XPC_SERVICE_NAME === LAUNCHD_LABEL;

// { ok: true } or { ok: false, code, path } for the first own file that cannot be opened.
export async function selfCheck(files = OWN_FILES) {
  for (const file of files) {
    try { await (await open(file, 'r')).close(); }
    catch (e) { return { ok: false, code: e.code, path: file }; }
  }
  return { ok: true };
}

// Calls onBroken(result) once, after `limit` failed checks in a row.
export function startWatchdog({ onBroken, every = 60_000, limit = 3, check = selfCheck }) {
  let failures = 0;
  const timer = setInterval(async () => {
    const r = await check();
    failures = r.ok ? 0 : failures + 1;
    if (failures === limit) onBroken(r);
  }, every);
  timer.unref();
  return timer;
}

// True at most once per 30 min, so that a restart that does not help is not repeated in a loop.
export function mayAutoRestart(now = Date.now(), stamp = STAMP) {
  try { if (now - statSync(stamp).mtimeMs < AUTO_RESTART_GAP) return false; } catch { /* never restarted */ }
  try { writeFileSync(stamp, String(now)); } catch { return false; }
  return true;
}
