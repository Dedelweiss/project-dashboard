// Health of the dashboard itself: can it read its files and the scanned folders, and restart on request.

import { loadConfig, rootsHealth } from './config.js';
import { chromeFound } from './previews.js';
import { shutdown } from './processes.js';
import { selfCheck, supervised } from './selfcheck.js';
import { send } from './http.js';

// 503 when the dashboard cannot read its own files, so that a status-based check sees it as down.
export async function health(res) {
  const self = await selfCheck();
  if (!self.ok) return send(res, 503, { ok: false, self, canRestart: supervised() });
  send(res, 200, { ok: true, canRestart: supervised(), roots: await rootsHealth(await loadConfig()), previews: !!chromeFound(), node: process.version });
}

// Exits with an error: launchd starts the dashboard again, and the projects it ran are resumed.
export function restart(req, res) {
  if (req.headers['x-dashboard'] !== '1') return send(res, 403, { error: 'En-tête manquant' });
  if (!supervised()) return send(res, 409, { error: 'Dashboard lancé à la main : relancez-le avec npm start (démarrage automatique : npm run agent:install).' });
  send(res, 200, { ok: true });
  shutdown(1);
}
