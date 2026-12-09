// Backup state of a project: what is an alert (work at risk) and what is only a note.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syncState, needsBackup } from '../public/js/model.js';

const DAY = 864e5;
const iso = days => new Date(Date.now() - days * DAY).toISOString();
const project = (git, over = {}) => ({ id: 'p', name: 'P', stage: 'prototype', dir: '/p',
  git: git && { branch: 'main', lastCommit: { date: iso(1) }, dirty: 0, ...git }, ...over });
const kind = p => syncState(p)?.k;

test('no git, or no remote, is an alert unless the project is declared local', () => {
  assert.equal(kind(project(null)), 'serious');
  assert.equal(kind(project({ sync: { hasRemote: false } })), 'serious');
  const local = project({ sync: { hasRemote: false } }, { backup: 'local' });
  assert.equal(syncState(local).l, 'Local uniquement');
  assert.equal(needsBackup(local), false);
});

test('unpushed commits are a note while the work is recent, an alert once it stalls', () => {
  const sync = { hasRemote: true, unpushed: 3 };
  assert.equal(kind(project({ sync })), 'note');
  assert.equal(kind(project({ sync, lastCommit: { date: iso(8) } })), 'warning');
  assert.equal(syncState(project({ sync })).l, '3 commits à pousser');
});

test('old uncommitted changes are an alert, even on a local or recently pushed project', () => {
  const old = { hasRemote: true, unpushed: 0, dirtySince: iso(10) };
  assert.deepEqual([kind(project({ dirty: 2, sync: old })), syncState(project({ dirty: 2, sync: old })).dirty], ['warning', true]);
  assert.equal(kind(project({ dirty: 2, sync: { ...old, hasRemote: false } }, { backup: 'local' })), 'warning');
  assert.equal(kind(project({ dirty: 2, sync: { ...old, dirtySince: iso(2) } })), 'ok');
});

test('archived or folder-less projects have no backup state', () => {
  assert.equal(syncState(project({ sync: { hasRemote: false } }, { stage: 'archivé' })), null);
  assert.equal(syncState(project(null, { dir: null })), null);
});
