// Restart of the dashboard and of a project: running projects come back, changed settings are noticed.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-resume-'));
process.env.DASHBOARD_CONFIG = path.join(dir, 'dashboard.config.json'); // .running.json lands beside it
const { saveRunning, resumeProjects, RESUME_WINDOW } = await import('../src/resume.js');
const { procs, stopProject, restartProject, isStale } = await import('../src/processes.js');
const { discover } = await import('../src/discovery.js');

await mkdir(path.join(dir, 'roots/app'), { recursive: true });
await writeFile(path.join(dir, 'roots/app/project.yaml'), 'name: App\nstart: sleep 30\n');
const cfg = { roots: [path.join(dir, 'roots')], scanDepth: 2, projects: [] };
const [app] = await discover(cfg);

test('a quick restart starts the running projects again, once', async () => {
  saveRunning([app.id]);
  assert.deepEqual(await resumeProjects(cfg), ['App']);
  assert.ok(procs.get(app.id).running);
  assert.ok(!existsSync(path.join(dir, '.running.json')));
  assert.deepEqual(await resumeProjects(cfg), []);
});

test('a restart long after (reboot the next day) does not', async () => {
  saveRunning([app.id]);
  assert.deepEqual(await resumeProjects(cfg, Date.now() + RESUME_WINDOW + 1000), []);
});

test('changed settings are noticed and applied by a restart', async () => {
  const changed = { ...app, start: 'sleep 31' };
  assert.equal(isStale(app), false);
  assert.equal(isStale(changed), true);
  const entry = await restartProject(changed);
  assert.equal(entry.start, 'sleep 31');
  assert.equal(isStale(changed), false);
});

test.after(async () => {
  stopProject(app.id);
  await rm(dir, { recursive: true, force: true });
});
