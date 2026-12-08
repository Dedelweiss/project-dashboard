// Backup commands the dashboard runs itself: only a push or a new private repo, chosen from git state.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runnableBackup, repoName } from '../public/js/backup-commands.js';

const p = { dir: '/Users/me/Projects/mon projet' };
const git = (sync, more = {}) => ({ lastCommit: { date: '2026-12-08' }, remote: 'https://github.com/me/x', dirty: 0, sync, ...more });

test('no remote: a private GitHub repo, named from the folder', () => {
  assert.deepEqual(runnableBackup(p, git({ hasRemote: false, unpushed: null })),
    { kind: 'remote', cmd: 'gh repo create mon-projet --private --source . --push' });
});

test('no remote but declared local, or no commit yet: nothing to run', () => {
  assert.equal(runnableBackup({ ...p, backup: 'local' }, git({ hasRemote: false })), null);
  assert.equal(runnableBackup(p, git({ hasRemote: false }, { lastCommit: null })), null);
});

test('commits to push: every branch, never forced', () => {
  assert.deepEqual(runnableBackup(p, git({ hasRemote: true, unpushed: 3 })), { kind: 'push', cmd: 'git push --all -u origin' });
});

test('only uncommitted changes, no git, or no origin: nothing to run (a commit goes through Claude)', () => {
  assert.equal(runnableBackup(p, git({ hasRemote: true, unpushed: 0 }, { dirty: 4 })), null);
  assert.equal(runnableBackup(p, null), null);
  assert.equal(runnableBackup(p, git({ hasRemote: true, unpushed: 2 }, { remote: null })), null);
});

test('the repo name keeps only what GitHub and the shell accept', () => {
  assert.equal(repoName(`/x/l'atelier "projets" $(rm -rf x)/`), 'l-atelier-projets-rm--rf-x');
  assert.equal(repoName('/x/éé'), 'projet');
});
