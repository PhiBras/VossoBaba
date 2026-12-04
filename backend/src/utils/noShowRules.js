const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function calculateNoShowPenalty(recentStrikeDates, now = new Date()) {
  const cutoff = now.getTime() - THIRTY_DAYS_MS;
  const recentCount = recentStrikeDates.filter((date) => new Date(date).getTime() >= cutoff).length;
  return {
    recentCount,
    attendanceScorePenalty: 1,
    blockedUntil: recentCount >= 3
      ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
      : null
  };
}
