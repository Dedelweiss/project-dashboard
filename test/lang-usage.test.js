// Languages panel: which projects use each language.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { languageUsage } from '../public/js/lang-usage.js';

const pal = { map: { JavaScript: { o: 0 }, Python: { o: 1 }, Lua: { o: 2 } } };

test('each language lists its projects, biggest first, with their share of the project', () => {
  const all = [
    { p: { name: 'A' }, s: { languages: { JavaScript: 300, Python: 100 } } },
    { p: { name: 'B' }, s: { languages: { JavaScript: 900 } } },
    { p: { name: 'C' }, s: {} },
  ];
  const usage = languageUsage(all, { JavaScript: 1200, Python: 100 }, pal);
  assert.deepEqual(usage.JavaScript.map(u => [u.name, u.n, u.share]), [['B', 900, 1], ['A', 300, 0.75]]);
  assert.deepEqual(usage.Python.map(u => u.name), ['A']);
  assert.equal(usage.C, undefined);
});

test('minor and unranked languages are grouped under Autre with their names', () => {
  const all = [{ p: { name: 'A' }, s: { languages: { JavaScript: 10000, Lua: 10, Shell: 5 } } }];
  const usage = languageUsage(all, { JavaScript: 10000, Lua: 10, Shell: 5 }, pal);
  assert.deepEqual(usage.Autre, [{ name: 'A', n: 15, share: 15 / 10015, langs: ['Lua', 'Shell'] }]);
});
