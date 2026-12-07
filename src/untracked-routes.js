// HTTP routes for the folders without project.yaml: list them, and add one to the dashboard.

import { loadConfig } from './config.js';
import { discover } from './discovery.js';
import { send, readBody } from './http.js';
import { findUntracked, suggestFields, createManifest } from './untracked.js';
import { freePort } from './start-detect.js';
import { portOpen } from './processes.js';

async function candidates(ctx) {
  const cfg = await loadConfig();
  ctx.known = await discover(cfg);
  return findUntracked(cfg, ctx.known);
}

// GET: [{ id, folder, dir, suggested }]
export async function untracked(ctx, res) {
  const list = await candidates(ctx);
  const declared = new Set(ctx.known.map(p => p.port).filter(Boolean));
  const pickPort = port => freePort(port, declared, portOpen);
  send(res, 200, await Promise.all(list.map(async f => ({ ...f, suggested: await suggestFields(f.dir, pickPort) }))));
}

// POST { name, description, stage, tags, start, port, online, next }: writes the folder's project.yaml.
// The folder is looked up by id among the current candidates, so no arbitrary path can be written to.
export async function addUntracked(ctx, req, res, id) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const folder = (await candidates(ctx)).find(f => f.id === id);
  if (!folder) return send(res, 404, { error: 'Dossier introuvable ou déjà suivi.' });
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return send(res, 400, { error: 'Requête invalide' }); }
  try {
    await createManifest(folder.dir, body);
  } catch (e) {
    return send(res, e.code ? 500 : 400, { error: e.message, field: e.field });
  }
  ctx.known = await discover(await loadConfig());
  send(res, 200, { ok: true, id: folder.id });
}
