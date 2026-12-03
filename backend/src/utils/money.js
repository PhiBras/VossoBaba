export function centsToCurrency(cents) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format((Number(cents) || 0) / 100);
}

export function splitCents(totalCents, playerCount, goalkeeperFree = false) {
  const total = Number.isInteger(totalCents) && totalCents >= 0 ? totalCents : 0;
  const count = Number.isInteger(playerCount) ? playerCount : 0;
  if (count <= 0) return { totalCents: total, perPlayerCents: 0 };

  const divisor = goalkeeperFree ? Math.max(count - 1, 1) : count;
  return {
    totalCents: total,
    perPlayerCents: Math.ceil(total / divisor)
  };
}
