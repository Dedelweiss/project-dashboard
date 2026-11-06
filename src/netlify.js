// Last production deploy of a Netlify site (REST API v1).
// Docs: https://docs.netlify.com/api/get-started/ — GET /api/v1/sites/{site_id}/deploys

const API = 'https://api.netlify.com/api/v1';
const BUILDING = new Set(['new', 'pending_review', 'accepted', 'enqueued', 'building', 'uploading', 'uploaded', 'preparing', 'prepared', 'processing', 'processed', 'retrying']);

function stateOf(s) {
  if (s === 'ready') return 'ready';
  if (s === 'error' || s === 'rejected') return 'error';
  if (BUILDING.has(s)) return 'building';
  return 'canceled'; // skipped, cancelled…
}

async function call(path, token) {
  const r = await fetch(API + path, { headers: { authorization: `Bearer ${token}`, 'user-agent': 'project-dashboard' }, signal: AbortSignal.timeout(8000) });
  if (r.status === 401 || r.status === 403) throw new Error(`jeton Netlify refusé (${r.status})`);
  if (r.status === 404) throw new Error('site Netlify introuvable');
  if (!r.ok) throw new Error(`API Netlify : erreur ${r.status}`);
  return r.json();
}

// site: site name ("bourretos"), domain ("bourretos.netlify.app") or site ID.
export async function netlifyDeploy(site, token) {
  const domain = /^[0-9a-f-]{36}$/.test(site) || site.includes('.') ? site : `${site}.netlify.app`;
  const info = await call(`/sites/${encodeURIComponent(domain)}`, token);
  const [d] = await call(`/sites/${info.id}/deploys?production=true&per_page=1`, token);
  if (!d) return { state: 'none' };
  return {
    state: stateOf(d.state),
    at: d.published_at ?? d.created_at ?? null,
    commit: d.title ?? null,
    branch: d.branch ?? null,
    url: `https://app.netlify.com/sites/${info.name}/deploys/${d.id}`,
    error: d.error_message ?? null,
  };
}
