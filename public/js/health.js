// Warning banners when a scanned folder is missing or blocked by macOS.

import { $, esc } from './util.js';

const banner = r => (r.code === 'EPERM' || r.code === 'EACCES'
  ? `<div class="banner"><b>Accès refusé à ${esc(r.path)}.</b> macOS bloque Node pour ce dossier (fréquent quand le dashboard démarre en arrière-plan). Réglages Système › Confidentialité et sécurité › Fichiers et dossiers (ou Accès complet au disque) : autorisez <b>node</b>, puis <code>npm run agent:install</code>.</div>`
  : `<div class="banner"><b>Dossier introuvable : ${esc(r.path)}.</b> Vérifiez <code>roots</code> dans dashboard.config.json.</div>`);

export async function loadHealth() {
  try {
    const { roots = [] } = await (await fetch('/api/health')).json();
    $('#health').innerHTML = roots.filter(r => !r.ok).map(banner).join('');
  } catch { /* server stopped */ }
}
