// Project categories: grouping of the list, and the dialog to pick, create or delete one.

import { $, esc, toast, apiError, tipAttr } from './util.js';
import { state, findProject } from './state.js';
import { loadProjects } from './render.js';
import { isArchived } from './model.js';

export const NO_CATEGORY = 'Sans catégorie';
let catId = null;

// The user's categories in their order, then the other ones in use, alphabetically.
export function allCategories() {
  const used = state.projects.map(p => p.category).filter(Boolean);
  const others = [...new Set(used)].filter(c => !state.categories.includes(c)).sort((a, b) => a.localeCompare(b, 'fr'));
  return [...state.categories, ...others];
}

// [[name, projects]] in display order; empty groups are left out.
export function groupByCategory(list) {
  const order = [...allCategories(), NO_CATEGORY];
  const groups = new Map(order.map(c => [c, []]));
  for (const p of list) groups.get(p.category ?? NO_CATEGORY).push(p);
  return [...groups].filter(([, ps]) => ps.length);
}

export function categoryButton(p) {
  const label = p.category ?? 'Choisir une catégorie';
  const tip = p.categoryGuessed ? (p.category ? 'Catégorie devinée d’après les tags. Cliquer pour choisir.' : 'Cliquer pour choisir une catégorie.') : 'Cliquer pour changer de catégorie.';
  return `<button class="cat ${p.categoryGuessed ? 'guess' : ''}" data-act="category" ${tipAttr(tip)}>▤ ${esc(label)}</button>`;
}

function listHtml(p) {
  const count = c => state.projects.filter(x => x.category === c && !isArchived(x)).length; // same count as the list
  const items = allCategories().map(c => {
    const on = c === p.category && !p.categoryGuessed;
    const del = state.categories.includes(c) ? `<button class="ghost del" data-del="${esc(c)}" aria-label="Supprimer la catégorie ${esc(c)}">✕</button>` : '';
    return `<span class="cat-item"><button data-pick="${esc(c)}" aria-pressed="${on}">${esc(c)} <span class="n">${count(c)}</span></button>${del}</span>`;
  });
  return items.join('') || '<span class="muted">Aucune catégorie pour l’instant.</span>';
}

function draw() {
  const p = findProject(catId);
  if (!p) return;
  $('#cat-title').textContent = `Catégorie · ${p.name}`;
  $('#cat-list').innerHTML = listHtml(p);
  $('#cat-foot').innerHTML = p.categoryGuessed
    ? `<span class="muted">${p.category ? `« ${esc(p.category)} » est devinée d’après les tags du projet.` : 'Aucune catégorie devinée.'}</span>`
    : '<button class="ghost" data-pick="">Retirer mon choix (revenir à la catégorie devinée)</button>';
}

export function openCategory(id) {
  catId = id;
  $('#cat-name').value = '';
  draw();
  $('#category').showModal();
}

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'X-Dashboard': '1', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) { toast(await apiError(r)); return false; }
  return true;
}

async function pick(name) {
  if (!(await post(`/api/projects/${catId}/category`, { category: name }))) return;
  $('#category').close();
  await loadProjects();
}

async function remove(name) {
  const n = state.projects.filter(p => p.category === name && !p.categoryGuessed).length;
  if (!confirm(`Supprimer la catégorie « ${name} » ?${n ? `\n${n} projet${n > 1 ? 's reviendront' : ' reviendra'} à sa catégorie devinée.` : ''}`)) return;
  if (!(await post('/api/categories', { delete: name }))) return;
  await loadProjects();
  draw();
}

export function initCategories() {
  $('#cat-close').addEventListener('click', () => $('#category').close());
  $('#category').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) return remove(del.dataset.del);
    const b = e.target.closest('[data-pick]');
    if (b) pick(b.dataset.pick || null);
  });
  $('#cat-new').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#cat-name').value.trim();
    if (name) pick(name);
  });
}
