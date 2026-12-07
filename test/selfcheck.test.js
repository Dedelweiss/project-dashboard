// Self-check of the dashboard: unreadable own files are reported, and the watchdog fires once.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, writeFile, chmod } from 'node:fs/promises';
import { selfCheck, startWatchdog, mayAutoRestart } from '../src/selfcheck.js';
import { brokenPage } from '../src/broken-page.js';

const tmp = () => mkdtemp(path.join(os.tmpdir(), 'dash-self-'));

test('self-check names the first own file that cannot be opened', async () => {
  const dir = await tmp(), ok = path.join(dir, 'ok'), locked = path.join(dir, 'locked');
  await writeFile(ok, 'x'); await writeFile(locked, 'x'); await chmod(locked, 0o000);
  assert.deepEqual(await selfCheck([ok]), { ok: true });
  assert.deepEqual(await selfCheck([ok, locked]), { ok: false, code: 'EACCES', path: locked });
});

test('the watchdog fires once after the failures in a row, not on a lone failure', async () => {
  const results = [false, true, false, false, false, false], seen = [];
  const timer = startWatchdog({ every: 2, limit: 3, onBroken: r => seen.push(r), check: async () => ({ ok: results.shift() ?? false, code: 'EPERM' }) });
  await new Promise(r => setTimeout(r, 80));
  clearInterval(timer);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].code, 'EPERM');
});

test('automatic restart is allowed once, then held back', async () => {
  const stamp = path.join(await tmp(), 'stamp');
  assert.equal(mayAutoRestart(Date.now(), stamp), true);
  assert.equal(mayAutoRestart(Date.now(), stamp), false);
  assert.equal(mayAutoRestart(Date.now() + 31 * 60_000, stamp), true);
});

test('the broken page is self-contained', () => {
  const html = brokenPage('EPERM');
  assert.match(html, /EPERM/);
  assert.doesNotMatch(html, /<link|src=/);
});
