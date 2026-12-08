// Opens Terminal.app in a project folder (macOS): with Claude Code (same command as `atelier claude`),
// or to run a backup command chosen by the server.

import { execFile } from 'node:child_process';

export const shellQuote = s => `'${String(s).replace(/'/g, `'\\''`)}'`;

// The API key is removed so that Claude Code uses the claude.ai subscription, never pay-per-use billing.
export const claudeCommand = dir => `cd ${shellQuote(dir)} && env -u ANTHROPIC_API_KEY -u ANTHROPIC_AUTH_TOKEN claude`;

// JSON string escaping (\" and \\) is valid AppleScript string escaping.
export const terminalScript = command => `tell application "Terminal"\n  do script ${JSON.stringify(command)}\n  activate\nend tell`;

export const inFolder = (dir, command) => `cd ${shellQuote(dir)} && ${command}`;

function runInTerminal(command) {
  if (process.platform !== 'darwin') return Promise.reject(new Error('Disponible sur macOS uniquement (Terminal).'));
  return new Promise((resolve, reject) =>
    execFile('osascript', ['-e', terminalScript(command)], { timeout: 10_000 }, err =>
      (err ? reject(new Error('Impossible d’ouvrir Terminal.')) : resolve())));
}

export const openClaude = dir => runInTerminal(claudeCommand(dir));

// The command comes from runnableBackup() on the server, never from the request.
export const runBackup = (dir, command) => runInTerminal(inFolder(dir, command));
