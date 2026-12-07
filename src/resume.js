// Projects started from the dashboard survive a restart of the dashboard: the running list is saved on
// shutdown and started again at launch, only if the restart is quick (not the next morning after a reboot).

import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { CONFIG_PATH } from './config.js';
import { discover } from './discovery.js';
import { startProject, portOpen } from './processes.js';

const FILE = path.join(path.dirname(CONFIG_PATH), '.running.json');
export const RESUME_WINDOW = 2 * 60_000;

// Synchronous: called from the signal handler, right before the process exits.
export function saveRunning(ids) {
  try { writeFileSync(FILE, JSON.stringify({ at: Date.now(), ids })); } catch { /* read-only folder: nothing to resume */ }
}

async function readRunning() {
  try { return JSON.parse(await readFile(FILE, 'utf8')); } catch { return null; } finally { await rm(FILE, { force: true }); }
}

// The previous instance stops its projects just before exiting: give their port a few seconds to close.
async function portFreed(port, tries = 25) {
  for (let i = 0; port && i < tries; i++) {
    if (!(await portOpen(port))) return true;
    await new Promise(r => setTimeout(r, 200));
  }
  return !port || !(await portOpen(port));
}

// Starts again the projects that ran before a recent restart. Returns their names.
export async function resumeProjects(cfg, now = Date.now()) {
  const saved = await readRunning();
  if (!saved?.ids?.length || now - saved.at > RESUME_WINDOW) return [];
  const projects = (await discover(cfg)).filter(p => saved.ids.includes(p.id) && p.dir && p.start);
  const started = [];
  for (const p of projects) {
    if (!(await portFreed(p.port))) continue; // still taken: running elsewhere, leave it alone
    try { startProject(p); started.push(p.name); } catch { /* folder gone or command removed */ }
  }
  return started;
}
