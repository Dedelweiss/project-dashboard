// Resume notes, stored in .reprise.md inside each project (most recent first).

import path from 'node:path';
import { readFile, writeFile, rename } from 'node:fs/promises';

const NOTES_FILE = '.reprise.md';
const NOTES_MAX = 50;

function parseNotes(text) {
  const parts = text.split(/^## (\d{4}-\d{2}-\d{2} \d{2}:\d{2})\s*$/m);
  const entries = [];
  for (let i = 1; i < parts.length; i += 2) {
    entries.push({ at: new Date(parts[i].replace(' ', 'T')).toISOString(), text: parts[i + 1].trim().replace(/^\\##/gm, '##') });
  }
  return entries;
}

export async function readNotes(dir) {
  if (!dir) return [];
  try { return parseNotes(await readFile(path.join(dir, NOTES_FILE), 'utf8')); } catch { return []; }
}

const stamp = d => {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
};

export async function addNote(dir, text) {
  const clean = String(text ?? '').trim().replace(/\r\n/g, '\n').replace(/^##/gm, '\\##');
  if (!clean) throw new Error('La note est vide.');
  const entries = (await readNotes(dir)).slice(0, NOTES_MAX - 1);
  const body = ['<!-- Notes de reprise (dashboard projets). La plus récente en haut. -->', '',
    `## ${stamp(new Date())}`, '', clean, '',
    ...entries.flatMap(e => [`## ${stamp(new Date(e.at))}`, '', e.text.replace(/^##/gm, '\\##'), '']),
  ].join('\n');
  const file = path.join(dir, NOTES_FILE), tmp = `${file}.tmp`;
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, file);
}
