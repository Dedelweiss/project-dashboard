// Small shared helpers: DOM lookup, escaping, formatting, dates, toast.

export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const tipAttr = html => `data-tip="${esc(html)}"`;
export const norm = s => String(s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
export const safeUrl = u => (/^https?:\/\//i.test(u ?? '') ? u : null);
export const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
export const whole = new Intl.NumberFormat('fr-FR');
export const DAY = 864e5;

export function ago(iso) {
  if (!iso) return '';
  const d = (Date.now() - new Date(iso)) / 1000;
  const units = [[31536000, 'an'], [2592000, 'mois'], [604800, 'sem.'], [86400, 'j'], [3600, 'h'], [60, 'min']];
  for (const [s, n] of units) if (d >= s) { const v = Math.floor(d / s); return `il y a ${v} ${n === 'an' && v > 1 ? 'ans' : n}`; }
  return "à l'instant";
}

export const weekStart = i => new Date(Date.now() - (12 - i) * 7 * DAY);
export const shortDate = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const weekLabel = i => (i === 11 ? '7 derniers jours' : `Semaine du ${shortDate(weekStart(i))}`);

// Short message at the bottom. `action` ({ label, run }) adds one button, e.g. undo, and keeps it up longer.
export function toast(msg, action) {
  const t = $('#toast');
  t.textContent = msg;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.addEventListener('click', () => { t.classList.remove('show'); action.run(); });
    t.append(b);
  }
  t.classList.toggle('actionable', !!action);
  t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), action ? 6000 : 3500);
}

// JSON of a GET; throws on an error answer, so that an error body is never taken for data.
export async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(await apiError(r));
  return r.json();
}

// Error message of a failed API answer.
export async function apiError(r) { return (await r.json().catch(() => ({}))).error || 'Erreur'; }
