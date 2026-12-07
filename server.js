#!/usr/bin/env node
// Local project mini-dashboard.
// Scans folders for project.yaml, shows git state, checks online versions,
// and starts/stops local projects. Modules live in src/, the page in public/.

import http from 'node:http';
import { loadConfig } from './src/config.js';
import { installShutdownHandlers, shutdown } from './src/processes.js';
import { initPreviews, chromeFound } from './src/previews.js';
import { createHandler } from './src/routes.js';
import { saveRunning, resumeProjects } from './src/resume.js';
import { startWatchdog, supervised, mayAutoRestart } from './src/selfcheck.js';

installShutdownHandlers(saveRunning);
const config = await loadConfig();
await initPreviews(config);

const server = http.createServer(createHandler(config));

server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`Le port ${config.port} est déjà utilisé : le dashboard tourne sans doute déjà (http://localhost:${config.port}).`);
    process.exit(0); // "normal" exit: launchd does not restart in a loop
  }
  throw e;
});

// macOS can withdraw the access to the dashboard's folder while it runs: restart instead of answering errors.
startWatchdog({
  onBroken: r => {
    const restart = supervised() && mayAutoRestart();
    console.error(`Accès refusé à ${r.path} (${r.code}) : le dashboard ne peut plus lire ses fichiers.${restart ? ' Redémarrage.' : ''}`);
    if (restart) shutdown(1);
  },
});

server.listen(config.port, '127.0.0.1', async () => {
  const chromePath = chromeFound();
  console.log(`Dashboard projets : http://localhost:${config.port}`);
  console.log(`Dossiers scannés : ${config.roots.join(', ') || '(aucun — voir dashboard.config.json)'}`);
  console.log(`Aperçus : ${chromePath ? `via ${chromePath}`
    : typeof WebSocket === 'undefined' ? `désactivés (Node 22 ou plus requis, vous avez ${process.version})` : 'désactivés (aucun Chrome trouvé)'}`);
  const resumed = await resumeProjects(config);
  if (resumed.length) console.log(`Projets relancés après le redémarrage : ${resumed.join(', ')}`);
});
