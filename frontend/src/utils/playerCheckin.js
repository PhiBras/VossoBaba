const checkinMatchStatuses = new Set(['aberto', 'confirmado', 'em_andamento']);

export function getPlayerCheckinState(match, now = Date.now()) {
  if (!match || !checkinMatchStatuses.has(match.status)) return null;

  const startsAt = new Date(match.startsAt || match.starts_at).getTime();
  if (!Number.isFinite(startsAt)) return null;

  const declaredEnd = match.endsAt || match.ends_at;
  const declaredEndTime = declaredEnd ? new Date(declaredEnd).getTime() : NaN;
  const endsAt = Number.isFinite(declaredEndTime)
    ? declaredEndTime
    : startsAt + 2 * 60 * 60 * 1000;
  if (now > endsAt) return null;

  if (match.myStatus === 'presente') return 'present';
  if (match.myStatus === 'confirmado') return 'qr';
  return null;
}
