// HTTP helpers: JSON/byte responses, request body, static front-end files.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { ROOT } from './config.js';

const PUBLIC_DIR = path.join(ROOT, 'public');
// Closed list of servable paths: the pages, their stylesheets, JS modules and vendored libraries (no traversal possible).
const STATIC = /^\/(?:styles\.css|docs\.css|docs\.html|js\/[a-z0-9-]+\.js|vendor\/[a-z0-9-]+\.js)$/;
const STATIC_TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8' };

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

// Serves index.html for '/', and the stylesheet and modules under public/. Returns false if not a static path.
export async function serveStatic(res, pathname) {
  if (pathname === '/') {
    send(res, 200, await readFile(path.join(PUBLIC_DIR, 'index.html')), 'text/html; charset=utf-8');
    return true;
  }
  if (!STATIC.test(pathname)) return false;
  const file = path.join(PUBLIC_DIR, pathname.slice(1));
  try { send(res, 200, await readFile(file), STATIC_TYPES[path.extname(file)]); }
  catch { send(res, 404, { error: 'Introuvable' }); }
  return true;
}
