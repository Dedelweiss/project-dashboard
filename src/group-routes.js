// Launch groups (the "groups" key of dashboard.config.json: a name and the projects to start together),
// and "stop everything the dashboard started".

import { loadConfig } from './config.js';
import { discover } from './discovery.js';
import { startProject, stopProject, runningIds } from './processes.js';
import { send, readBody } from './http.js';

const norm = s => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

// The projects a group names (by name or id), and the names that match nothing.
export function resolveGroup(names, projects) {
  const found = [], missing = [];
  for (const name of names ?? []) {
    const p = projects.find(x => x.id === name || norm(x.name) === norm(name));
    if (p) found.push(p); else missing.push(String(name));
  }
  return { found, missing };
}

async function groupsOf() {
  const cfg = await loadConfig(), projects = await discover(cfg);
  return Object.entries(cfg.groups).map(([name, names]) => ({ name, ...resolveGroup([names].flat(), projects) }));
}

// GET: [{ name, projects: [names], missing: [names] }].
export async function listGroups(res) {
  send(res, 200, (await groupsOf()).map(g => ({ name: g.name, projects: g.found.map(p => p.name), missing: g.missing })));
}

// POST { name }: starts the group's projects that can be started; reports the ones that could not.
export async function startGroup(req, res) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const { name } = JSON.parse(await readBody(req) || '{}');
  const group = (await groupsOf()).find(g => g.name === name);
  if (!group) return send(res, 404, { error: 'Groupe introuvable' });
  const started = [], failed = [...group.missing];
  for (const p of group.found) {
    try { startProject(p); started.push(p.name); } catch { failed.push(p.name); }
  }
  send(res, 200, { started, failed });
}

// POST: stops every project started from the dashboard (not the ones launched elsewhere).
export function stopAll(req, res) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const ids = runningIds();
  for (const id of ids) stopProject(id);
  send(res, 200, { stopped: ids.length });
}
