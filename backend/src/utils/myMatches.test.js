import assert from 'node:assert/strict';
import test from 'node:test';
import { filterMyMatchRows } from './myMatches.js';

test('partida pendente aparece em mine, mas some após sair', () => {
  const userId = 'player-1';
  const match = {
    id: 'match-1',
    status: 'aberto',
    organizer_id: 'organizer-1',
    match_players: [{ user_id: userId, status: 'pendente_pagamento' }]
  };

  assert.equal(filterMyMatchRows([match], userId)[0].myStatus, 'pendente_pagamento');

  match.match_players[0].status = 'cancelado';
  assert.deepEqual(filterMyMatchRows([match], userId), []);
});
