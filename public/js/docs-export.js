// Exports of the docs page: PDF made by the server's Chrome, original Markdown, print.

import { $, toast, apiError } from './util.js';

function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const fileName = (cd, fallback) => decodeURIComponent(cd?.match(/filename\*=UTF-8''([^;]+)/)?.[1] ?? '') || fallback;

// path null: the project sheet.
export async function exportPdf(projectId, path, fallbackName) {
  const b = $('#dpdf');
  b.disabled = true; b.textContent = 'Export en cours…';
  try {
    const r = await fetch(`/api/projects/${projectId}/doc.pdf?f=${encodeURIComponent(path ?? '')}`, { headers: { 'X-Dashboard': '1' } });
    if (!r.ok) return toast(await apiError(r));
    download(await r.blob(), fileName(r.headers.get('content-disposition'), `${fallbackName}.pdf`));
  } catch { toast('Serveur injoignable'); } finally { b.disabled = false; b.textContent = '⬇ PDF'; }
}

export const downloadMarkdown = doc => download(new Blob([doc.text], { type: 'text/markdown' }), doc.path.split('/').pop());
