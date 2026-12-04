import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRefundPct, splitCents } from './matchCalculations.js';

test('calcula rateio com sobra e reembolso nos limites definidos', () => {
  assert.deepEqual(splitCents(10000, 3), {
    price_cents: 3334,
    remainder_cents: 2,
    paying_players: 3
  });
  assert.deepEqual(splitCents(10000, 3, true), {
    price_cents: 5000,
    remainder_cents: 0,
    paying_players: 2
  });

  const now = new Date('2026-12-01T12:00:00.000Z');
  assert.equal(calculateRefundPct('2026-12-02T12:00:01.000Z', now), 100);
  assert.equal(calculateRefundPct('2026-12-02T12:00:00.000Z', now), 50);
  assert.equal(calculateRefundPct('2026-12-01T14:00:00.000Z', now), 50);
  assert.equal(calculateRefundPct('2026-12-01T13:59:59.000Z', now), 0);
});
