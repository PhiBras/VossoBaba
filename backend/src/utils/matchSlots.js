import { positionsForModality } from './positions.js';

const occupyingStatuses = new Set(['confirmado', 'pendente_pagamento', 'presente']);

export function calculatePositionSlots({ neededPositions = {}, players = [], maxPlayers, modality }) {
  const occupied = players.filter((player) => occupyingStatuses.has(player.status));
  const definedPositions = new Set([
    ...positionsForModality(modality),
    ...Object.keys(neededPositions)
  ]);
  const positionSlots = Object.fromEntries([...definedPositions].map((position) => {
    const alreadyJoined = occupied.filter((player) => player.position === position).length;
    return [position, Math.max(0, Number(neededPositions[position] || 0) - alreadyJoined)];
  }));
  const remainingDefinedSlots = Object.values(positionSlots)
    .reduce((sum, slots) => sum + slots, 0);

  return {
    occupied: occupied.length,
    positionSlots,
    anyPositionSlots: Math.max(0, maxPlayers - occupied.length - remainingDefinedSlots)
  };
}
