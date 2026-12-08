// Attention checks of the overview: stage, site and deployment inconsistencies.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../public/js/state.js';
import { attention, focusList, pickupList } from '../public/js/focus.js';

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

test('projects to pick up: local, recently touched, latest first, a note counting as work', () => {
  const D = 24 * H, at = days => ({ branch: 'main', lastCommit: { date: iso(days * D) }, sync: {} });
  const list = [
    project({ id: 'old', git: at(40) }),
    project({ id: 'week', git: at(6) }),
    project({ id: 'noted', git: at(40), note: { at: iso(1 * D), text: 'x' } }),
    project({ id: 'paused', stage: 'en pause', git: at(1) }),
    project({ id: 'remote', dir: null, git: at(1) }),
    project({ id: 'today', git: at(0.1) }),
  ];
  assert.deepEqual(pickupList(list).map(p => p.id), ['today', 'noted', 'week']);
  assert.deepEqual(pickupList(list, 1).map(p => p.id), ['today']);
});

test('a docs pass does not make a project look worked on', () => {
  const D = 24 * H, git = { branch: 'main', lastCommit: { date: iso(1 * D), message: 'Docs: standard pages' }, lastWork: iso(300 * D), sync: {} };
  assert.deepEqual(pickupList([project({ id: 'docs-only', git })]), []);
});

test('"Actifs cette semaine" and "Dormants" follow the last real work, not a docs pass', () => {
  const D = 24 * H, git = (last, work) => ({ branch: 'main', lastCommit: { date: iso(last * D) }, lastWork: iso(work * D), sync: {} });
  state.projects = [
    project({ id: 'docs-pass', stage: 'prototype', git: git(1, 200) }),
    project({ id: 'working', stage: 'prototype', git: git(1, 2) }),
  ];
  state.status = {};
  assert.deepEqual(focusList('active').map(p => p.id), ['working']);
  assert.deepEqual(focusList('dormant').map(p => p.id), ['docs-pass']);
});
