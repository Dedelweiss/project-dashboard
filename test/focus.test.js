// Attention checks of the overview: stage, site and deployment inconsistencies.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../public/js/state.js';
import { attention, focusList } from '../public/js/focus.js';

const H = 3600e3;
const iso = msAgo => new Date(Date.now() - msAgo).toISOString();
const project = over => ({ id: 'p', name: 'P', stage: 'en ligne', online: 'https://p.app', dir: '/p',
  git: { branch: 'main', lastCommit: { date: iso(1 * H) }, sync: { hasRemote: true, unpushed: 0 } }, ...over });
const labels = (p, status) => { state.projects = [p]; state.status = { p: status }; return attention(p).map(a => a.l); };

test('a pushed commit newer than the production deploy is flagged', () => {
  const ready = at => ({ online: { up: true }, deploy: { state: 'ready', at, branch: 'main' } });
  assert.deepEqual(labels(project(), ready(iso(5 * H))), ['Dernier commit pas encore en ligne']);
  assert.deepEqual(labels(project(), ready(iso(0.9 * H))), []); // deployed after the commit
  assert.deepEqual(labels(project({ git: { ...project().git, sync: { hasRemote: true, unpushed: 2 } } }), ready(iso(5 * H))), []);
  assert.deepEqual(labels(project({ git: { ...project().git, branch: 'feature' } }), ready(iso(5 * H))), []);
});

test('missing site, failed deploy and an online stage without address', () => {
  assert.deepEqual(labels(project(), { online: { up: false, missing: true, code: 404 }, deploy: { state: 'error' } }),
    ['Site introuvable', 'Échec du dernier déploiement']);
  assert.deepEqual(labels(project({ online: null }), {}), ['Stade « en ligne » sans adresse']);
  assert.deepEqual(labels(project({ stage: 'archivé', online: null }), {}), []);
});

test('focus lists skip archived projects', () => {
  state.projects = [project({ id: 'a', online: null }), project({ id: 'b', stage: 'archivé', online: null })];
  state.status = {};
  assert.deepEqual(focusList('check').map(p => p.id), ['a']);
});
