// Availability of the online version of a project.

const ONLINE_TTL = 60_000;
const onlineCache = new Map();

// 404/410 at the root: the host answers but there is no site at this address (wrong URL, deleted site).
const MISSING = new Set([404, 410]);

export async function checkOnline(url) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'project-dashboard' } });
    r.body?.cancel().catch(() => {});
    const missing = MISSING.has(r.status);
    return { up: r.status < 500 && !missing, missing, code: r.status };
  } catch {
    return { up: false, missing: false, code: null };
  }
}

// Returns the last known value and refreshes it in the background when stale.
export function onlineStatus(url) {
  if (!url) return null;
  let entry = onlineCache.get(url);
  if (!entry) { entry = { at: 0, value: null, pending: false }; onlineCache.set(url, entry); }
  if (!entry.pending && Date.now() - entry.at > ONLINE_TTL) {
    entry.pending = true;
    checkOnline(url).then(v => { entry.value = v; entry.at = Date.now(); entry.pending = false; });
  }
  return entry.value;
}
