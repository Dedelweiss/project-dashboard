#!/usr/bin/env node
// Démarre le dashboard automatiquement à l'ouverture de session.
//   macOS : agent launchd (~/Library/LaunchAgents)
//   Linux : service systemd utilisateur (~/.config/systemd/user)
// Usage : node tools/agent.js install | uninstall | status

import os from 'node:os';
import path from 'node:path';
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LABEL = 'local.project-dashboard';
const action = process.argv[2] ?? 'status';
const home = os.homedir();

async function port() {
  try { return JSON.parse(await readFile(path.join(ROOT, 'dashboard.config.json'), 'utf8')).port ?? 4321; } catch { return 4321; }
}

function sh(cmd, args, { quiet = false } = {}) {
  try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: quiet ? 'pipe' : ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { if (!quiet) throw e; return null; }
}

// process.execPath est le binaire résolu (ex. /opt/homebrew/Cellar/node/26.7.0/bin/node) : il disparaît
// au prochain `brew upgrade node`. On préfère le lien stable du gestionnaire s'il pointe vers le même Node.
function stableNode() {
  const real = process.execPath;
  const candidates = ['/opt/homebrew/bin/node', '/usr/local/bin/node', '/home/linuxbrew/.linuxbrew/bin/node'];
  for (const c of candidates) {
    try { if (existsSync(c) && realpathSync(c) === realpathSync(real)) return c; } catch { /* lien cassé */ }
  }
  if (/\/Cellar\//.test(real)) {
    const link = candidates.find(c => existsSync(c));
    if (link) return link;
  }
  return real;
}
const NODE = stableNode();

const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- macOS ----------
const plistPath = path.join(home, 'Library', 'LaunchAgents', `${LABEL}.plist`);
const logPath = path.join(home, 'Library', 'Logs', 'project-dashboard.log');
const domain = `gui/${process.getuid?.()}`;

async function macInstall() {
  // launchd démarre avec un PATH minimal : on fige celui du terminal pour trouver npm, npx, python3, git…
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array><string>${xml(NODE)}</string><string>${xml(path.join(ROOT, 'server.js'))}</string></array>
  <key>WorkingDirectory</key><string>${xml(ROOT)}</string>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${xml(process.env.PATH)}</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>${xml(logPath)}</string>
  <key>StandardErrorPath</key><string>${xml(logPath)}</string>
</dict>
</plist>
`;
  await mkdir(path.dirname(plistPath), { recursive: true });
  await mkdir(path.dirname(logPath), { recursive: true });
  sh('launchctl', ['bootout', `${domain}/${LABEL}`], { quiet: true }); // ancienne version éventuelle
  await writeFile(plistPath, plist);
  sh('launchctl', ['bootstrap', domain, plistPath]);
  console.log(`✓ Le dashboard démarrera à chaque ouverture de session (http://localhost:${await port()}).`);
  console.log(`  Node : ${NODE}`);
  console.log(`  Logs : ${logPath}`);
  console.log('');
  console.log('  Si la page reste vide : macOS peut refuser à Node l\'accès à ~/Documents quand il est lancé');
  console.log('  en arrière-plan. Réglages Système > Confidentialité et sécurité > Fichiers et dossiers');
  console.log('  (ou Accès complet au disque) : autorisez « node », puis relancez : npm run agent:install');
}

function macUninstall() {
  sh('launchctl', ['bootout', `${domain}/${LABEL}`], { quiet: true });
  return rm(plistPath, { force: true }).then(() => console.log('✓ Démarrage automatique désactivé.'));
}

async function macStatus() {
  if (!existsSync(plistPath)) return console.log('Démarrage automatique : non installé (npm run agent:install).');
  const out = sh('launchctl', ['print', `${domain}/${LABEL}`], { quiet: true });
  const state = out?.match(/state = (\S+)/)?.[1] ?? 'inconnu';
  const pid = out?.match(/pid = (\d+)/)?.[1];
  console.log(`Démarrage automatique : installé · état ${state}${pid ? ` · pid ${pid}` : ''}`);
  const node = (await readFile(plistPath, 'utf8')).match(/<array><string>([^<]+)<\/string>/)?.[1];
  if (node && !existsSync(node)) console.log(`⚠ Node introuvable (${node}) : relancez npm run agent:install`);
  console.log(`URL : http://localhost:${await port()} · logs : ${logPath}`);
}

// ---------- Linux ----------
const unitPath = path.join(home, '.config', 'systemd', 'user', 'project-dashboard.service');

async function linuxInstall() {
  const unit = `[Unit]
Description=Dashboard projets

[Service]
ExecStart=${NODE} ${path.join(ROOT, 'server.js')}
WorkingDirectory=${ROOT}
Environment=PATH=${process.env.PATH}
Restart=on-failure

[Install]
WantedBy=default.target
`;
  await mkdir(path.dirname(unitPath), { recursive: true });
  await writeFile(unitPath, unit);
  sh('systemctl', ['--user', 'daemon-reload']);
  sh('systemctl', ['--user', 'enable', '--now', 'project-dashboard.service']);
  console.log(`✓ Le dashboard démarrera à chaque ouverture de session (http://localhost:${await port()}).`);
  console.log('  Logs : journalctl --user -u project-dashboard -f');
}

async function linuxUninstall() {
  sh('systemctl', ['--user', 'disable', '--now', 'project-dashboard.service'], { quiet: true });
  await rm(unitPath, { force: true });
  sh('systemctl', ['--user', 'daemon-reload'], { quiet: true });
  console.log('✓ Démarrage automatique désactivé.');
}

function linuxStatus() {
  if (!existsSync(unitPath)) return console.log('Démarrage automatique : non installé (npm run agent:install).');
  console.log(sh('systemctl', ['--user', 'status', 'project-dashboard.service', '--no-pager'], { quiet: true }) ?? 'Service installé, état inconnu.');
}

// ---------- Aiguillage ----------
const impl = {
  darwin: { install: macInstall, uninstall: macUninstall, status: macStatus },
  linux: { install: linuxInstall, uninstall: linuxUninstall, status: linuxStatus },
}[process.platform];

if (!impl) {
  console.error('Démarrage automatique disponible sur macOS et Linux uniquement.');
  console.error('Sous Windows : raccourci vers « npm start » dans le dossier shell:startup.');
  process.exit(1);
}
if (!impl[action]) {
  console.error('Usage : node tools/agent.js install | uninstall | status');
  process.exit(1);
}
try { await impl[action](); }
catch (e) { console.error(`Échec : ${e.stderr?.trim() || e.message}`); process.exit(1); }
