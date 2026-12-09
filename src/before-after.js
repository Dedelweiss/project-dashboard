// Before/after captures of design passes, read from each project's docs/before-after/<date>-<topic>/:
// a before/ and an after/ folder holding images of the same name, and an optional notes.md.

import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';

export const BA_DIR = path.join('docs', 'before-after');
const IMAGE = /\.(png|jpe?g|webp)$/i;
const PASS = /^(\d{4}-\d{2}-\d{2})-(.+)$/;

async function names(dir) {
  try { return (await readdir(dir, { withFileTypes: true })).map(e => ({ name: e.name, isDir: e.isDirectory() })); } catch { return []; }
}

async function images(dir) {
  return (await names(dir)).filter(e => !e.isDir && IMAGE.test(e.name)).map(e => e.name);
}

// Images present on both sides, desktop before phone, then by name.
export function pairNames(before, after) {
  const both = before.filter(n => after.includes(n));
  const rank = n => (/phone|mobile|390/i.test(n) ? 1 : 0);
  return both.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

// "# Passe Impeccable du 09/12/2026" → that title; otherwise null.
export function notesTitle(text) {
  return text?.match(/^#\s+(.+)$/m)?.[1].trim() ?? null;
}

async function readPass(p, slug) {
  const dir = path.join(p.dir, BA_DIR, slug);
  const pairs = pairNames(await images(path.join(dir, 'before')), await images(path.join(dir, 'after')));
  if (!pairs.length) return null;
  const notes = await readFile(path.join(dir, 'notes.md'), 'utf8').catch(() => null);
  const [, date, topic] = slug.match(PASS);
  return {
    id: p.id, name: p.name, slug, date, topic,
    title: notesTitle(notes) ?? topic.replace(/-/g, ' '),
    base: `${BA_DIR.split(path.sep).join('/')}/${slug}`,
    pairs, notes,
  };
}

// Every pass of a project that has at least one before/after pair.
export async function projectPasses(p) {
  if (!p.dir) return [];
  const slugs = (await names(path.join(p.dir, BA_DIR))).filter(e => e.isDir && PASS.test(e.name)).map(e => e.name);
  return (await Promise.all(slugs.map(s => readPass(p, s)))).filter(Boolean);
}
