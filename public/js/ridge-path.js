// Geometry of an activity ridge: weekly commit counts become a smooth line over a baseline.
// Kept apart from the page code so that it can be tested without a browser.

export const RIDGE_WIDTH = 760;

// Square root keeps a 140-commit week from flattening every other project.
const height = (v, max, amp) => (max ? Math.sqrt(v / max) * amp : 0);

// Catmull-Rom spline through the points, written as cubic Bézier segments; control points never dip below the baseline.
function smooth(points, base) {
  const f = n => n.toFixed(1);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(base, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(base, p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

// weeks: counts, oldest first; max: the largest week of all projects; base: y of the baseline; amp: tallest peak.
export function ridgePaths(weeks, max, base, amp) {
  const values = weeks?.length ? weeks : [0, 0];
  const step = RIDGE_WIDTH / (values.length - 1);
  const points = values.map((v, i) => [i * step, base - height(v, max, amp)]);
  const line = smooth(points, base);
  return { line, area: `${line} L${RIDGE_WIDTH} ${base + 1} L0 ${base + 1} Z` };
}
