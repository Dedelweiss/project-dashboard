// Tab icon and title: four tiles (the dashboard); a green dot when at least one project runs.

import { $ } from './util.js';
import { state } from './state.js';
import { isRunning } from './model.js';

const darkQuery = matchMedia('(prefers-color-scheme: dark)');

function faviconSvg(running) {
  const dark = darkQuery.matches;
  const ink = dark ? '#ecebe6' : '#1c1c1a';
  const dot = running
    ? `<circle cx="25" cy="25" r="7.5" fill="${dark ? '#121211' : '#ffffff'}"/><circle cx="25" cy="25" r="5.5" fill="#1d8f4e"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
    <rect x="2" y="2" width="12.5" height="12.5" rx="3.5" fill="${ink}"/>
    <rect x="17.5" y="2" width="12.5" height="12.5" rx="3.5" fill="#2a78d6"/>
    <rect x="2" y="17.5" width="12.5" height="12.5" rx="3.5" fill="${ink}" opacity=".55"/>
    <rect x="17.5" y="17.5" width="12.5" height="12.5" rx="3.5" fill="${ink}" opacity="${running ? 0 : 0.25}"/>${dot}</svg>`;
}

let lastIcon = null;
export function updateTabIcon() {
  const n = state.projects.filter(isRunning).length;
  const key = `${n > 0}|${darkQuery.matches}`;
  document.title = n ? `(${n}) Mes projets` : 'Mes projets';
  if (key === lastIcon) return;
  lastIcon = key;
  $('#favicon').href = `data:image/svg+xml,${encodeURIComponent(faviconSvg(n > 0))}`;
}

export function initFavicon() {
  darkQuery.addEventListener('change', updateTabIcon);
  updateTabIcon();
}
