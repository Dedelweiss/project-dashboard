// Tab icon and title: two ridges on a near-black tile, like the top of "Aujourd'hui";
// the front ridge turns orange when at least one project runs. public/favicon.svg is the idle version.

import { state } from './state.js';
import { isRunning } from './model.js';

const BACK = 'M4 21 C8 21 9 13 13 13 S18 18 21 16 S25 11 28 11';
const FRONT = 'M4 26 C7 26 9 19 12.5 19 S16 23 19 21 S23 15 25.5 15 S28 22 28 26';

export function faviconSvg(running) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#0e1013"/>
  <path d="${BACK}" fill="none" stroke="#a3a8b0" stroke-width="2" stroke-linecap="round"/>
  <path d="${FRONT} Z" fill="#0e1013"/>
  <path d="${FRONT}" fill="none" stroke="${running ? '#ff6a2b' : '#eceef1'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

let lastIcon = null;
export function updateTabIcon() {
  const n = state.projects.filter(isRunning).length;
  document.title = n ? `(${n}) Mes projets` : 'Mes projets';
  if (lastIcon === n > 0) return;
  lastIcon = n > 0;
  document.getElementById('favicon').href = `data:image/svg+xml,${encodeURIComponent(faviconSvg(n > 0))}`;
}

export function initFavicon() {
  updateTabIcon();
}
