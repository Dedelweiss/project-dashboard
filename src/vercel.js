// Last production deployment of a Vercel project (REST API).
// Docs: https://vercel.com/docs/rest-api/deployments/list-deployments — GET /v6/deployments

const API = 'https://api.vercel.com';
const STATES = { READY: 'ready', ERROR: 'error', CANCELED: 'canceled' }; // others = building / queued

// project: project name or ID; team: team ID or slug, for projects owned by a team.
export async function vercelDeploy(project, token, team) {
  const q = new URLSearchParams({ projectId: project, target: 'production', limit: '1' });
  if (team) q.set(team.startsWith('team_') ? 'teamId' : 'slug', team);
  const r = await fetch(`${API}/v6/deployments?${q}`, { headers: { authorization: `Bearer ${token}`, 'user-agent': 'project-dashboard' }, signal: AbortSignal.timeout(8000) });
  if (r.status === 401 || r.status === 403) throw new Error(`jeton Vercel refusé (${r.status})${team ? '' : ' — projet d\'équipe ? renseignez vercelTeam'}`);
  if (r.status === 404) throw new Error('projet Vercel introuvable');
  if (!r.ok) throw new Error(`API Vercel : erreur ${r.status}`);
  const [d] = (await r.json()).deployments ?? [];
  if (!d) return { state: 'none' };
  const state = d.readyState ?? d.state;
  return {
    state: STATES[state] ?? 'building',
    at: new Date(d.ready ?? d.createdAt ?? d.created).toISOString(),
    commit: d.meta?.githubCommitMessage ?? d.meta?.gitlabCommitMessage ?? null,
    branch: d.meta?.githubCommitRef ?? d.meta?.gitlabCommitRef ?? null,
    url: d.inspectorUrl ?? (d.url ? `https://${d.url}` : null),
    error: state === 'ERROR' ? (d.errorMessage ?? 'la construction a échoué') : null,
  };
}
