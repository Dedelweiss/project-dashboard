// Constellation figures: well-formed drawings, and the right figure for a project.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGURES, figureFor } from '../public/js/sky-figures.js';

const project = over => ({ id: 'a1b2c3d4e5', name: 'X', description: '', tags: [], stack: [], constellation: null, ...over });

test('every figure is made of lines of at least two points inside its box', () => {
  for (const [name, f] of Object.entries(FIGURES)) {
    assert.ok(f.paths.length, name);
    for (const path of f.paths) {
      assert.ok(path.length >= 4 && path.length % 2 === 0, name);
      for (const v of path) assert.ok(v >= 0 && v <= 100, `${name}: ${v}`);
    }
    for (const [x, y] of f.stars ?? []) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, name);
  }
});

test('the figure is guessed from what the project is about', () => {
  assert.equal(figureFor(project({ name: 'Fonte', description: 'Idle web contre l’histoire — industries réelles, banquise arctique', tags: ['jeu', 'web'] })), 'bear');
  assert.equal(figureFor(project({ name: 'Raccord', description: 'Outil local d’aide à la création vidéo (tri des rushes)' })), 'clap');
  assert.equal(figureFor(project({ name: 'Prospection locale', description: 'Elle trouve les commerces d’une zone, te dit chaque matin qui contacter' })), 'magnifier');
  assert.equal(figureFor(project({ name: 'Worldcup Bets', description: 'Paris entre amis sur la Coupe du monde 2026' })), 'trophy');
  assert.equal(figureFor(project({ name: 'ArtRachl', description: 'Site Next.js avec CMS Sanity' })), 'palette');
  assert.equal(figureFor(project({ name: 'Bars Explorer', description: 'Appli mobile Expo pour explorer des bars' })), 'cocktail');
  assert.equal(figureFor(project({ name: 'Bourretos', description: 'Jeu web idle + cartes à collectionner en pixel art, avec les potes en cartes' })), 'beer');
  assert.equal(figureFor(project({ name: 'Appli', tags: ['mobile'] })), 'phone');
});

test('the constellation key of project.yaml wins, in French or by id; an unknown project gets a sky figure', () => {
  assert.equal(figureFor(project({ name: 'Fonte', description: 'banquise', constellation: 'Chat' })), 'cat');
  assert.equal(figureFor(project({ constellation: 'ours blanc' })), 'bear');
  assert.ok(['cassiopeia', 'dipper', 'lyra'].includes(figureFor(project({ name: 'Zzz' }))));
});
