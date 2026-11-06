// Project documents: which Markdown files are listed, their type, and that nothing else can be read.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { listDocs, readDoc, docType, docTitle } from '../src/docs.js';
import { resolvePath } from '../public/js/markdown.js';

async function fixture(files) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dash-docs-'));
  for (const [rel, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, rel)), { recursive: true });
    await writeFile(path.join(dir, rel), text);
  }
  return dir;
}

test('root files, docs folders in depth, sub-folder READMEs; agent files and dependencies left out', async () => {
  const dir = await fixture({
    'README.md': '# Mon projet', 'CLAUDE.md': '# agent', 'DESIGN_DIRECTION.md': '# Direction',
    'docs/cahier-des-charges.md': '# CDC', 'docs/marketing/persona.md': '# Persona',
    'backend/README.md': '# Backend', 'backend/notes.md': '# not listed',
    'node_modules/x/README.md': '# dep', '.github/doc.md': '# hidden', 'src/deep/docs/x.md': '# too deep',
  });
  const docs = await listDocs(dir);
  assert.deepEqual(docs.map(d => d.path).sort(), ['DESIGN_DIRECTION.md', 'README.md', 'backend/README.md', 'docs/cahier-des-charges.md', 'docs/marketing/persona.md']);
  assert.deepEqual(docs.map(d => d.type), ['Cahier des charges', 'Marketing', 'Design', 'Technique', 'Technique']);
  await rm(dir, { recursive: true });
});

test('type: front matter wins, then path and title words', () => {
  assert.equal(docType('docs/notes.md', '---\ntype: commercial\n---\n# Notes'), 'Commercial');
  assert.equal(docType('docs/notes.md', '---\ntype: Juridique\n---\n# Notes'), 'Juridique');
  assert.equal(docType('docs/offre.md', '# Grille tarifaire'), 'Commercial');
  assert.equal(docType('docs/F1.md', '# Mode Formule 1'), 'Autres');
  assert.equal(docType('references/README.md', '# Références visuelles'), 'Design'); // the title beats the README name
  assert.equal(docTitle('docs/a_b.md', 'texte sans titre'), 'a_b');
  assert.equal(docTitle('x.md', '---\ntitle: x\n---\n# **Le** titre'), 'Le titre');
  assert.equal(docTitle('frontend/README.md', 'Intro\n\n```bash\nnpm run dev\n# or\nyarn dev\n```\n\n## Getting Started'), 'README · frontend');
  assert.equal(docTitle('README.md', '~~~sh\n# not me\n~~~\n# Vrai titre'), 'Vrai titre');
});

test('only listed documents can be read', async () => {
  const dir = await fixture({ 'README.md': '# R', 'src/secret.md': '# no', 'CLAUDE.md': '# no' });
  assert.equal((await readDoc(dir, 'README.md')).text, '# R');
  for (const rel of ['src/secret.md', 'CLAUDE.md', '../etc/passwd', '/etc/passwd', 'README.md/..']) assert.equal(await readDoc(dir, rel), null);
  await rm(dir, { recursive: true });
});

test('links and images are resolved from the document, never above the project', () => {
  assert.equal(resolvePath('docs/a.md', 'b.md'), 'docs/b.md');
  assert.equal(resolvePath('docs/a.md', '../README.md#install'), 'README.md');
  assert.equal(resolvePath('docs/a.md', 'img/schéma%20v2.png'), 'docs/img/schéma v2.png');
  assert.equal(resolvePath('a.md', '../../etc/passwd'), 'etc/passwd'); // clamped at the project root by URL rules
});

test('search finds words in titles and text, accents and case ignored, with snippets', async () => {
  const dir = await fixture({ 'README.md': '# Projet\n\nLe paiement passe par Stripe.', 'docs/offre.md': '# Paiement et tarifs\n\nRien.' });
  const { searchDocs } = await import('../src/docs.js');
  const r = await searchDocs([{ id: 'p1', dir }], 'PAIEMENT');
  assert.deepEqual(r.map(x => x.path).sort(), ['README.md', 'docs/offre.md']);
  assert.match(r.find(x => x.path === 'README.md').snippets[0], /paiement passe par Stripe/);
  assert.deepEqual(await searchDocs([{ id: 'p1', dir }], 'é'), []); // too short
  assert.equal((await searchDocs([{ id: 'p1', dir }], 'stripé')).length, 1);
  await rm(dir, { recursive: true });
});
