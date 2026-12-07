// HTTP routes to edit a project's project.yaml from the dashboard.
// The version (hash of the file) refuses a save when the file changed since the form was opened.

import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { MANIFEST_NAMES } from './discovery.js';
import { parseManifest } from './manifest.js';
import { manifestFields, formValues, updateManifest } from './manifest-write.js';
import { send, readBody } from './http.js';

const versionOf = text => crypto.createHash('sha1').update(text).digest('hex').slice(0, 12);

// The project's manifest file, or a reason why it cannot be edited here.
function manifestFile(p) {
  if (p.source !== 'manifest' || !p.dir) return { error: 'Ce projet est déclaré dans dashboard.config.json : modifiez-le là.' };
  const file = MANIFEST_NAMES.map(n => path.join(p.dir, n)).find(existsSync);
  return file ? { file } : { error: 'project.yaml introuvable.' };
}

async function readManifest(p) {
  const { file, error } = manifestFile(p);
  if (error) return { error };
  const source = await readFile(file, 'utf8');
  try { return { file, source, manifest: parseManifest(source) }; }
  catch (e) { return { error: `project.yaml invalide (${e.message}) : corrigez-le dans l’éditeur.` }; }
}

// GET: { file, version, fields } with the fields as form values.
export async function getManifest(res, p) {
  const m = await readManifest(p);
  if (m.error) return send(res, 409, { error: m.error });
  send(res, 200, { file: m.file.replace(os.homedir(), '~'), version: versionOf(m.source), fields: formValues(m.manifest) });
}

// POST { ...form, version }: rewrites the form keys, keeps the rest of the file.
export async function saveManifest(req, res, p) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return send(res, 400, { error: 'Requête invalide' }); }
  const m = await readManifest(p);
  if (m.error) return send(res, 409, { error: m.error });
  if (body.version !== versionOf(m.source)) return send(res, 409, { error: 'project.yaml a changé depuis l’ouverture du formulaire : rouvrez-le.' });
  let out;
  try { out = updateManifest(m.source, manifestFields(body)); } catch (e) { return send(res, 400, { error: e.message, field: e.field }); }
  const tmp = `${m.file}.tmp`;
  await writeFile(tmp, out, 'utf8');
  await rename(tmp, m.file);
  send(res, 200, { ok: true });
}
