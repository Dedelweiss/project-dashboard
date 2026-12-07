// Shared page state: data from the server and the current view settings.

export const state = {
  projects: [],
  status: {},
  stats: {},
  statsLoaded: false,
  filter: 'all',
  stackFilter: null,
  query: '',
  view: 'today', // 'today' (Aujourd'hui) or 'table' (Tous les projets)
  ridge: null, // project selected in the ridges of "Aujourd'hui"
  group: false, // cards and table grouped by category
  hidePanels: false, // overview reduced to its figures (charts folded)
  categories: [], // the user's own categories, in their order
  sort: { key: 'last', dir: -1 },
};

export const findProject = id => state.projects.find(x => x.id === id);
