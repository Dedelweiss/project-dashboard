// The page redraws every 2 s. paint() rewrites a block only when its HTML changed,
// and keeps the keyboard focus on the same control: in the same project ([data-id],
// which survives a re-sort) or, outside any project, at the same place in the block.

const CONTROLS = 'a[href], button, summary, input, select, textarea, [tabindex]:not([tabindex="-1"])';

// { id, at }: the project holding the focus (null outside one) and the control's rank in it (-1: the project itself).
function focusSpot(box) {
  const el = document.activeElement;
  if (!el || el === box || !box.contains(el)) return null;
  const row = el.closest('[data-id]');
  const scope = row && box.contains(row) ? row : box;
  return { id: scope === box ? null : scope.dataset.id, at: el === scope ? -1 : [...scope.querySelectorAll(CONTROLS)].indexOf(el) };
}

function restoreFocus(box, { id, at }) {
  const scope = id == null ? box : box.querySelector(`[data-id="${CSS.escape(id)}"]`);
  const target = at === -1 ? scope : scope?.querySelectorAll(CONTROLS)[at];
  target?.focus({ preventScroll: true });
}

export function paint(box, html) {
  if (box.lastHtml === html) return;
  const spot = focusSpot(box);
  box.innerHTML = html;
  box.lastHtml = html;
  if (spot) restoreFocus(box, spot);
}
