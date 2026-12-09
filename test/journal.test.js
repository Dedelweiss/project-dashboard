import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLog, parseStages, buildEntries } from '../src/journal.js';
import { parsePosts } from '../src/journal-posts.js';
import { groupByProjectDay, collapseDocPasses } from '../public/js/journal-feed.js';

const RS = '\x1e', US = '\x1f';
const p = { id: 'abc', name: 'Demo' };

test('parseLog reads commits and their files, renames keep the new path', () => {
  const out = `${RS}aaaaaaa1${US}2026-12-08T10:00:00+01:00${US}Add page\n\nA\tdocs/new.md\nR100\told.md\tdocs/moved.md\n`
    + `${RS}bbbbbbb2${US}2026-12-07T09:00:00+01:00${US}Fix\n\nM\tsrc/a.js\n`;
  const log = parseLog(out);
  assert.equal(log.length, 2);
  assert.deepEqual(log[0].files, [{ status: 'A', path: 'docs/new.md' }, { status: 'R', path: 'docs/moved.md' }]);
  assert.equal(log[1].subject, 'Fix');
});

test('parseStages keeps only a real change of stage', () => {
  const out = `${RS}2026-12-08T10:00:00+01:00\n\ndiff --git a/project.yaml b/project.yaml\n--- a/project.yaml\n+++ b/project.yaml\n@@ -3 +3 @@\n-stage: prototype\n+stage: "mvp"\n`
    + `${RS}2026-12-01T10:00:00+01:00\n\n@@ -0,0 +1 @@\n+stage: idée\n`;
  assert.deepEqual(parseStages(out), [{ date: '2026-12-08T10:00:00+01:00', from: 'prototype', to: 'mvp' }]);
});

test('parseStages drops a trailing YAML comment', () => {
  const out = `${RS}2026-12-08T10:00:00+01:00\n\n@@ -3 +3 @@\n-stage: en ligne # à vérifier\n+stage: prototype\n`;
  assert.deepEqual(parseStages(out), [{ date: '2026-12-08T10:00:00+01:00', from: 'en ligne', to: 'prototype' }]);
});

test('collapseDocPasses folds the same docs pass across projects into one line', () => {
  const g = (id, subject, day = '2026-12-08') => ({ kind: 'entry', id, name: id, day, at: `${day}T10:00:00Z`, commits: [{ subject }], docs: [], more: [] });
  const out = collapseDocPasses([g('a', 'Real work'), g('b', 'Docs: project.yaml'), g('c', 'Docs: project.yaml'), g('d', 'Docs: other', '2026-12-07')]);
  assert.deepEqual(out.map(x => x.pass ? `pass:${x.ids.join(',')}` : x.id), ['a', 'pass:b,c', 'd']);
});

test('buildEntries groups by day, names new docs and skips working notes', () => {
  const commits = [
    { sha: 'aaaaaaa1', date: '2026-12-08T15:00:00+01:00', subject: 'Second', files: [{ status: 'M', path: 'README.md' }, { status: 'A', path: 'HANDOFF.md' }] },
    { sha: 'bbbbbbb2', date: '2026-12-08T09:00:00+01:00', subject: 'First', files: [{ status: 'A', path: 'docs/design.md' }, { status: 'M', path: 'docs/journal.md' }] },
    { sha: 'ccccccc3', date: '2026-12-01T09:00:00+01:00', subject: 'Init', files: [] },
  ];
  const docTitles = new Map([['README.md', 'Guide technique'], ['docs/design.md', 'Design'], ['HANDOFF.md', 'Passation'], ['docs/journal.md', 'Journal']]);
  const stages = [{ date: '2026-12-08T09:00:00+01:00', from: 'prototype', to: 'mvp' }];
  const entries = buildEntries(p, { commits, stages, firstCommit: '2026-12-01T09:00:00+01:00', docTitles });
  assert.deepEqual(entries.map(e => e.day), ['2026-12-08', '2026-12-01']);
  assert.equal(entries[0].at, '2026-12-08T15:00:00+01:00');
  assert.deepEqual(entries[0].docs.map(d => [d.title, d.created]), [['Guide technique', false], ['Design', true]]);
  assert.deepEqual(entries[0].stage, { from: 'prototype', to: 'mvp' });
  assert.equal(entries[1].isNew, true);
});

test('parsePosts reads dated sections and ignores the rest', () => {
  const text = '---\ntype: Suivi\n---\n# Journal\n\n> Résumé\n\n## 2026-12-08 : Le journal\n\nTexte **gras**.\n\n```\n## 2026-01-01 pas un billet\n```\n\n## Notes\n\nhors billet\n\n## 2026-12-01 Avant\n\nCorps\n';
  const posts = parsePosts(text);
  assert.deepEqual(posts.map(x => [x.day, x.title]), [['2026-12-08', 'Le journal'], ['2026-12-01', 'Avant']]);
  assert.match(posts[0].body, /^Texte \*\*gras\*\*\.\n\n```\n## 2026-01-01 pas un billet\n```$/);
  assert.equal(posts[1].body, 'Corps');
});

test('"Quoi de neuf" shows one line per project and day, led by its written post', () => {
  const items = [
    { kind: 'entry', id: 'a', day: '2026-12-08', at: '2026-12-08T21:00:00Z', title: 'commits' },
    { kind: 'post', id: 'a', day: '2026-12-08', at: '2026-12-08T20:00:00Z', title: 'post 2' },
    { kind: 'post', id: 'a', day: '2026-12-08', at: '2026-12-08T18:00:00Z', title: 'post 1' },
    { kind: 'entry', id: 'b', day: '2026-12-08', at: '2026-12-08T17:00:00Z', title: 'other project' },
    { kind: 'entry', id: 'a', day: '2026-12-07', at: '2026-12-07T10:00:00Z', title: 'day before' },
  ];
  const lines = groupByProjectDay(items);
  assert.deepEqual(lines.map(l => [l.title, l.more.length, l.at]), [
    ['post 2', 2, '2026-12-08T21:00:00Z'], // the written post leads, at the time of the newest item
    ['other project', 0, '2026-12-08T17:00:00Z'],
    ['day before', 0, '2026-12-07T10:00:00Z'],
  ]);
});
