// HTTP side of the project documents: list, read, PDF export, images referenced by a document.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { listDocs, readDoc, searchDocs, DOC_TYPES } from './docs.js';
import { findChrome, printPdf } from './chrome.js';
import { send, readBody } from './http.js';
import { publicPages, createPage } from './doc-pages.js';

const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
const param = (req, name) => new URL(req.url, 'http://localhost').searchParams.get(name) ?? '';

export async function docList(res, p) {
  send(res, 200, { project: { id: p.id, name: p.name }, types: DOC_TYPES, docs: await listDocs(p.dir) });
}

// Every project's documents, for the docs page: { types, projects: { id: docs } }.
export async function allDocs(res, projects) {
  const lists = await Promise.all(projects.map(async p => [p.id, await listDocs(p.dir)]));
  send(res, 200, { types: DOC_TYPES, pages: publicPages(), projects: Object.fromEntries(lists) });
}

// POST { page }: creates a missing standard page from its model (same header as the PDF export).
export async function docPageCreate(req, res, p) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  if (!p.dir) return send(res, 409, { error: 'Ce projet n’a pas de dossier local.' });
  let key;
  try { key = JSON.parse(await readBody(req, 2_000)).page; } catch { return send(res, 400, { error: 'Requête invalide' }); }
  try { send(res, 201, { path: await createPage(p.dir, p.name, key) }); }
  catch (e) { send(res, e.status ?? 500, { error: e.message }); }
}

export async function docSearch(req, res, projects) {
  send(res, 200, { results: await searchDocs(projects, param(req, 'q')) });
}

export async function docRead(req, res, p) {
  const doc = await readDoc(p.dir, param(req, 'f'));
  if (!doc) return send(res, 404, { error: 'Document introuvable' });
  send(res, 200, doc);
}

// "Projet - Titre.pdf", with a plain ASCII fallback for old clients.
function attachment(name) {
  const ascii = name.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

// Starts a Chrome: requires the header a third-party page cannot send (an <img> pointing here gets a 403).
export async function docPdf(ctx, req, res, p) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const rel = param(req, 'f');
  const doc = rel ? await readDoc(p.dir, rel) : { title: 'Fiche projet' }; // no file: the project sheet
  if (!doc) return send(res, 404, { error: 'Document introuvable' });
  const chrome = typeof WebSocket !== 'undefined' && findChrome(ctx.config);
  if (!chrome) return send(res, 409, { error: 'Aucun Chrome trouvé pour l’export PDF (voir chromePath dans la config).' });
  const url = `http://localhost:${ctx.config.port}/docs.html?p=${p.id}${rel ? `&f=${encodeURIComponent(rel)}` : ''}&print=1`;
  const pdf = await printPdf(chrome, url);
  const name = `${p.name} - ${doc.title}.pdf`.replace(/[/\\:*?"<>|]/g, '-');
  res.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': attachment(name), 'cache-control': 'no-store' });
  res.end(pdf);
}

// Images next to the documents (relative links in the Markdown); never outside the project.
export async function docFile(req, res, p) {
  if (!p.dir) return send(res, 404, { error: 'Introuvable' });
  const file = path.resolve(p.dir, param(req, 'f'));
  const rel = path.relative(p.dir, file);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || rel.split(path.sep).some(s => s.startsWith('.'))) return send(res, 403, { error: 'Chemin refusé' });
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()];
  if (!type) return send(res, 415, { error: 'Seules les images sont servies' });
  if (!existsSync(file)) return send(res, 404, { error: 'Introuvable' });
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" });
  res.end(await readFile(file));
}
