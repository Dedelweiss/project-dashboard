// Editing project.yaml from the form: only the form keys change, comments and other keys stay.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateManifest, manifestFields, formValues } from '../src/manifest-write.js';
import { parseManifest } from '../src/manifest.js';

const SOURCE = `# My project
name: Old
stage: prototype   # to move on
tags: [web]
repo: https://github.com/me/old
next:
  - First step

  - Second step
preview: false
port: 3000
`;

const form = over => ({ ...formValues(parseManifest(SOURCE)), ...over });

test('form values round-trip from the file', () => {
  assert.deepEqual(formValues(parseManifest(SOURCE)), {
    name: 'Old', description: '', stage: 'prototype', tags: 'web', start: '', port: '3000', online: '', backup: '', constellation: '', next: 'First step\nSecond step',
  });
});

test('rewrites the form keys in place and keeps comments and unknown keys', () => {
  const out = updateManifest(SOURCE, manifestFields(form({ name: 'New', stage: 'mvp', start: 'npm run dev', next: 'Only step', port: '' })));
  assert.equal(out, `# My project
name: "New"
stage: mvp        # idée | prototype | mvp | en ligne | en pause | archivé
tags:
  - "web"
repo: https://github.com/me/old
next:
  - "Only step"
preview: false
start: "npm run dev"
`);
  assert.deepEqual(parseManifest(out), {
    name: 'New', stage: 'mvp', tags: ['web'], repo: 'https://github.com/me/old', next: ['Only step'], preview: false, start: 'npm run dev',
  });
});

test('saving the unchanged form keeps the meaning of the file', () => {
  const before = parseManifest(SOURCE);
  assert.deepEqual(parseManifest(updateManifest(SOURCE, manifestFields(form({})))), before);
});
