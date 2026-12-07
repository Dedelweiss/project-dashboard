// Header band of a document page (type, title, summary, date) built from the standard document header.

import { esc } from './util.js';
import { docDate } from './docs-data.js';

export function docHeadHtml(p, doc) {
  return `<div class="doc-head">
      <span class="kicker"><a href="?p=${p.id}" data-go="${p.id}">${esc(p.name)}</a> · ${esc(doc.type)}</span>
      <h1>${esc(doc.title)}</h1>
      ${doc.summary ? `<p class="lead">${esc(doc.summary)}</p>` : ''}
      <p class="doc-meta"><span>${esc(docDate(doc))}</span><span class="mono">${esc(doc.path)}</span></p>
    </div>`;
}

// The rendered `# Title` and the `> summary` under it repeat the header band: remove them.
// Only when the document opens with them, as in the templates.
export function dropRenderedHead(el) {
  if (el.firstElementChild?.tagName !== 'H1') return;
  el.firstElementChild.remove();
  if (el.firstElementChild?.tagName === 'BLOCKQUOTE') el.firstElementChild.remove();
}
