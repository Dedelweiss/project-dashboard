// Git state: the dashboard's own untracked project.yaml is not a change to save.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { gitInfo } from '../src/git.js';

test('untracked project.yaml is ignored, other changes and a tracked manifest count', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-git-'));
  const g = (...a) => execFileSync('git', a, { cwd: dir });
  g('init', '-q'); g('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', 'init');
  await writeFile(path.join(dir, 'project.yaml'), 'name: x\n');
  assert.equal((await gitInfo(dir)).dirty, 0);
  assert.equal((await gitInfo(dir)).sync.dirtySince, null);
  const dir2 = await mkdtemp(path.join(os.tmpdir(), 'dash-git-'));
  execFileSync('git', ['init', '-q'], { cwd: dir2 });
  await writeFile(path.join(dir2, 'project.yaml'), 'name: x\n');
  await writeFile(path.join(dir2, 'app.js'), '1\n');
  const info = await gitInfo(dir2);
  assert.equal(info.dirty, 1);
  assert.ok(info.sync.dirtySince);
  await rm(dir, { recursive: true }); await rm(dir2, { recursive: true });
});

test('last real work leaves docs commits and doc files out', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-git-'));
  const commit = (msg, date) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-q', '--allow-empty', '-m', msg],
    { cwd: dir, env: { ...process.env, GIT_COMMITTER_DATE: date, GIT_AUTHOR_DATE: date } });
  execFileSync('git', ['init', '-q'], { cwd: dir });
  commit('Real work', '2026-01-10T12:00:00Z');
  commit('Docs: standard pages', '2026-03-01T12:00:00Z');
  await writeFile(path.join(dir, 'README.md'), 'docs\n');
  const info = await gitInfo(dir);
  assert.equal(info.lastCommit.message, 'Docs: standard pages');
  assert.equal(new Date(info.lastWork).toISOString(), '2026-01-10T12:00:00.000Z');
  await writeFile(path.join(dir, 'app.js'), '1\n');
  const later = await gitInfo(dir + '/'); // another cache key
  assert.ok(Date.now() - new Date(later.lastWork).getTime() < 60_000, 'an edited code file is work');
  await rm(dir, { recursive: true });
});
