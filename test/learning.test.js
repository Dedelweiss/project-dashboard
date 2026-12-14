import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, readFile } from 'node:fs/promises';
import { readLearning, setStep, addStep, setObtained } from '../src/learning.js';
import { nextStep, finished, tier, byCategory, totals, obtainedList } from '../public/js/learning-model.js';

const fresh = async () => path.join(await mkdtemp(path.join(os.tmpdir(), 'learning-')), 'learning.json');

test('first read creates the file from the example', async () => {
  const file = await fresh();
  const data = await readLearning(file);
  assert.ok(data.tracks.length > 0);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')).tracks.length, data.tracks.length);
});

test('a step is ticked with the date, then unticked', async () => {
  const file = await fresh();
  let data = await setStep({ track: 'aws-aif-c01', step: 'd1', done: true }, file);
  assert.match(data.tracks.find(t => t.id === 'aws-aif-c01').done.d1, /^\d{4}-\d{2}-\d{2}$/);
  data = await setStep({ track: 'aws-aif-c01', step: 'd1', done: false }, file);
  assert.equal(data.tracks.find(t => t.id === 'aws-aif-c01').done.d1, undefined);
});

test('quick ticks in a row are all kept', async () => {
  const file = await fresh();
  await Promise.all(['d1', 'd2', 'd3'].map(step => setStep({ track: 'aws-aif-c01', step, done: true }, file)));
  const t = (await readLearning(file)).tracks.find(x => x.id === 'aws-aif-c01');
  assert.deepEqual(Object.keys(t.done).sort(), ['d1', 'd2', 'd3']);
});

test('unknown course or step, bad links and future dates are refused', async () => {
  const file = await fresh();
  await assert.rejects(setStep({ track: 'nope', step: 'd1', done: true }, file), /Formation inconnue/);
  await assert.rejects(setStep({ track: 'aws-aif-c01', step: 'zz', done: true }, file), /Étape inconnue/);
  await assert.rejects(addStep({ track: 'ibm-ai-fluency', title: ' ' }, file), /titre/);
  await assert.rejects(addStep({ track: 'ibm-ai-fluency', title: 'Cours', url: 'javascript:alert(1)' }, file), /https/);
  await assert.rejects(setObtained({ track: 'aws-aif-c01', badgeUrl: 'http://x.test' }, file), /https/);
  await assert.rejects(setObtained({ track: 'aws-aif-c01', date: '2999-01-01' }, file), /Date/);
});

test('added steps get their own id; obtaining and removing a certification', async () => {
  const file = await fresh();
  await addStep({ track: 'ibm-ai-fluency', title: 'Module 6' }, file);
  let data = await addStep({ track: 'ibm-ai-fluency', title: 'Module 7', url: 'https://example.com' }, file);
  assert.deepEqual(data.tracks.find(t => t.id === 'ibm-ai-fluency').steps.map(s => s.id).slice(-2), ['s29', 's30']);
  data = await setObtained({ track: 'aws-aif-c01', date: '2026-12-01', badgeUrl: 'https://www.credly.com/badges/x' }, file);
  const cert = data.tracks.find(t => t.id === 'aws-aif-c01');
  assert.deepEqual(cert.obtained, { date: '2026-12-01', badgeUrl: 'https://www.credly.com/badges/x' });
  assert.ok(finished(cert));
  data = await setObtained({ track: 'aws-aif-c01', obtained: false }, file);
  assert.equal(data.tracks.find(t => t.id === 'aws-aif-c01').obtained, null);
});

test('the next step is the first unticked step of the first unfinished course', () => {
  const tracks = [
    { id: 'a', kind: 'badge', steps: [{ id: 'x' }], done: { x: '2026-12-01' } },
    { id: 'b', kind: 'certification', steps: [{ id: 'x' }, { id: 'y' }], done: { x: '2026-12-01' }, obtained: null },
  ];
  assert.deepEqual(nextStep(tracks), { track: 'b', step: 'y', index: 2 });
  tracks[1].obtained = { date: '2026-12-02' };
  assert.equal(nextStep(tracks), null);
});

test('an IBM microcredential is finished when its badge is obtained, not when its steps are ticked', () => {
  const t = { id: 'm', kind: 'credential', steps: [{ id: 'a1' }], done: { a1: '2026-12-01' }, obtained: null };
  assert.equal(finished(t), false);
  t.obtained = { date: '2026-12-02' };
  assert.equal(finished(t), true);
});

test('the next step follows the course worked on most recently', () => {
  const tracks = [
    { id: 'a', kind: 'badge', steps: [{ id: 'x' }, { id: 'y' }], done: { x: '2026-12-01' } },
    { id: 'b', kind: 'badge', steps: [{ id: 'x' }, { id: 'y' }], done: { x: '2026-12-10' } },
    { id: 'c', kind: 'badge', steps: [{ id: 'x' }], done: {} },
  ];
  assert.deepEqual(nextStep(tracks), { track: 'b', step: 'y', index: 2 });
  for (const t of tracks) t.done = {};
  assert.equal(nextStep(tracks).track, 'a', 'nothing done yet: the first course in the file');
});

test('a certification with every step ticked still waits for its exam', () => {
  const t = { id: 'c', kind: 'certification', steps: [{ id: 'x' }], done: { x: '2026-12-01' }, obtained: null };
  assert.deepEqual(nextStep([t]), { track: 'c', step: null, index: 1 });
});

test('three tiers, categories in file order, totals and the obtained list', () => {
  const tracks = [
    { id: 'a', kind: 'certification', category: 'IA', steps: [{ id: 'x' }], done: {}, obtained: { date: '2026-12-02' } },
    { id: 'b', kind: 'badge', category: 'Asie', steps: [{ id: 'x' }], done: { x: '2026-12-05' } },
    { id: 'c', kind: 'course', steps: [{ id: 'x' }, { id: 'y' }], done: {} },
    { id: 'd', kind: 'credential', category: 'IA', steps: [], done: {}, obtained: null },
  ];
  assert.deepEqual(tracks.map(tier), ['cert', 'badge', 'course', 'badge']);
  assert.deepEqual(byCategory(tracks).map(g => [g.name, g.tracks.length]), [['IA', 2], ['Asie', 1], ['Autres', 1]]);
  const sum = totals(tracks);
  assert.deepEqual([sum.steps, sum.done, sum.last], [4, 1, '2026-12-05']);
  assert.deepEqual(sum.per, { cert: { done: 1, of: 1 }, badge: { done: 1, of: 2 }, course: { done: 0, of: 1 } });
  assert.deepEqual(obtainedList(tracks).map(t => t.id), ['b', 'a']);
});
