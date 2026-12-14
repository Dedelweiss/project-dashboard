// HTTP side of the Formations page. Writes need the X-Dashboard header (no third-party site can send it).

import { send, readBody } from './http.js';
import { readLearning, setStep, addStep, setObtained, LearningError } from './learning.js';

const ACTIONS = { step: setStep, 'add-step': addStep, obtained: setObtained };

export async function getLearning(res) {
  send(res, 200, await readLearning());
}

export async function postLearning(req, res, action) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  const run = ACTIONS[action];
  if (!run) return send(res, 404, { error: 'Introuvable' });
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return send(res, 400, { error: 'Requête illisible' }); }
  try { send(res, 200, await run(body)); } catch (err) {
    if (err instanceof LearningError) return send(res, 400, { error: err.message });
    throw err;
  }
}
