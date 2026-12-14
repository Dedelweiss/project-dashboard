// HTTP API of the dashboard: one function per route.

import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { loadConfig } from './config.js';
import { discover } from './discovery.js';
import { gitInfo } from './git.js';
import { projectStats } from './stats.js';
import { onlineStatus } from './online.js';
import { deployStatus } from './deploys.js';
import { procs, startProject, stopProject, restartProject, isStale, portOpen } from './processes.js';
import { portOwner, stopExternal } from './ports.js';
import { readNotes, addNote } from './notes.js';
import { readCategories, categoryOf, setCategory, addCategory, deleteCategory } from './categories.js';
import { PREVIEW_DIR, chromeFound, previewSource, retryCapture, autoPreview, previewState } from './previews.js';
import { send, readBody, serveStatic } from './http.js';
import { openClaude, runBackup } from './terminal.js';
import { runnableBackup } from '../public/js/backup-commands.js';
import { listDocs } from './docs.js';
import { docList, docRead, docPdf, docFile, allDocs, docSearch, docPageCreate } from './doc-routes.js';
import { untracked, addUntracked } from './untracked-routes.js';
import { getManifest, saveManifest } from './manifest-routes.js';
import { health, restart } from './health-routes.js';
import { listGroups, startGroup, stopAll } from './group-routes.js';
import { journal } from './journal-routes.js';
import { projectPasses } from './before-after.js';
import { getLearning, postLearning } from './learning-routes.js';

const ID = '([a-f0-9]{10})';
const IMAGE_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

export function createHandler(config) {
  const allowedHosts = new Set([`localhost:${config.port}`, `127.0.0.1:${config.port}`, `[::1]:${config.port}`]);
  const ctx = { config, known: [] };
  return async (req, res) => {
    try {
      // DNS rebinding protection: only access through localhost is accepted.
      if (!allowedHosts.has(req.headers.host)) return send(res, 403, { error: 'Hôte refusé' });
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && await serveStatic(res, url.pathname)) return;
      if (await route(ctx, req, res, url.pathname)) return;
      send(res, 404, { error: 'Introuvable' });
    } catch (err) {
      send(res, 500, { error: err.message });
    }
  };
}

// [method (null = any), path, handler(ctx, req, res, ...captures)]
const ROUTES = [
  ['GET', /^\/api\/projects$/, (ctx, req, res) => listProjects(ctx, res)],
  ['GET', /^\/api\/health$/, (ctx, req, res) => health(res)],
  ['POST', /^\/api\/restart$/, (ctx, req, res) => restart(req, res)],
  ['GET', /^\/api\/groups$/, (ctx, req, res) => listGroups(res)],
  ['POST', /^\/api\/groups\/start$/, (ctx, req, res) => startGroup(req, res)],
  ['POST', /^\/api\/stop-all$/, (ctx, req, res) => stopAll(req, res)],
  ['GET', /^\/api\/stats$/, (ctx, req, res) => stats(ctx, res)],
  ['GET', /^\/api\/status$/, (ctx, req, res) => status(ctx, res)],
  [null, /^\/api\/categories$/, categories],
  ['GET', /^\/api\/untracked$/, (ctx, req, res) => untracked(ctx, res)],
  ['POST', new RegExp(`^/api/untracked/${ID}$`), addUntracked],
  ['GET', /^\/api\/docs$/, async (ctx, req, res) => allDocs(res, await knownProjects(ctx))],
  ['GET', /^\/api\/docs\/search$/, async (ctx, req, res) => docSearch(req, res, await knownProjects(ctx))],
  ['GET', /^\/api\/journal$/, async (ctx, req, res) => journal(res, await knownProjects(ctx))],
  ['GET', /^\/api\/learning$/, (ctx, req, res) => getLearning(res)],
  ['POST', /^\/api\/learning\/(step|add-step|obtained)$/, (ctx, req, res, action) => postLearning(req, res, action)],
  ['GET', /^\/api\/before-after$/, async (ctx, req, res) => beforeAfter(res, await knownProjects(ctx))],
  ['POST', new RegExp(`^/api/projects/${ID}/category$`), projectCategory],
  [null, new RegExp(`^/api/projects/${ID}/notes$`), notes],
  ['GET', new RegExp(`^/api/projects/${ID}/manifest$`), (ctx, req, res, id) => withProject(ctx, res, id, p => getManifest(res, p))],
  ['POST', new RegExp(`^/api/projects/${ID}/manifest$`), (ctx, req, res, id) => withProject(ctx, res, id, async p => { await saveManifest(req, res, p); ctx.known = await discover(await loadConfig()); })],
  ['GET', new RegExp(`^/api/projects/${ID}/preview\\.png$`), (ctx, req, res, id) => previewImage(ctx, res, id)],
  ['GET', new RegExp(`^/api/projects/${ID}/docs$`), (ctx, req, res, id) => withProject(ctx, res, id, p => docList(res, p))],
  ['GET', new RegExp(`^/api/projects/${ID}/doc$`), (ctx, req, res, id) => withProject(ctx, res, id, p => docRead(req, res, p))],
  ['GET', new RegExp(`^/api/projects/${ID}/doc\\.pdf$`), (ctx, req, res, id) => withProject(ctx, res, id, p => docPdf(ctx, req, res, p))],
  ['GET', new RegExp(`^/api/projects/${ID}/file$`), (ctx, req, res, id) => withProject(ctx, res, id, p => docFile(req, res, p))],
  ['POST', new RegExp(`^/api/projects/${ID}/doc-page$`), (ctx, req, res, id) => withProject(ctx, res, id, p => docPageCreate(req, res, p))],
  [null, new RegExp(`^/api/projects/${ID}/(start|stop|restart|logs|preview|claude|backup)$`), projectAction],
];

