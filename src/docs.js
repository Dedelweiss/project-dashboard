// Markdown documents of a project: discovery, type (specification, marketing…), reading.
// Only files from this listing can be read: the listing is the access rule.

import path from 'node:path';
import { readFile, readdir, stat } from 'node:fs/promises';
import { SKIP_DIRS } from './discovery.js';
import { listTitle, summaryOf, updatedOn, frontValue } from './doc-header.js';
import { annexOf } from './doc-pages.js';

// Folders read in depth; elsewhere only the root files and the READMEs one level down.
const DOC_DIRS = new Set(['docs', 'doc', 'documentation', 'spec', 'specs', 'marketing', 'commercial', 'business', 'design']);
// Instructions for agents or boilerplate, not project documentation.
const IGNORED = new Set(['claude.md', 'agents.md', '.reprise.md', 'changelog.md', 'license.md', 'code_of_conduct.md', 'contributing.md']);
const MAX_DEPTH = 3, MAX_DOCS = 100, MAX_SIZE = 2 * 1024 * 1024;

export const DOC_TYPES = ['Présentation', 'Cahier des charges', 'Marketing', 'Commercial', 'Design', 'Feuille de route', 'Technique', 'Suivi', 'Autres'];
const TYPE_WORDS = [
  ['Présentation', /\bpresentation\b/],
  ['Suivi', /\brevue\b|\breprise\b|journal de bord/],
  ['Feuille de route', /feuille de route|roadmap|jalons/],
  ['Cahier des charges', /cahier|\bcdc\b|spec|exigence|besoin|fonctionnel|requirement|brief/],
  ['Marketing', /marketing|persona|pitch|positionnement|communication|seo|landing|reseaux|social/],
  ['Commercial', /commercial|vente|devis|tarif|pricing|prix|offre|sales|prospect|client/],
  ['Design', /design|maquette|charte|\bux\b|\bui\b|identite|visuel|moodboard|ambiance/],
  ['Technique', /readme|api|auth|database|donnees|stockage|install|deploi|deploy|architecture|tech|docker|podman|admin|tutori/],
];

const plain = s => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

// `type:` in a front matter wins, then words of the path and of the title.
export function docType(rel, text) {
  const front = text.match(/^---\n[\s\S]*?^type:\s*(.+)$[\s\S]*?^---$/m);
  if (front) {
    const t = front[1].trim().replace(/^["']|["']$/g, '');
    return DOC_TYPES.find(x => plain(x) === plain(t)) ?? t;
  }
  const hay = plain(`${rel.replace(/[_\-/.]/g, ' ')} ${docTitle(rel, text)}`);
  return TYPE_WORDS.find(([, re]) => re.test(hay))?.[0] ?? 'Autres';
}

// The first `# ` heading outside code blocks (a `# comment` in a shell block is not a title),
// else the file name; a README without title is named after its folder.
export function docTitle(rel, text) {
  const prose = text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^(```|~~~)[\s\S]*?^\1/gm, '');
  const h = prose.match(/^#\s+(.+)$/m);
  if (h) return h[1].replace(/[*_`]/g, '').trim();
  const name = path.basename(rel, path.extname(rel)), dir = path.dirname(rel);
  return /^readme$/i.test(name) && dir !== '.' ? `README · ${dir}` : name;
}

async function walk(dir, rel, depth, deep, out) {
  let entries;
  try { entries = await readdir(path.join(dir, rel), { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (out.length >= MAX_DOCS || e.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isFile() && /\.md$/i.test(e.name) && !IGNORED.has(e.name.toLowerCase())) {
      if (deep || depth === 0 || /^readme\.md$/i.test(e.name)) out.push(r);
    } else if (e.isDirectory() && !SKIP_DIRS.has(e.name) && depth < MAX_DEPTH) {
      const inDocs = deep || DOC_DIRS.has(e.name.toLowerCase());
      if (inDocs || depth === 0) await walk(dir, r, depth + 1, inDocs, out);
    }
  }
}

// [{ path, title, type, at }] sorted by type then title.
export async function listDocs(dir) {
  if (!dir) return [];
  const files = [];
  await walk(dir, '', 0, false, files);
  const docs = await Promise.all(files.map(async rel => {
    try {
      const st = await stat(path.join(dir, rel));
      if (st.size > MAX_SIZE) return null;
      const text = await readFile(path.join(dir, rel), 'utf8');
      const doc = { path: rel, title: listTitle(rel, docTitle(rel, text)), type: docType(rel, text), annex: frontValue(text, 'annexe') };
      return {
        ...doc, of: annexOf(doc), // the standard page this document is an annex of (null for a page)
        summary: summaryOf(text), updated: updatedOn(text), status: frontValue(text, 'statut'), at: st.mtime.toISOString(),
      };
    } catch { return null; }
  }));
  const rank = t => (DOC_TYPES.includes(t) ? DOC_TYPES.indexOf(t) : DOC_TYPES.length - 1.5);
  return docs.filter(Boolean).sort((a, b) => rank(a.type) - rank(b.type) || a.title.localeCompare(b.title, 'fr'));
}

const SNIPPET = 70; // characters kept on each side of a match

function snippets(text, q) {
  const out = [];
  for (const line of text.split('\n')) {
    const i = plain(line).indexOf(q);
    if (i < 0) continue;
    const start = Math.max(0, i - SNIPPET);
    out.push(`${start ? '…' : ''}${line.slice(start, i + q.length + SNIPPET).replace(/[#*_`>|]/g, '').trim()}${i + q.length + SNIPPET < line.length ? '…' : ''}`);
    if (out.length === 2) break;
  }
  return out;
}

// Documents of these projects whose title or text contains the query (accents and case ignored).
export async function searchDocs(projects, query, limit = 60) {
  const q = plain(String(query ?? '').trim());
  if (q.length < 2) return [];
  const results = [];
  for (const p of projects) {
    for (const d of await listDocs(p.dir)) {
      if (results.length >= limit) return results;
      const text = await readFile(path.join(p.dir, d.path), 'utf8').catch(() => '');
      const found = snippets(text, q);
      if (found.length || plain(d.title).includes(q)) results.push({ projectId: p.id, ...d, snippets: found });
    }
  }
  return results;
}

// The document, if it is in the listing; null otherwise.
export async function readDoc(dir, rel) {
  const doc = (await listDocs(dir)).find(d => d.path === rel);
  return doc ? { ...doc, text: await readFile(path.join(dir, rel), 'utf8') } : null;
}
