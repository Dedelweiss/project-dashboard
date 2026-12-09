// Last deployment on the host (Netlify / Vercel): badge and link of a card.

import { esc, ago, safeUrl } from './util.js';
import { icon } from './icons.js';

const NAMES = { netlify: 'Netlify', vercel: 'Vercel' };
const TOKEN_HELP = {
  netlify: 'Netlify › User settings › Applications › Personal access tokens',
  vercel: 'Vercel › Account settings › Tokens',
};

function commitTip(d) {
  const parts = [d.at && `Le ${new Date(d.at).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}`,
    d.branch && `Branche ${esc(d.branch)}`, d.commit && esc(d.commit)];
  return parts.filter(Boolean).join('<br>');
}

// [kind, text, tooltip] like the other badges, or null.
export function deployBadge(d) {
  if (!d) return null;
  const host = NAMES[d.provider] ?? d.provider;
  switch (d.state) {
    case 'ready': return ['ok', `${host} : déployé ${ago(d.at)}`, commitTip(d)];
    case 'building': return ['wait', `${host} : déploiement en cours…`, commitTip(d)];
    case 'error': return ['bad', `${host} : échec du déploiement`, [esc(d.error), commitTip(d)].filter(Boolean).join('<br><br>')];
    case 'canceled': return ['off', `${host} : dernier déploiement annulé`, commitTip(d)];
    case 'none': return ['off', `${host} : aucun déploiement en production`];
    case 'loading': return ['wait', `${host} : vérification…`];
    case 'no-token': return ['off', `${host} : jeton à ajouter`,
      `Pour voir le dernier déploiement, ajoutez dans dashboard.config.json :<br><b>"tokens": { "${esc(d.provider)}": "…" }</b><br>Jeton : ${TOKEN_HELP[d.provider] ?? ''}`];
    default: return ['wait', `${host} : état inconnu`, esc(d.error ?? '')];
  }
}

export function deployLink(d) {
  const url = safeUrl(d?.url);
  return url ? `<a class="btn tool" href="${esc(url)}" target="_blank" rel="noopener">${icon('rocket')}Déploiement</a>` : null;
}
