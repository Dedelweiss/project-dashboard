// Applies the chosen theme before the first paint (plain script in <head>, on purpose: a module would
// run after the page is drawn and flash the other theme). No choice stored = follow the system.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch { /* storage blocked: follow the system */ }
