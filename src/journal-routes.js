// HTTP side of the journal: every project's news over the last weeks, newest first.

import { send } from './http.js';
import { projectJournal, WINDOW_DAYS } from './journal.js';

const byDate = (a, b) => Date.parse(b.at) - Date.parse(a.at);

// { days, entries: [...], posts: [...] }: entries come from git, posts from docs/journal.md.
export async function journal(res, projects) {
  const all = await Promise.all(projects.map(projectJournal));
  send(res, 200, {
    days: WINDOW_DAYS,
    entries: all.flatMap(j => j.entries).sort(byDate),
    posts: all.flatMap(j => j.posts).sort(byDate),
  });
}
