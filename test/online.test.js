// Online check: a root 404 is a missing site, not an online one (fetch is mocked).

import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { checkOnline } from '../src/online.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const answer = status => { globalThis.fetch = async () => new Response('', { status }); };

test('2xx, 3xx and auth walls are online', async () => {
  for (const code of [200, 301, 401, 403]) {
    answer(code);
    assert.deepEqual(await checkOnline('https://x.test'), { up: true, missing: false, code });
  }
});

test('404 and 410 mean no site at this address', async () => {
  for (const code of [404, 410]) {
    answer(code);
    assert.deepEqual(await checkOnline('https://x.test'), { up: false, missing: true, code });
  }
});

test('5xx and network errors are unreachable', async () => {
  answer(503);
  assert.deepEqual(await checkOnline('https://x.test'), { up: false, missing: false, code: 503 });
  globalThis.fetch = async () => { throw new Error('ENOTFOUND'); };
  assert.deepEqual(await checkOnline('https://x.test'), { up: false, missing: false, code: null });
});
