// What the Formations page knows about the courses, without any HTML: progress, the next thing to do,
// categories and the obtained list. Kept apart so that it can be tested without a browser.

export const doneCount = t => t.steps.filter(s => t.done[s.id]).length;

// Certifications (exam) and credentials are finished when obtained; courses and badges when every step is ticked.
export const awarded = t => t.kind === 'certification' || t.kind === 'credential';
export const finished = t => (awarded(t) ? !!t.obtained : t.steps.length > 0 && doneCount(t) === t.steps.length);

// Three tiers on screen: an exam, a badge at the end of a course, a course with nothing to show.
export const tier = t => ({ certification: 'cert', credential: 'badge', badge: 'badge' }[t.kind] ?? 'course');
export const TIERS = {
  cert: { one: 'Certification', tally: 'Certifications obtenues', got: 'Certification obtenue' },
  badge: { one: 'Badge', tally: 'Badges obtenus', got: 'Badge obtenu' },
  course: { one: 'Cours', tally: 'Cours terminés', got: 'Cours terminé' },
};

// Date of the last ticked step, or of the obtention: the most recent sign of work on a course.
export function lastActivity(t) {
  const dates = Object.values(t.done);
  if (t.obtained?.date) dates.push(t.obtained.date);
  return dates.sort().at(-1) ?? '';
}

// What to do next: the unfinished course worked on most recently (the first one in the file if none).
// step is null when every step is ticked but the exam or badge is still to obtain.
export function nextStep(tracks) {
  const open = tracks.filter(t => !finished(t) && t.steps.length);
  if (!open.length) return null;
  const t = open.reduce((best, x) => (lastActivity(x) > lastActivity(best) ? x : best), open[0]);
  const step = t.steps.find(s => !t.done[s.id]);
  return { track: t.id, step: step?.id ?? null, index: step ? t.steps.indexOf(step) + 1 : t.steps.length };
}

// Courses grouped by category, in the order the categories first appear in the file.
export function byCategory(tracks) {
  const groups = new Map();
  for (const t of tracks) {
    const name = t.category || 'Autres';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(t);
  }
  return [...groups].map(([name, list]) => ({ name, tracks: list }));
}

// Totals for the overview: steps, and per tier how many are finished out of how many.
export function totals(tracks) {
  const per = {};
  for (const key of Object.keys(TIERS)) {
    const list = tracks.filter(t => tier(t) === key);
    if (list.length) per[key] = { done: list.filter(finished).length, of: list.length };
  }
  const steps = tracks.reduce((n, t) => n + t.steps.length, 0), done = tracks.reduce((n, t) => n + doneCount(t), 0);
  const last = tracks.map(lastActivity).sort().at(-1) ?? '';
  return { per, steps, done, last };
}

// What goes on the portfolio: finished courses, most recent first.
export const obtainedList = tracks => tracks.filter(finished).sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));
