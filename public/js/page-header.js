// Header of the Docs and Journal pages: the same theme button and view keys as the main page,
// so the three pages behave as one tool. The main page wires its own (palette, rescan, more keys).

import { initTheme } from './theme.js';

const GO = { a: '/#aujourdhui', t: '/#tous' };
const typing = e => e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]');

export function initPageHeader() {
  initTheme();
  document.addEventListener('keydown', e => {
    if (typing(e) || !GO[e.key]) return;
    e.preventDefault();
    location.href = GO[e.key];
  });
}
