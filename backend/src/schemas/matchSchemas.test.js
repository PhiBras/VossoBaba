import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatchSchema } from './matchSchemas.js';

function parseWithStart(daysFromNow) {
  return createMatchSchema.safeParse({
    body: {
      title: 'Baba de teste',
      starts_at: new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString(),
      level: 'Iniciante',
      max_players: 10,
      total_cost_cents: 10000
    },
    params: {},
    query: {}
  });
}

test('match start dates must be future and no more than one year away', () => {
  assert.equal(parseWithStart(30).success, true);
  assert.equal(parseWithStart(400).success, false);
});