// Returns true when a route handled the request.
async function route(ctx, req, res, pathname) {
  for (const [method, pattern, handler] of ROUTES) {
    const m = pathname.match(pattern);
    if (!m || (method && method !== req.method)) continue;
    await handler(ctx, req, res, ...m.slice(1));
    return true;
  }
  return false;
}

// Design passes of every project, newest first.
async function beforeAfter(res, projects) {
  const all = (await Promise.all(projects.map(projectPasses))).flat();
  send(res, 200, all.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name, 'fr')));
}

async function findProject(ctx, id) {
  return ctx.known.find(p => p.id === id) ?? (ctx.known = await discover(await loadConfig())).find(p => p.id === id);
}

async function knownProjects(ctx) {
  if (!ctx.known.length) ctx.known = await discover(await loadConfig());
  return ctx.known;
}

async function withProject(ctx, res, id, fn) {
  const p = await findProject(ctx, id);
  if (!p) return send(res, 404, { error: 'Projet introuvable' });
  return fn(p);
}

async function listProjects(ctx, res) {
  const cfg = await loadConfig();
  ctx.known = await discover(cfg);
  const cats = await readCategories();
  const list = await Promise.all(ctx.known.map(async p => ({
    ...p,
    ...categoryOf(p, cats),
    docCount: (await listDocs(p.dir)).length,
    git: await gitInfo(p.dir),
    note: (await readNotes(p.dir))[0] ?? null,
    editorUrl: p.dir ? `${cfg.editorScheme}://file/${encodeURI(p.dir.replace(/\\/g, '/').replace(/^\//, ''))}` : null,
  })));
  send(res, 200, list);
}

async function stats(ctx, res) {
  if (!ctx.known.length) ctx.known = await discover(await loadConfig());
  const out = {};
  await Promise.all(ctx.known.map(async p => { out[p.id] = await projectStats(p); }));
  send(res, 200, out);
}

async function projectStatus(ctx, p, cfg) {
  const e = procs.get(p.id);
  const open = await portOpen(p.port);
  const { owner, users } = await portOwner(p, open);
  const mine = open && owner !== 'other'; // do not mistake another program on the same port for the project
  autoPreview(ctx.config, p, mine);
  return {
    preview: previewState(p, mine),
    portOwner: owner,
    portUsers: users,
    managed: !!e?.running,
    stale: isStale(p),
    startedAt: e?.running ? e.startedAt : null,
    exitCode: e && !e.running ? e.exitCode : null,
    portOpen: open,
    online: onlineStatus(p.online),
    deploy: deployStatus(p, cfg),
  };
}

async function status(ctx, res) {
  const cfg = await loadConfig(); // re-read so that a token added to the config works without a restart
  const out = {};
  await Promise.all(ctx.known.map(async p => { out[p.id] = await projectStatus(ctx, p, cfg); }));
  send(res, 200, out);
}

