import assert from 'node:assert/strict';
import test from 'node:test';
import { runIdempotentWebhook } from './webhookIdempotency.js';

test('webhook repetido é aplicado uma única vez', async () => {
  const claimedEvents = new Set();
  let processed = 0;
  const claimEvent = async (eventKey) => {
    if (claimedEvents.has(eventKey)) return null;
    claimedEvents.add(eventKey);
    return { release: async () => claimedEvents.delete(eventKey) };
  };
  const process = () => { processed += 1; };

  assert.deepEqual(await runIdempotentWebhook('payment:123:approved', claimEvent, process), {
    processed: true,
    duplicate: false
  });
  assert.deepEqual(await runIdempotentWebhook('payment:123:approved', claimEvent, process), {
    processed: false,
    duplicate: true
  });
  assert.equal(processed, 1);
});
