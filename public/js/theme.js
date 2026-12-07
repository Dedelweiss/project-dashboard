// Theme button: follows the system, or forces light or dark (remembered on this browser).

import { $ } from './util.js';
import { icon } from './icons.js';

const ORDER = ['auto', 'light', 'dark'];
const LABELS = { auto: ['monitor', 'Thème : comme le système'], light: ['sun', 'Thème : clair'], dark: ['moon', 'Thème : sombre'] };
const current = () => document.documentElement.dataset.theme ?? 'auto';

function draw() {
  const [name, label] = LABELS[current()];
  const b = $('#theme');
  b.innerHTML = icon(name);
  b.title = `${label} (cliquer pour changer)`;
  b.setAttribute('aria-label', label);
}

function cycle() {
  const next = ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length];
  if (next === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = next;
  try { if (next === 'auto') localStorage.removeItem('theme'); else localStorage.setItem('theme', next); } catch { /* not remembered */ }
  draw();
}

export function initTheme() {
  draw();
  $('#theme').addEventListener('click', cycle);
}
