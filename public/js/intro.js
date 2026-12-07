// First-load animations, played once: the cards rise in turn, the figures count up, the activity bars grow.
// Nothing moves when the system asks for reduced motion.

import { compact, whole } from './util.js';

const CARDS_INTRO = 900, OVERVIEW_INTRO = 900, COUNT_UP = 600, STAGGER = 40;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let cardsStart = 0, overviewDone = false;

// Called after each redraw of the list: a redraw during the intro (the stats arriving) carries on the
// animation where it was, thanks to a negative delay, instead of starting it again.
export function introCards() {
  if (calm()) return;
  const cards = document.querySelectorAll('.card');
  if (!cardsStart) { if (!cards.length) return; cardsStart = performance.now(); }
  const elapsed = performance.now() - cardsStart;
  if (elapsed > CARDS_INTRO) return;
  cards.forEach((el, i) => {
    el.style.setProperty('--d', `${Math.min(i, 12) * STAGGER - elapsed}ms`);
    el.classList.add('rise');
  });
}

function countUp(el) {
  const n = Number(el.dataset.n), fmt = el.dataset.fmt === 'compact' ? compact : whole, t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / COUNT_UP), eased = 1 - (1 - k) ** 3;
    el.textContent = fmt.format(Math.round(n * eased));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Called when the overview is drawn with its figures: animates it the first time only.
export function introOverview(root) {
  if (overviewDone) return;
  overviewDone = true;
  if (calm()) return;
  root.classList.add('intro');
  setTimeout(() => root.classList.remove('intro'), OVERVIEW_INTRO);
  for (const el of root.querySelectorAll('.value[data-n]')) countUp(el);
}
