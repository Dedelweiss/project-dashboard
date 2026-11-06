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
  sort: { key: 'last', dir: -1 },
};

export const findProject = id => state.projects.find(x => x.id === id);
