// One before/after slider: the range input (keyboard) and a drag on the images (pointer) move the cut.
// Home-made on purpose: about twenty lines on top of a native <input type="range">, no dependency to vendor.

export function initCompare(box) {
  const range = box.previousElementSibling.querySelector('input[type="range"]');
  const set = pct => {
    const v = Math.min(100, Math.max(0, pct));
    box.style.setProperty('--pos', `${v}%`);
    range.value = String(Math.round(v));
  };
  const fromPointer = e => {
    const r = box.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  range.addEventListener('input', () => set(Number(range.value)));
  box.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    box.setPointerCapture(e.pointerId);
    fromPointer(e);
  });
  box.addEventListener('pointermove', e => { if (box.hasPointerCapture(e.pointerId)) fromPointer(e); });
}
