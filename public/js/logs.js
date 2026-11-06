// Logs dialog of a project started from the dashboard (refreshed while open).

import { $ } from './util.js';
import { findProject } from './state.js';

let logsTimer = null;

async function refreshLogs(id) {
  const body = $('#logs-body');
  const atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 40;
  const { logs } = await (await fetch(`/api/projects/${id}/logs`)).json();
  body.textContent = logs.length ? logs.join('\n') : 'Aucun log — le projet n’a pas été lancé depuis le dashboard.';
  if (atBottom) body.scrollTop = body.scrollHeight;
}

export function openLogs(id) {
  const p = findProject(id);
  $('#logs-title').textContent = `Logs · ${p?.name ?? ''}`;
  $('#logs-body').textContent = '…';
  $('#logs').showModal();
  refreshLogs(id).then(() => { const b = $('#logs-body'); b.scrollTop = b.scrollHeight; });
  logsTimer = setInterval(() => refreshLogs(id), 1500);
}

export function initLogs() {
  $('#logs').addEventListener('close', () => clearInterval(logsTimer));
  $('#logs-close').addEventListener('click', () => $('#logs').close());
}
