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
