// Enlarged preview dialog and manual capture of a preview.

import { $, ago, toast, apiError } from './util.js';
import { state, findProject } from './state.js';
import { loadStatus } from './render.js';

let zoomId = null;

export function openZoom(id) {
  const p = findProject(id), v = state.status[id]?.preview;
  if (!p || !v?.at) return;
  zoomId = id;
  $('#zoom-title').textContent = `${p.name}${v.custom ? '' : ` · ${v.source}, ${ago(new Date(v.at).toISOString())}`}`;
  $('#zoom-img').src = `/api/projects/${id}/preview.png?t=${v.at}`;
  $('#zoom-img').alt = `Aperçu de ${p.name}`;
  $('#zoom-refresh').hidden = !v.possible;
  $('#zoom').showModal();
}

export async function capturePreview(id) {
  const r = await fetch(`/api/projects/${id}/preview`, { method: 'POST', headers: { 'X-Dashboard': '1' } });
  if (!r.ok) toast(await apiError(r));
  else toast('Capture lancée, l’aperçu arrive dans quelques secondes');
  await loadStatus();
}

export function initZoom() {
  $('#zoom-close').addEventListener('click', () => $('#zoom').close());
  $('#zoom-refresh').addEventListener('click', () => { $('#zoom').close(); capturePreview(zoomId); });
}
