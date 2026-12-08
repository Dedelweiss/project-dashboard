// Written posts of a project's journal: `docs/journal.md`, one `## YYYY-MM-DD Title` section per post,
// newest first (see templates/journal.template.md). The doc-projet agent adds one per notable change.

import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';

export const POSTS_FILE = 'docs/journal.md';
const MAX_SIZE = 512 * 1024;
const MAX_POSTS = 50;
const HEADING = /^##\s+(\d{4}-\d{2}-\d{2})\s*[:–—-]?\s*(.*)$/;

// [{ day, title, body }] in file order; sections without a valid date are skipped.
export function parsePosts(text) {
  const posts = [];
  let current = null;
  let fence = false;
  for (const line of text.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    if (/^(```|~~~)/.test(line)) fence = !fence;
    const m = !fence && line.match(HEADING);
    if (m && !Number.isNaN(Date.parse(m[1]))) {
      current = { day: m[1], title: m[2].trim(), lines: [] };
      posts.push(current);
    } else if (!fence && /^#{1,2}\s/.test(line)) {
      current = null; // another heading ends the post
    } else if (current) {
      current.lines.push(line);
    }
  }
  return posts.slice(0, MAX_POSTS).map(({ day, title, lines }) => ({ day, title: title || 'Sans titre', body: lines.join('\n').trim() }));
}

// The posts, with `at`: the file's modification time for a post of that same day, else the day at noon,
// so that a post written after the last visit counts as new.
export async function readPosts(dir) {
  const file = path.join(dir, POSTS_FILE);
  try {
    const st = await stat(file);
    if (st.size > MAX_SIZE) return [];
    const m = st.mtime, localDay = new Date(m - m.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
    return parsePosts(await readFile(file, 'utf8')).map(p => ({
      ...p, at: (localDay === p.day ? m : new Date(`${p.day}T12:00:00`)).toISOString(),
    }));
  } catch {
    return [];
  }
}
