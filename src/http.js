// HTTP helpers: JSON/byte responses, request body, static front-end files.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { ROOT } from './config.js';
import { DENIED } from './selfcheck.js';
import { brokenPage } from './broken-page.js';

const PUBLIC_DIR = path.join(ROOT, 'public');
// Closed list of servable paths: the pages, their stylesheets, JS modules, vendored libraries and fonts (no traversal possible).
const STATIC = /^\/(?:[a-z0-9-]+\.css|docs\.html|journal\.html|before-after\.html|learning\.html|favicon\.svg|js\/[a-z0-9-]+\.js|vendor\/[a-z0-9-]+\.js|vendor\/fonts\/[a-z0-9-]+\.woff2)$/;
const STATIC_TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

export function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}

export function readBody(req, limit = 20_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', c => {
      size += c.length;
      if (size > limit) { reject(new Error('Note trop longue (20 Ko max).')); req.destroy(); } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

// A file under public/. A page that macOS refuses to open is replaced by the built-in "broken" page.
async function sendFile(res, file) {
  const ext = path.extname(file);
  try { send(res, 200, await readFile(file), STATIC_TYPES[ext]); }
  catch (e) {
    if (!DENIED.has(e.code)) send(res, 404, { error: 'Introuvable' });
    else if (ext === '.html') send(res, 503, brokenPage(e.code), STATIC_TYPES[ext]);
    else send(res, 503, { error: `Accès refusé (${e.code})` });
  }
}

// Serves index.html for '/', and the stylesheet and modules under public/. Returns false if not a static path.
export async function serveStatic(res, pathname) {
  if (pathname !== '/' && !STATIC.test(pathname)) return false;
  await sendFile(res, path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname.slice(1)));
  return true;
}
