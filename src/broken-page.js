// Page served when the dashboard cannot read its own pages (macOS privacy refusal): it lives in the code,
// so it needs no file. It explains, offers a restart, and reloads as soon as the dashboard is back.

const STYLE = `
  :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: Canvas; color: CanvasText; line-height: 1.5; }
  main { max-width: 520px; padding: 24px; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  p { margin: 0 0 12px; opacity: .8; font-size: 14px; }
  button { font: inherit; font-size: 14px; font-weight: 550; padding: 7px 14px; border-radius: 8px; border: 0; background: #2b59c3; color: #fff; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
  #state { font-size: 13px; margin-top: 12px; }`;

const SCRIPT = `
  const state = document.getElementById('state'), button = document.getElementById('restart');
  button.addEventListener('click', async () => {
    button.disabled = true;
    const r = await fetch('/api/restart', { method: 'POST', headers: { 'X-Dashboard': '1' } }).catch(() => null);
    state.textContent = !r || r.ok ? 'Redémarrage en cours…' : (await r.json().catch(() => ({}))).error || 'Redémarrage impossible.';
  });
  setInterval(async () => {
    const r = await fetch('/api/health').catch(() => null);
    if (r?.ok) location.reload();
  }, 3000);`;

export const brokenPage = code => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dashboard indisponible</title><style>${STYLE}</style></head>
<body><main>
  <h1>Le dashboard ne peut plus lire ses fichiers</h1>
  <p>macOS a retiré à Node l’accès au dossier du dashboard (${code}). Le serveur tourne encore, mais il ne peut plus rien afficher. Un redémarrage suffit en général.</p>
  <p>Si cela revient souvent : Réglages Système › Confidentialité et sécurité › Fichiers et dossiers, puis autorisez <b>node</b> pour le dossier Documents.</p>
  <button id="restart">Redémarrer le dashboard</button>
  <div id="state" role="status">Cette page se recharge seule dès que le dashboard répond à nouveau.</div>
</main><script>${SCRIPT}</script></body></html>`;
