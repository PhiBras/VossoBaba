import { supabase } from '../config/supabase.js';
import { calculateRankingPoints } from '../utils/rankingPoints.js';

function throwOnError(error) {
  if (error) throw error;
}

export async function getLocalRanking() {
  const { data, error } = await supabase.from('users')
    .select('id,name,preferred_position,engagement_points,games_played,fair_play_avg,fair_play_count,strikes_total')
    .is('deleted_at', null)
  throwOnError(error);
  return (data || [])
    .map((user) => ({
      name: user.name,
      preferred_position: user.preferred_position,
      points: calculateRankingPoints(user),
      fair_play_avg: Number(user.fair_play_avg || 0)
    }))
    .sort((a, b) => b.points - a.points || b.fair_play_avg - a.fair_play_avg)
    .slice(0, 10)
    .map(({ fair_play_avg, ...user }, index) => ({ rank: index + 1, ...user }));
}
