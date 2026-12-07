// Standard document header: update date, one-line summary, titles of the root README and PRESENTATION.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updatedOn, summaryOf, listTitle, frontValue } from '../src/doc-header.js';
import { docType } from '../src/docs.js';

const DOC = '---\ntype: Technique\nmaj: 2026-11-20\n---\n# Fonte\n\n> Un jeu **idle**\n> contre l\'histoire.\n\n## Démarrer\n> pas un résumé';

test('maj: is read as a date, anything else ignored', () => {
  assert.equal(updatedOn(DOC), '2026-11-20');
  assert.equal(updatedOn('---\nmaj: bientôt\n---\n# X'), null);
  assert.equal(updatedOn('# X\n\nmaj: 2026-01-01'), null); // outside the front matter
  assert.equal(frontValue('---\ntype: "Design"\n---\n', 'type'), 'Design');
});

test('summary is the blockquote right under the title, joined on one line', () => {
  assert.equal(summaryOf(DOC), 'Un jeu idle contre l\'histoire.');
  assert.equal(summaryOf('# Titre\n\nTexte.\n\n> citation plus bas'), null);
  assert.equal(summaryOf('Pas de titre'), null);
});

test('root README and PRESENTATION are named by role; others keep their title', () => {
  assert.equal(listTitle('README.md', 'Fonte'), 'Guide technique');
  assert.equal(listTitle('PRESENTATION.md', 'Fonte'), 'Présentation');
  assert.equal(listTitle('backend/README.md', 'Backend'), 'Backend');
});

test('team reviews and resume notes are filed under Suivi', () => {
  assert.equal(docType('REVUE.md', '# Revue d\'équipe : Prospection locale'), 'Suivi');
  assert.equal(docType('REPRISE.md', '# Note de reprise'), 'Suivi');
});