async function notes(ctx, req, res, id) {
  const p = await findProject(ctx, id);
  if (!p) return send(res, 404, { error: 'Projet introuvable' });
  if (!p.dir) return send(res, 409, { error: 'Ce projet n\'a pas de dossier local.' });
  if (req.method === 'GET') return send(res, 200, { entries: await readNotes(p.dir) });
  if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée' });
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const { text } = JSON.parse(await readBody(req) || '{}');
  await addNote(p.dir, text);
  send(res, 200, { entries: await readNotes(p.dir) });
}

// Mutations need the header a third-party site cannot send without a (refused) CORS preflight.
const trusted = req => req.headers['x-dashboard'] === '1';

// GET: the user's categories. POST { add } or { delete }: create or remove one.
async function categories(ctx, req, res) {
  if (req.method === 'POST') {
    if (!trusted(req)) return send(res, 403, { error: 'En-tête manquant' });
    const body = JSON.parse(await readBody(req) || '{}');
    if (body.delete) await deleteCategory(String(body.delete));
    else await addCategory(body.add);
  } else if (req.method !== 'GET') {
    return send(res, 405, { error: 'Méthode non autorisée' });
  }
  send(res, 200, { list: (await readCategories()).list });
}

async function projectCategory(ctx, req, res, id) {
  if (!trusted(req)) return send(res, 403, { error: 'En-tête manquant' });
  if (!(await findProject(ctx, id))) return send(res, 404, { error: 'Projet introuvable' });
  const { category } = JSON.parse(await readBody(req) || '{}');
  await setCategory(id, category);
  send(res, 200, { ok: true });
}

async function previewImage(ctx, res, id) {
  const p = await findProject(ctx, id);
  if (!p) return send(res, 404, { error: 'Projet introuvable' });
  let file = path.join(PREVIEW_DIR, `${p.id}.png`);
  if (typeof p.preview === 'string' && p.dir) {
    file = path.resolve(p.dir, p.preview);
    const rel = path.relative(p.dir, file);
    if (rel.startsWith('..') || path.isAbsolute(rel)) return send(res, 403, { error: 'Chemin refusé' });
  }
  if (!existsSync(file)) return send(res, 404, { error: 'Pas d\'aperçu' });
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()];
  if (!type) return send(res, 415, { error: 'Format d\'image non pris en charge' });
  send(res, 200, await readFile(file), type);
}

async function capturePreview(res, p) {
  if (!chromeFound()) return send(res, 409, { error: 'Aucun Chrome trouvé pour les aperçus (voir chromePath dans la config).' });
  const open = await portOpen(p.port);
  const src = previewSource(p, open && (await portOwner(p, open)).owner !== 'other');
  if (!src) return send(res, 409, { error: 'Lancez le projet (ou ajoutez une URL en ligne) pour capturer un aperçu.' });
  retryCapture(p, src);
  send(res, 200, { ok: true });
}

async function claudeTerminal(res, p) {
  if (!p.dir) return send(res, 409, { error: 'Ce projet n\'a pas de dossier local.' });
  await openClaude(p.dir);
  send(res, 200, { ok: true });
}

// Runs in Terminal the backup command the project's git state calls for (push, or create the GitHub repo).
async function backupTerminal(res, p) {
  const run = runnableBackup(p, await gitInfo(p.dir));
  if (!run) return send(res, 409, { error: 'Rien à lancer : ce cas demande un commit (passez par Claude).' });
  await runBackup(p.dir, run.cmd);
  send(res, 200, { ok: true, kind: run.kind });
}

async function projectAction(ctx, req, res, id, action) {
  const p = await findProject(ctx, id);
  if (!p) return send(res, 404, { error: 'Projet introuvable' });
  if (action === 'logs' && req.method === 'GET') {
    const e = procs.get(id);
    return send(res, 200, { logs: e?.logs ?? [], running: !!e?.running });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Méthode non autorisée' });
  // A third-party site cannot send this header without a CORS preflight (refused here).
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  if (action === 'preview') return capturePreview(res, p);
  if (action === 'claude') return claudeTerminal(res, p);
  if (action === 'backup') return backupTerminal(res, p);
  if (action === 'restart') await restartProject(p);
  else if (action === 'start') startProject(p);
  else if (procs.get(id)?.running) stopProject(id);
  else await stopExternal(p);
  send(res, 200, { ok: true });
}
