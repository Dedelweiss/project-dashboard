// Markdown to safe HTML (marked + DOMPurify), Mermaid diagrams, links and images relative to the document.

import { marked } from '../vendor/marked.js';
import DOMPurify from '../vendor/purify.js';

const escHtml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Diagram sources stay out of the HTML: the sanitizer drops attributes containing "-->", Mermaid's arrow.
let diagramSources = [];

marked.use({
  gfm: true,
  renderer: {
    code({ text, lang }) {
      if ((lang ?? '').trim().toLowerCase() === 'mermaid') return `<div class="mermaid-src" data-n="${diagramSources.push(text) - 1}"></div>`;
      return false; // default rendering
    },
  },
});

const stripFrontMatter = text => text.replace(/^---\n[\s\S]*?\n---\n/, '');

// Path of `href` seen from the document `docPath`, both relative to the project.
// URL rules stop `..` at the project root; the server checks every path anyway.
export function resolvePath(docPath, href) {
  const clean = decodeURIComponent(href.split('#')[0].split('?')[0]);
  return decodeURIComponent(new URL(clean, `http://x/${docPath}`).pathname.slice(1));
}

const isExternal = href => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//');

// Relative images go through the project file route; links to other documents stay in the page.
function rewrite(root, projectId, docPath, known) {
  for (const img of root.querySelectorAll('img[src]')) {
    const src = img.getAttribute('src');
    if (isExternal(src)) continue;
    const rel = resolvePath(docPath, src);
    if (rel) img.src = `/api/projects/${projectId}/file?f=${encodeURIComponent(rel)}`;
    img.loading = 'lazy';
  }
  for (const a of root.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) continue;
    if (isExternal(href)) { a.target = '_blank'; a.rel = 'noopener'; continue; }
    const rel = resolvePath(docPath, href);
    if (rel && known.has(rel)) a.dataset.doc = rel;
  }
}

// Wide tables scroll on their own instead of widening the page.
// A table with an empty header (`| | |`) is a label/value table: no header row, labels kept on one line.
function wrapTables(root) {
  for (const t of root.querySelectorAll('table')) {
    const head = t.querySelector('thead');
    if (head && !head.textContent.trim()) { head.remove(); t.classList.add('kv'); }
    const w = document.createElement('div');
    w.className = 'table-wrap';
    t.replaceWith(w);
    w.append(t);
  }
}

// Ids on headings, for links inside the document.
function anchor(root) {
  const seen = new Map();
  for (const h of root.querySelectorAll('h1, h2, h3, h4')) {
    const base = h.textContent.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    h.id = n ? `${base}-${n}` : base;
  }
}

export function renderInto(el, text, { projectId, docPath, known }) {
  diagramSources = [];
  el.innerHTML = DOMPurify.sanitize(marked.parse(stripFrontMatter(text)));
  el.diagramSources = diagramSources;
  rewrite(el, projectId, docPath, known);
  wrapTables(el);
  anchor(el);
}

let mermaidLoad = null;
function loadMermaid() {
  mermaidLoad ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/mermaid.js';
    s.onload = () => resolve(globalThis.mermaid);
    s.onerror = () => reject(new Error('Mermaid introuvable'));
    document.head.append(s);
  });
  return mermaidLoad;
}

// a·x + (1−a)·y, for #rgb or #rrggbb colours; x unchanged if one of them is something else.
function mixHex(x, y, a) {
  const rgb = h => {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h);
    if (!m) return null;
    const hex = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1];
    return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  };
  const [p, q] = [rgb(x), rgb(y)];
  if (!p || !q) return x;
  return `#${p.map((c, i) => Math.round(a * c + (1 - a) * q[i]).toString(16).padStart(2, '0')).join('')}`;
}

// Diagram colours from the page tokens: same palette as the dashboard charts, light or dark.
function themeVariables(dark) {
  const css = getComputedStyle(document.documentElement);
  const v = name => css.getPropertyValue(name).trim();
  const series = [1, 2, 3, 4, 5, 6, 7].map(i => v(`--series-${i}`));
  const tint = (c, pct) => mixHex(c, v('--surface'), pct / 100); // Mermaid only reads plain colours
  return {
    darkMode: dark, fontFamily: getComputedStyle(document.body).fontFamily, fontSize: '14px',
    background: v('--surface'), textColor: v('--text'), lineColor: v('--muted'),
    primaryColor: tint(series[0], 16), primaryBorderColor: series[0], primaryTextColor: v('--text'),
    secondaryColor: tint(series[2], 16), secondaryBorderColor: series[2], secondaryTextColor: v('--text'),
    tertiaryColor: tint(series[3], 16), tertiaryBorderColor: series[3], tertiaryTextColor: v('--text'),
    edgeLabelBackground: v('--surface'), clusterBkg: v('--chip'), clusterBorder: v('--line'),
    noteBkgColor: v('--chip'), noteBorderColor: v('--line'), noteTextColor: v('--text'),
    ...Object.fromEntries(series.map((c, i) => [`pie${i + 1}`, c])),
    taskBkgColor: tint(series[0], 30), taskBorderColor: series[0], activeTaskBkgColor: tint(series[0], 45), activeTaskBorderColor: series[0],
    doneTaskBkgColor: v('--chip'), doneTaskBorderColor: v('--muted'), critBkgColor: tint(v('--bad'), 30), critBorderColor: v('--bad'),
    taskTextColor: v('--text'), taskTextDarkColor: v('--text'), taskTextLightColor: v('--text'), taskTextOutsideColor: v('--text'),
    sectionBkgColor: v('--chip'), altSectionBkgColor: v('--surface'), gridColor: v('--line'), todayLineColor: v('--bad'),
    pieOpacity: '1', pieStrokeColor: v('--surface'), pieOuterStrokeColor: v('--line'), pieSectionTextColor: '#fff', pieTitleTextColor: v('--text'), pieLegendTextColor: v('--text'),
  };
}

// Draws the ```mermaid blocks; a broken diagram shows its error and its source.
export async function drawDiagrams(el, { dark }) {
  const blocks = [...el.querySelectorAll('.mermaid-src')];
  if (!blocks.length) return;
  const mermaid = await loadMermaid();
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: themeVariables(dark) });
  for (const [i, b] of blocks.entries()) {
    const src = el.diagramSources?.[Number(b.dataset.n)] ?? '';
    const id = `diagram-${Date.now()}-${i}`;
    try {
      await mermaid.parse(src); // throws on a syntax error, before render() leaves its error box in the page
      const { svg } = await mermaid.render(id, src);
      b.className = 'diagram';
      b.innerHTML = svg;
    } catch (e) {
      document.getElementById(`d${id}`)?.remove();
      b.className = 'diagram broken';
      b.innerHTML = `<p>Schéma illisible : ${escHtml(String(e.message ?? e).split('\n')[0])}</p><pre>${escHtml(src)}</pre>`;
    }
  }
}
