// Launch groups: the projects a group names are found by name (accents and case ignored) or by id.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveGroup } from '../src/group-routes.js';

test('a group resolves its projects and reports the names that match nothing', () => {
  const projects = [{ id: 'aaaaaaaaaa', name: 'Prospection locale' }, { id: 'bbbbbbbbbb', name: 'Fonte' }, { id: 'cccccccccc', name: 'Idée' }];
  const { found, missing } = resolveGroup(['prospection LOCALE', 'bbbbbbbbbb', 'idee', 'Inconnu'], projects);
  assert.deepEqual(found.map(p => p.id), ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc']);
  assert.deepEqual(missing, ['Inconnu']);
  assert.deepEqual(resolveGroup(undefined, projects), { found: [], missing: [] });
});
