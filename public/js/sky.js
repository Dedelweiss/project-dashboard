// The sky behind the page: every current project is a constellation whose figure tells what it is about.
// Purely decorative (nothing to click); a running project shines, a dormant one fades.

import { $, esc } from './util.js';
import { state } from './state.js';
import { isArchived, isRunning, heat, stageOf } from './model.js';
import { FIGURES, figureFor, seedOf } from './sky-figures.js';

// Small seeded generator: stars keep their place from one drawing to the next.
function seeded(seed) {
  let a = seed;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function dust(width, height) {
  const rnd = seeded(7), n = Math.round(width * height / 5200);
  return Array.from({ length: n }, () =>
    `<circle cx="${(rnd() * width).toFixed(1)}" cy="${(rnd() * height).toFixed(1)}" r="${(0.5 + rnd() * 0.8).toFixed(2)}" opacity="${(0.15 + rnd() * 0.45).toFixed(2)}"/>`).join('');
}

// One cell of the screen per project: rows close to the screen's proportions, the projects shared out
// evenly between them (13 projects on 3 rows = 5, 4, 4), so that no corner of the sky stays empty.
export function skyCells(count, width, height) {
  const rows = Math.max(1, Math.round(Math.sqrt(count * height / width))), h = height / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) {
    const inRow = Math.floor(count / rows) + (r < count % rows ? 1 : 0), w = width / inRow;
    for (let c = 0; c < inRow; c++) cells.push({ x: (c + 0.5) * w, y: (r + 0.5) * h, size: Math.max(84, Math.min(230, Math.min(w, h) * 0.62)), w, h });
  }
  return cells;
}

// A project's constellation in its cell: slightly off-centre and tilted, lines, stars, and its name below.
function figure(p, cell) {
  const rnd = seeded(seedOf(p.id)), f = FIGURES[figureFor(p)], s = cell.size;
  const cx = cell.x + (rnd() - 0.5) * (cell.w - s) * 0.5, cy = cell.y + (rnd() - 0.5) * (cell.h - s) * 0.4 - 8;
  const tilt = (rnd() - 0.5) * 0.24, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const at = (x, y) => { const dx = (x - 50) / 100 * s, dy = (y - 50) / 100 * s; return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]; };
  const seen = new Map();
  const lines = f.paths.map(path => {
    const pts = [];
    for (let i = 0; i < path.length; i += 2) { const q = at(path[i], path[i + 1]); pts.push(`${q[0].toFixed(1)},${q[1].toFixed(1)}`); seen.set(pts.at(-1), q); }
    return `<polyline points="${pts.join(' ')}"/>`;
  }).join('');
  for (const [x, y] of f.stars ?? []) { const q = at(x, y); seen.set(`${q[0].toFixed(1)},${q[1].toFixed(1)}`, q); }
  const stars = [...seen.values()].map(([x, y], i) => {
    const r = i === 0 ? 3.1 : 1.2 + rnd() * 1.5; // the first star of the figure is its brightest
    return `${i === 0 ? `<circle class="halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`;
  }).join('');
  const cls = ['fig', isRunning(p) && 'run', heat(p)?.k === 'serious' && 'dormant'].filter(Boolean).join(' ');
  return `<g class="${cls}" style="--c:${stageOf(p.stage).c}">${lines}${stars}<text x="${cx.toFixed(1)}" y="${(cy + s / 2 + 20).toFixed(1)}" text-anchor="middle">${esc(p.name)}</text></g>`;
}

function skySvg(projects, width, height) {
  const cells = skyCells(projects.length, width, height);
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><g class="dust">${dust(width, height)}</g>${projects.map((p, i) => figure(p, cells[i])).join('')}</svg>`;
}

// Redrawn only when something it shows changed (called at each status refresh and when the window resizes).
export function renderSky() {
  const box = $('#sky'), width = window.innerWidth, height = window.innerHeight;
  // Ordered by id, not by activity: a project keeps its place in the sky.
  const current = state.projects.filter(p => !isArchived(p)).sort((a, b) => seedOf(a.id) - seedOf(b.id));
  const html = current.length ? skySvg(current, width, height) : '';
  if (box.lastHtml === html) return;
  box.innerHTML = html;
  box.lastHtml = html;
}

export function initSky() {
  let timer;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(renderSky, 150); });
}
