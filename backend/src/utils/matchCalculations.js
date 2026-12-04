export function splitCents(totalCents, playerCount, goalkeeperFree = false) {
  const payingPlayers = Math.max(playerCount - (goalkeeperFree ? 1 : 0), 1);
  const priceCents = Math.ceil(totalCents / payingPlayers);
  return {
    price_cents: priceCents,
    remainder_cents: priceCents * payingPlayers - totalCents,
    paying_players: payingPlayers
  };
}

export function calculateRefundPct(startsAt, now = new Date()) {
  const hoursUntilStart = (new Date(startsAt).getTime() - now.getTime()) / 3600000;
  if (hoursUntilStart > 24) return 100;
  if (hoursUntilStart >= 2) return 50;
  return 0;
}
