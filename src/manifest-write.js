// Writing project.yaml from the dashboard form: validation, a new file, or an update that keeps
// the comments and the keys the form does not know (repo, vercel, preview…). Readable by parseManifest.

import { parseManifest } from './manifest.js';

const STAGES = ['idée', 'prototype', 'mvp', 'en ligne', 'en pause', 'archivé'];
const TEXT_MAX = 300;
// The keys the form edits, in the order they are written in a new file.
export const FORM_KEYS = ['name', 'description', 'stage', 'tags', 'start', 'port', 'online', 'backup', 'constellation', 'next'];

export const isStage = s => STAGES.includes(s);
const text = (v, max = TEXT_MAX) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const list = (v, sep, max) => String(v ?? '').split(sep).map(s => text(s, max)).filter(Boolean);

// A validation error tied to a form field, so the page can show it under that field.
function fieldError(field, message) {
  return Object.assign(new Error(message), { field });
}

// Validates the form: only known fields, bounded lengths, a real port and an http(s) URL.
export function manifestFields(body) {
  const name = text(body.name, 80);
  if (!name) throw fieldError('name', 'Le nom est obligatoire.');
  const port = body.port === '' || body.port == null ? null : Number(body.port);
  if (port !== null && !(Number.isInteger(port) && port > 0 && port < 65536)) throw fieldError('port', 'Port invalide (1 à 65535).');
  const online = text(body.online, 200);
  if (online && !/^https?:\/\/\S+$/i.test(online)) throw fieldError('online', 'L’adresse doit commencer par http:// ou https://.');
  return {
    name,
    description: text(body.description),
    stage: isStage(body.stage) ? body.stage : 'idée',
    tags: list(body.tags, ',', 40),
    start: text(body.start, 200),
    port,
    online,
    backup: body.backup === 'local' ? 'local' : '',
    constellation: text(body.constellation, 30),
    next: list(body.next, '\n', 200), // one step per line
  };
}

// The manifest as form values (strings), for pre-filling the form.
export const formValues = m => ({
  name: m.name ?? '',
  description: m.description ?? '',
  stage: isStage(m.stage) ? m.stage : 'idée',
  tags: [m.tags ?? []].flat().join(', '),
  start: m.start ?? '',
  port: m.port == null ? '' : String(m.port),
  online: m.online ?? '',
  backup: m.backup === 'local' ? 'local' : '',
  constellation: m.constellation ? String(m.constellation) : '',
  next: [m.next ?? []].flat().join('\n'),
});

function quote(value) {
  const s = String(value).replace(/\s+/g, ' ').trim();
  if (!s.includes('"')) return `"${s}"`;
  if (!s.includes("'")) return `'${s}'`;
  return `"${s.replace(/"/g, '”')}"`;
}

// Lines of one key; none when the value is empty (the key is then left out).
function formatField(key, value) {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return [];
  if (Array.isArray(value)) return [`${key}:`, ...value.map(v => `  - ${quote(v)}`)];
  if (key === 'stage' && isStage(value)) return [`stage: ${value}        # ${STAGES.join(' | ')}`];
  if (key === 'backup') return [`backup: ${value}        # local = pas de dépôt distant, volontairement`];
  return [`${key}: ${typeof value === 'number' ? value : quote(value)}`];
}

export const formatManifest = fields => `${Object.entries(fields).flatMap(([k, v]) => formatField(k, v)).join('\n')}\n`;

// Splits the file into blocks: a top-level key with its indented lines (list items), or a lone line
// (comment, blank). Blank lines inside a list stay with it.
function blocks(source) {
  const out = [];
  let current = null, pending = [];
  const flush = () => { for (const l of pending) out.push({ key: null, lines: [l] }); pending = []; };
  for (const line of source.replace(/\n+$/, '').split(/\r?\n/)) {
    const key = line.match(/^([A-Za-z_][\w-]*)\s*:/)?.[1];
    if (key) { flush(); current = { key, lines: [line] }; out.push(current); }
    else if (!line.trim()) pending.push(line);
    else if (/^\s/.test(line) && current) { current.lines.push(...pending, line); pending = []; }
    else { flush(); current = null; out.push({ key: null, lines: [line] }); }
  }
  flush();
  return out;
}

// Rewrites only the form keys, in place; new ones go at the end. Checks that the result still reads.
export function updateManifest(source, fields) {
  const done = new Set();
  const lines = blocks(source).flatMap(b => {
    if (!b.key || !(b.key in fields)) return b.lines;
    if (done.has(b.key)) return []; // a duplicated key keeps only its first place
    done.add(b.key);
    return formatField(b.key, fields[b.key]);
  });
  for (const [k, v] of Object.entries(fields)) if (!done.has(k)) lines.push(...formatField(k, v));
  const out = `${lines.join('\n')}\n`;
  parseManifest(out);
  return out;
}
