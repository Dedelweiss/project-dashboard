// Folders without project.yaml: detection, pre-filled form, and the written file read back by the scanner.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { findUntracked, suggestFields, createManifest } from '../src/untracked.js';
import { manifestFields } from '../src/manifest-write.js';
import { discover } from '../src/discovery.js';
import { parseManifest } from '../src/manifest.js';

const root = await mkdtemp(path.join(os.tmpdir(), 'dash-untracked-'));
const cfg = { roots: [root], scanDepth: 2, projects: [] };
const mk = async (rel, files = {}) => {
  await mkdir(path.join(root, rel), { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(path.join(root, rel, name), text);
};

await mk('tracked', { 'project.yaml': 'name: Tracked\n' });
await mk('client/site', { 'project.yaml': 'name: Site\n' });
await mk('fresh', { 'README.md': '# Prospection locale\n\n```sh\n# not a title\n```\n\nTrouve les commerces\nd’une zone.\n\n## Suite\n' });
await mk('node-app', { 'package.json': JSON.stringify({ name: 'node-app', description: 'Une appli', scripts: { dev: 'vite' } }) });
await mk('.hidden');
await mk('node_modules');

test('lists only the root subfolders that hold no project', async () => {
  const found = await findUntracked(cfg, await discover(cfg));
  assert.deepEqual(found.map(f => f.folder), ['fresh', 'node-app']);
  assert.match(found[0].id, /^[a-f0-9]{10}$/);
});

test('pre-fills the form from the README, else package.json', async () => {
  assert.deepEqual(await suggestFields(path.join(root, 'fresh')),
    { name: 'Prospection locale', description: 'Trouve les commerces d’une zone.', stage: 'idée', start: '', port: '', notes: {} });
  assert.deepEqual(await suggestFields(path.join(root, 'node-app')),
    { name: 'node-app', description: 'Une appli', stage: 'idée', start: 'npm run dev', port: '', notes: {} });
});

test('validates the form', () => {
  assert.throws(() => manifestFields({ name: '  ' }), /obligatoire/);
  assert.throws(() => manifestFields({ name: 'X', port: '99999' }), /Port/);
  assert.throws(() => manifestFields({ name: 'X', online: 'javascript:alert(1)' }), /http/);
  assert.equal(manifestFields({ name: 'X', stage: 'bidon' }).stage, 'idée');
});

test('the written project.yaml reads back the same and the folder becomes a project', async () => {
  const dir = path.join(root, 'fresh');
  await createManifest(dir, {
    name: 'Prospection "locale"', description: 'Commerces # zone, l\'audit', stage: 'mvp',
    tags: 'web, outil,', start: 'python3 app/main.py', port: '8765', online: '', next: 'Relances\n\nDevis PDF',
  });
  const m = parseManifest(await readFile(path.join(dir, 'project.yaml'), 'utf8'));
  assert.deepEqual(m, {
    name: 'Prospection "locale"', description: 'Commerces # zone, l\'audit', stage: 'mvp',
    tags: ['web', 'outil'], start: 'python3 app/main.py', port: 8765, next: ['Relances', 'Devis PDF'],
  });
  const projects = await discover(cfg);
  assert.ok(projects.some(p => p.name === 'Prospection "locale"' && p.port === 8765));
  assert.deepEqual((await findUntracked(cfg, projects)).map(f => f.folder), ['node-app']);
  await assert.rejects(createManifest(dir, { name: 'Again' }), /déjà un project\.yaml/);
});

test.after(() => rm(root, { recursive: true, force: true }));

test('guesses the start command and port from the files, and avoids a taken port', async () => {
  const { detectStart, portInText, freePort } = await import('../src/start-detect.js');
  await mk('py/app');
  await writeFile(path.join(root, 'py/app/server.py'), 'port = int(sys.argv[2]) if "--port" in sys.argv else 8766 if TEST else 8765\n');
  assert.deepEqual(await detectStart(path.join(root, 'py')), { start: 'python3 app/server.py', port: 8765 });
  assert.deepEqual(await detectStart(path.join(root, 'web'), { scripts: { dev: 'vite' }, devDependencies: { vite: '6' } }), { start: 'npm run dev', port: 5173 });
  assert.equal(portInText('next dev -p 3001'), 3001);
  assert.equal(await freePort(8765, new Set([8765]), async p => p === 8766), 8767);
  const s = await suggestFields(path.join(root, 'py'), async () => 8767);
  assert.equal(s.port, '8767');
  assert.match(s.notes.port, /8765 .* déjà pris : 8767/);
});
