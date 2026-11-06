// Deployment status: host detection and mapping of the Netlify / Vercel API answers (fetch is mocked).

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { netlifyDeploy } from '../src/netlify.js';
import { vercelDeploy } from '../src/vercel.js';
import { deployTarget, deployStatus } from '../src/deploys.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

// Answers by URL prefix; records the calls.
function mockFetch(routes) {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url: String(url), auth: opts?.headers?.authorization });
    const hit = Object.entries(routes).find(([prefix]) => String(url).startsWith(prefix));
    if (!hit) return new Response('{}', { status: 404 });
    const [status, body] = hit[1];
    return new Response(JSON.stringify(body), { status });
  };
  return calls;
}

const project = over => ({ id: 'x', online: null, dir: null, netlify: null, vercel: null, ...over });

test('host is detected from the online URL or explicit keys', () => {
  assert.deepEqual(deployTarget(project({ online: 'https://bourretos.netlify.app' })), { provider: 'netlify', target: 'bourretos.netlify.app' });
  assert.deepEqual(deployTarget(project({ online: 'https://folio.vercel.app/x' })), { provider: 'vercel', target: 'folio' });
  assert.deepEqual(deployTarget(project({ online: 'https://example.com', vercel: 'folio' })), { provider: 'vercel', target: 'folio' });
  assert.equal(deployTarget(project({ online: 'https://claude.ai/artifact/abc' })), null);
});

test('netlify: resolves the site, then maps the last production deploy', async () => {
  const calls = mockFetch({
    'https://api.netlify.com/api/v1/sites/bourretos.netlify.app': [200, { id: 'site-1', name: 'bourretos' }],
    'https://api.netlify.com/api/v1/sites/site-1/deploys': [200, [{ id: 'd1', state: 'ready', published_at: '2026-11-01T10:00:00Z', title: 'Fix', branch: 'main' }]],
  });
  const d = await netlifyDeploy('bourretos', 'tok');
  assert.deepEqual(d, { state: 'ready', at: '2026-11-01T10:00:00Z', commit: 'Fix', branch: 'main', url: 'https://app.netlify.com/sites/bourretos/deploys/d1', error: null });
  assert.match(calls[1].url, /production=true&per_page=1/);
  assert.equal(calls[0].auth, 'Bearer tok');
});

test('netlify: building, error and refused token', async () => {
  mockFetch({ 'https://api.netlify.com/api/v1/sites/s.netlify.app': [200, { id: 'i', name: 's' }], 'https://api.netlify.com/api/v1/sites/i/deploys': [200, [{ id: 'd', state: 'building' }]] });
  assert.equal((await netlifyDeploy('s', 't')).state, 'building');
  mockFetch({ 'https://api.netlify.com/api/v1/sites/s.netlify.app': [200, { id: 'i', name: 's' }], 'https://api.netlify.com/api/v1/sites/i/deploys': [200, [{ id: 'd', state: 'error', error_message: 'Build failed' }]] });
  const err = await netlifyDeploy('s', 't');
  assert.equal(err.state, 'error');
  assert.equal(err.error, 'Build failed');
  mockFetch({ 'https://api.netlify.com': [401, {}] });
  await assert.rejects(netlifyDeploy('s', 'bad'), /jeton Netlify refusé/);
});

test('vercel: maps readyState, passes the team, reports errors', async () => {
  const calls = mockFetch({ 'https://api.vercel.com/v6/deployments': [200, { deployments: [{ readyState: 'READY', ready: 1762423200000, inspectorUrl: 'https://vercel.com/me/folio/abc', meta: { githubCommitMessage: 'Ship', githubCommitRef: 'main' } }] }] });
  const d = await vercelDeploy('folio', 'tok', 'team_123');
  assert.equal(d.state, 'ready');
  assert.equal(d.commit, 'Ship');
  assert.equal(d.url, 'https://vercel.com/me/folio/abc');
  assert.match(calls[0].url, /projectId=folio&target=production&limit=1&teamId=team_123/);
  mockFetch({ 'https://api.vercel.com/v6/deployments': [200, { deployments: [{ readyState: 'BUILDING', createdAt: 1762423200000 }] }] });
  assert.equal((await vercelDeploy('folio', 'tok')).state, 'building');
  mockFetch({ 'https://api.vercel.com/v6/deployments': [200, { deployments: [{ readyState: 'ERROR', createdAt: 1762423200000 }] }] });
  assert.equal((await vercelDeploy('folio', 'tok')).state, 'error');
  mockFetch({ 'https://api.vercel.com/v6/deployments': [200, { deployments: [] }] });
  assert.equal((await vercelDeploy('folio', 'tok')).state, 'none');
});

test('status: no token means no API call; then loading, then the cached value', async () => {
  const calls = mockFetch({ 'https://api.vercel.com/v6/deployments': [200, { deployments: [{ readyState: 'READY', ready: 1762423200000 }] }] });
  const p = project({ vercel: 'cache-test' });
  assert.deepEqual(deployStatus(p, { deployTokens: {} }), { provider: 'vercel', state: 'no-token' });
  assert.equal(calls.length, 0);
  const cfg = { deployTokens: { vercel: 'tok' }, vercelTeam: null };
  assert.equal(deployStatus(p, cfg).state, 'loading');
  await new Promise(r => setTimeout(r, 20));
  assert.equal(deployStatus(p, cfg).state, 'ready');
  assert.equal(calls.length, 1);
});
