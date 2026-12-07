// Standard header of a project document (see templates/): front matter, `# Title`, `> summary`.
// Gives the list its display title, one-line summary and update date.

const FRONT = /^---\n([\s\S]*?)\n---\n?/;
const ROOT_TITLES = { 'readme.md': 'Guide technique', 'presentation.md': 'Présentation' };

// Value of `key:` in the front matter, quotes removed; null when absent.
export function frontValue(text, key) {
  const front = text.match(FRONT)?.[1] ?? '';
  const m = front.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : null;
}

// `maj:` as YYYY-MM-DD, or null when absent or not a date.
export function updatedOn(text) {
  const v = frontValue(text, 'maj');
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
}

// The blockquote right under the first `# ` heading, on one line; null when there is none.
export function summaryOf(text) {
  const body = text.replace(FRONT, '');
  const m = body.match(/^#\s+.+\n+((?:>.*(?:\n|$))+)/m);
  if (!m) return null;
  const s = m[1].split('\n').map(l => l.replace(/^>\s?/, '').trim()).filter(Boolean).join(' ');
  return s.replace(/[*_`]/g, '') || null;
}

// Root README and PRESENTATION carry the project name as title: name them by role in the lists.
export const listTitle = (rel, title) => ROOT_TITLES[rel.toLowerCase()] ?? title;
