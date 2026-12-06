export function calculateRankingPoints({
  games_played,
  fair_play_avg,
  fair_play_count,
  engagement_points,
  strikes_total
}) {
  const points = Number(games_played || 0) * 10 +
    Math.round(Number(fair_play_avg || 0) * Number(fair_play_count || 0)) +
    Number(engagement_points || 0) -
    Number(strikes_total || 0) * 20;
  return Math.max(0, points);
}
