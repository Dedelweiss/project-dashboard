// Tells when the dashboard server stops answering or can no longer read its files: a banner says what
// happened, since when the page is out of date, and offers a restart when the server can do it.

import { $, esc, toast, apiError } from './util.js';

const FAILURES_BEFORE_BANNER = 3; // status is polled every 2 s: about 6 s of failures
let failures = 0, lastOk = Date.now(), down = false, onBack = () => {};

const since = () => new Date(lastOk).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const restartButton = '<button class="primary" data-restart>Redémarrer le dashboard</button>';

const MESSAGES = {
  stopped: () => `<div><b>Le dashboard ne répond plus.</b> Le serveur est arrêté : ce que vous voyez date de ${since()}.
    Relancez-le avec <code>npm start</code> dans son dossier ; avec le démarrage automatique, il revient seul.</div>`,
  denied: h => `<div><b>Le dashboard ne peut plus lire ses fichiers.</b> macOS a retiré à Node l’accès à son dossier (${esc(h.self?.code ?? '?')}) : ce que vous voyez date de ${since()}.
    ${h.canRestart ? 'Un redémarrage suffit en général ; il se fait aussi seul au bout de quelques minutes.' : 'Relancez-le avec <code>npm start</code> dans son dossier.'}</div>${h.canRestart ? restartButton : ''}`,
  error: h => `<div><b>Le dashboard répond en erreur.</b> Ce que vous voyez date de ${since()}.</div>${h.canRestart ? restartButton : ''}`,
};

// Why the status calls fail: server stopped, own files refused by macOS, or another error.
async function diagnose() {
  let r;
  try { r = await fetch('/api/health'); } catch { return MESSAGES.stopped(); }
  const h = await r.json().catch(() => ({}));
  return h.self && !h.self.ok ? MESSAGES.denied(h) : MESSAGES.error(h);
}

async function showBanner() {
  const html = await diagnose();
  if (!down) return; // back while diagnosing
  const box = $('#server-state');
  if (box.dataset.restarting) return;
  box.innerHTML = `<div class="banner server" role="alert">${html}</div>`;
}

export function serverFailed() {
  failures++;
  if (failures < FAILURES_BEFORE_BANNER) return;
  down = true;
  document.body.classList.add('server-down');
  if (failures === FAILURES_BEFORE_BANNER || failures % 15 === 0) showBanner(); // then again every 30 s, in case the cause changed
}

export function serverOk() {
  failures = 0;
  lastOk = Date.now();
  if (!down) return;
  down = false;
  document.body.classList.remove('server-down');
  const box = $('#server-state');
  box.innerHTML = '';
  delete box.dataset.restarting;
  toast('Dashboard de nouveau disponible');
  onBack();
}

async function restart() {
  const box = $('#server-state');
  const r = await fetch('/api/restart', { method: 'POST', headers: { 'X-Dashboard': '1' } }).catch(() => null);
  if (r && !r.ok) return toast(await apiError(r));
  box.dataset.restarting = '1';
  box.innerHTML = '<div class="banner server" role="status"><span class="spin"></span><div><b>Redémarrage du dashboard…</b> La page se met à jour dès qu’il répond.</div></div>';
}

// back: called when the server answers again, to reload what the page shows.
export function initServerState(back) {
  onBack = back;
  $('#server-state').addEventListener('click', e => { if (e.target.closest('[data-restart]')) restart(); });
}
