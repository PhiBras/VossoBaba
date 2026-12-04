import assert from 'node:assert/strict';
import test from 'node:test';
import { calculatePositionSlots } from './matchSlots.js';

test('conta vagas específicas e livres usando só jogadores inscritos', () => {
  const result = calculatePositionSlots({
    modality: 'futsal',
    maxPlayers: 8,
    neededPositions: { Goleiro: 2, Ala: 2 },
    players: [
      { position: 'Goleiro', status: 'confirmado' },
      { position: 'Ala', status: 'pendente_pagamento' },
      { position: 'Pivô', status: 'lista_espera' },
      { position: 'Fixo', status: 'cancelado' }
    ]
  });

  assert.equal(result.occupied, 2);
  assert.equal(result.positionSlots.Goleiro, 1);
  assert.equal(result.positionSlots.Ala, 1);
  assert.equal(result.anyPositionSlots, 4);
});
