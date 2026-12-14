// Keys of the Formations page: j/k move between courses, x ticks the next step, o opens the course.
// Enter and Space unfold a course (the line is a button). The header keys (a, t) stay in page-header.js.

const typing = e => e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]');
const toggles = () => [...document.querySelectorAll('.row-toggle')];
const currentRow = () => document.activeElement?.closest?.('.row');

function move(step) {
  const list = toggles(), at = list.indexOf(currentRow()?.querySelector('.row-toggle'));
  const target = list[at < 0 ? (step > 0 ? 0 : list.length - 1) : Math.min(Math.max(at + step, 0), list.length - 1)];
  target?.focus();
  target?.scrollIntoView({ block: 'nearest' });
}

// tickNext(trackId or null): the page ticks the first unticked step of that course, or the one in "Ensuite".
export function initKeys({ tickNext }) {
  document.addEventListener('keydown', e => {
    if (typing(e)) return;
    const row = currentRow();
    if (e.key === 'j' || e.key === 'k') move(e.key === 'j' ? 1 : -1);
    else if (e.key === 'x') tickNext(row?.dataset.id ?? null);
    else if (e.key === 'o') (row?.querySelector('.row-open a') ?? document.querySelector('[data-open-next]'))?.click();
    else return;
    e.preventDefault();
  });
}
