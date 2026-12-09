// Applied before the first paint (plain script in <head>, on purpose: a module runs after the page
// is drawn and would flash the other theme or the other view).
// - Theme: the stored choice; none stored = follow the system.
// - View of the home page: #tous, #aujourdhui, else the last one used. main.js takes over once loaded.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  const hash = location.hash, saved = localStorage.getItem('view');
  if (hash === '#tous' || (hash !== '#aujourdhui' && saved === 'table')) document.documentElement.dataset.bootView = 'table';
} catch { /* storage blocked: defaults */ }
