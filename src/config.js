// Dashboard configuration (dashboard.config.json) and access to the scanned folders.

import os from 'node:os';
import path from 'node:path';
import { readFile, readdir, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CONFIG_PATH = process.env.DASHBOARD_CONFIG || path.join(ROOT, 'dashboard.config.json');
const EXAMPLE_CONFIG = path.join(ROOT, 'dashboard.config.example.json');

export function expandHome(p) {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~\\')) return path.join(os.homedir(), p.slice(2));
  return path.resolve(p);
}

export async function loadConfig() {
  if (!existsSync(CONFIG_PATH)) {
    await copyFile(EXAMPLE_CONFIG, CONFIG_PATH);
    console.log(`→ Config créée à partir de l'exemple : ${CONFIG_PATH} (à adapter)`);
  }
  const raw = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  return {
    port: raw.port ?? 4321,
    roots: (raw.roots ?? []).map(expandHome),
    scanDepth: raw.scanDepth ?? 2,
    editorScheme: raw.editorScheme ?? 'vscode',
    projects: raw.projects ?? [],
    groups: raw.groups ?? {}, // { "Nom du groupe": ["Projet A", "Projet B"] }: projects started together
    chromePath: raw.chromePath ?? null,
    previews: raw.previews ?? true,
    // Host API tokens: never sent to the page. Same variables as the Netlify and Vercel CLIs.
    deployTokens: {
      netlify: raw.tokens?.netlify || process.env.NETLIFY_AUTH_TOKEN || null,
      vercel: raw.tokens?.vercel || process.env.VERCEL_TOKEN || null,
    },
    vercelTeam: raw.vercelTeam ?? null,
  };
}

// Started by launchd, Node can be denied ~/Documents by macOS privacy settings: report it.
export async function rootsHealth(cfg) {
  return Promise.all(cfg.roots.map(async r => {
    try { await readdir(r); return { path: r, ok: true }; }
    catch (e) { return { path: r, ok: false, code: e.code, error: e.message }; }
  }));
}
