import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identify } from 'biznetx-customer-browser';

test('the package can be imported without a browser and rejects an invalid challenge', async () => {
  assert.deepEqual(await identify({ challengeId: '', endpoint: '/observe' }), {
    status: 'unavailable',
  });
});
