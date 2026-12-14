// Courses and certifications (learning.json, personal, not in git): the steps ticked on the Formations page,
// the certifications obtained and their badge links. Created from learning.example.json on first read.

import path from 'node:path';
import { readFile, writeFile, rename, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { ROOT } from './config.js';

export const LEARNING_PATH = process.env.DASHBOARD_LEARNING || path.join(ROOT, 'learning.json');
const EXAMPLE = path.join(ROOT, 'learning.example.json');
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TITLE_MAX = 200;

export class LearningError extends Error {}

export async function readLearning(file = LEARNING_PATH) {
  if (!existsSync(file)) await copyFile(EXAMPLE, file);
  const data = JSON.parse(await readFile(file, 'utf8'));
  for (const t of data.tracks) { t.done ??= {}; t.steps ??= []; t.obtained ??= null; }
  return data;
}

async function save(data, file) {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  await rename(tmp, file);
}

// Writes one after the other: two quick ticks never overwrite each other.
let queue = Promise.resolve();
function change(file, edit) {
  const run = queue.then(async () => { const data = await readLearning(file); edit(data); await save(data, file); return data; });
  queue = run.catch(() => {});
  return run;
}

const today = () => new Date().toISOString().slice(0, 10);
const httpsUrl = u => { try { return new URL(u).protocol === 'https:' ? new URL(u).href : null; } catch { return null; } };

function track(data, id) {
  const t = data.tracks.find(x => x.id === id);
  if (!t) throw new LearningError('Formation inconnue.');
  return t;
}

export async function setStep({ track: id, step, done }, file = LEARNING_PATH) {
  return change(file, data => {
    const t = track(data, id);
    if (!t.steps.some(s => s.id === step)) throw new LearningError('Étape inconnue.');
    if (done === true) t.done[step] = today(); else delete t.done[step];
  });
}

export async function addStep({ track: id, title, url }, file = LEARNING_PATH) {
  const clean = String(title ?? '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length > TITLE_MAX) throw new LearningError(`Le titre doit faire entre 1 et ${TITLE_MAX} caractères.`);
  const link = url ? httpsUrl(url) : null;
  if (url && !link) throw new LearningError('Le lien doit commencer par https://.');
  return change(file, data => {
    const t = track(data, id);
    let n = t.steps.length + 1;
    while (t.steps.some(s => s.id === `s${n}`)) n++;
    t.steps.push({ id: `s${n}`, title: clean, ...(link && { url: link }) });
  });
}

// obtained: false removes it (a mistaken click); otherwise date (default today) and an optional badge link.
export async function setObtained({ track: id, obtained, date, badgeUrl }, file = LEARNING_PATH) {
  if (obtained !== false && date && (!DATE.test(date) || Number.isNaN(Date.parse(date)) || date > today())) throw new LearningError('Date invalide.');
  const badge = badgeUrl ? httpsUrl(badgeUrl) : null;
  if (obtained !== false && badgeUrl && !badge) throw new LearningError('Le lien du badge doit commencer par https://.');
  return change(file, data => {
    const t = track(data, id);
    t.obtained = obtained === false ? null : { date: date || today(), ...(badge && { badgeUrl: badge }) };
  });
}
