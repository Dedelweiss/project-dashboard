// Shared page state: data from the server and the current view settings.

export const state = {
  projects: [],
  status: {},
  stats: {},
  statsLoaded: false,
  filter: 'all',
  stackFilter: null,
  query: '',
  view: 'cards',
  group: false, // cards and table grouped by category
  hidePanels: false, // overview reduced to its figures (charts folded)
  categories: [], // the user's own categories, in their order
  sort: { key: 'last', dir: -1 },
  hidePickup: false, // "À reprendre" folded
};

export const findProject = id => state.projects.find(x => x.id === id);
