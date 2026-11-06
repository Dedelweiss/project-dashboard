// Last deployment of a project on its host (Netlify or Vercel), cached and refreshed in the background.

import path from 'node:path';
import { readFileSync } from 'node:fs';
import { netlifyDeploy } from './netlify.js';
import { vercelDeploy } from './vercel.js';

const TTL = 60_000;
const TTL_BUILDING = 10_000;
const FETCHERS = { netlify: netlifyDeploy, vercel: vercelDeploy };
const cache = new Map(); // "provider:target" -> { at, value, pending }

function hostOf(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}

// .vercel/project.json, written by `vercel link`.
function linkedVercel(dir) {
  if (!dir) return null;
  try {
    const { projectId, orgId } = JSON.parse(readFileSync(path.join(dir, '.vercel', 'project.json'), 'utf8'));
    return projectId ? { target: projectId, team: orgId?.startsWith('team_') ? orgId : null } : null;
  } catch { return null; }
}

// Which host and which site/project: explicit key in project.yaml, else the online URL, else `vercel link`.
export function deployTarget(p) {
  if (p.netlify) return { provider: 'netlify', target: String(p.netlify) };
  if (p.vercel) return { provider: 'vercel', target: String(p.vercel) };
  const host = hostOf(p.online);
  if (host.endsWith('.netlify.app')) return { provider: 'netlify', target: host };
  if (host.endsWith('.vercel.app')) return { provider: 'vercel', target: host.slice(0, -'.vercel.app'.length) };
  const linked = linkedVercel(p.dir);
  return linked ? { provider: 'vercel', ...linked } : null;
}

async function refresh(entry, t, cfg) {
  const token = cfg.deployTokens[t.provider];
  const team = t.team ?? cfg.vercelTeam;
  try { entry.value = { ...(await FETCHERS[t.provider](t.target, token, team)) }; }
  catch (e) { entry.value = { state: 'unknown', error: e.message }; }
  entry.at = Date.now();
  entry.pending = false;
}

// Returns the last known state at once ({ provider, state, … }), or null if the project is not hosted.
export function deployStatus(p, cfg) {
  const t = deployTarget(p);
  if (!t) return null;
  if (!cfg.deployTokens[t.provider]) return { provider: t.provider, state: 'no-token' };
  const key = `${t.provider}:${t.target}`;
  let entry = cache.get(key);
  if (!entry) { entry = { at: 0, value: null, pending: false }; cache.set(key, entry); }
  const ttl = entry.value?.state === 'building' ? TTL_BUILDING : TTL;
  if (!entry.pending && Date.now() - entry.at > ttl) {
    entry.pending = true;
    refresh(entry, t, cfg);
  }
  return { provider: t.provider, state: 'loading', ...entry.value };
}
