// Launch groups (several projects started together, declared in dashboard.config.json) and "stop everything".

import { $, esc, toast, apiError, getJson } from './util.js';
import { state } from './state.js';
import { loadStatus } from './render.js';
import { icon } from './icons.js';

const post = (url, body = {}) => fetch(url, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

function groupButton(g) {
  const tip = `${g.projects.join(', ') || 'Aucun projet reconnu'}${g.missing.length ? ` — introuvable : ${g.missing.join(', ')}` : ''}`;
  return `<button class="tool" data-group="${esc(g.name)}" title="${esc(tip)}">${icon('play')}${esc(g.name)} <span class="n">${g.projects.length}</span></button>`;
}

// The "Groupes" menu above the list; hidden when the config declares none.
export async function loadGroups() {
  let groups = [];
  try { groups = await getJson('/api/groups'); } catch { /* reported by the status polling */ }
  $('#groups').hidden = !groups.length;
  $('#groups .menu').innerHTML = groups.map(groupButton).join('');
}

async function startGroup(name) {
  const r = await post('/api/groups/start', { name });
  if (!r.ok) return toast(await apiError(r));
  const { started, failed } = await r.json();
  toast(`${name} : ${plural(started.length, 'projet lancé', 'projets lancés')}${failed.length ? ` · impossible : ${failed.join(', ')}` : ''}`);
  await loadStatus();
}

// Only what the dashboard started: a project launched from a terminal is left alone.
async function stopAll() {
  const n = state.projects.filter(p => state.status[p.id]?.managed).length;
  if (!n || !confirm(`Arrêter ${n > 1 ? `les ${n} projets lancés` : 'le projet lancé'} depuis le dashboard ?`)) return;
  const r = await post('/api/stop-all');
  if (!r.ok) return toast(await apiError(r));
  toast(plural((await r.json()).stopped, 'projet arrêté', 'projets arrêtés'));
  await loadStatus();
}

export function initGroups() {
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-group]');
    if (g) return startGroup(g.dataset.group);
    if (e.target.closest('[data-stop-all]')) stopAll();
  });
  loadGroups();
}
