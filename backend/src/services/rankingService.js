import { supabase } from '../config/supabase.js';

function throwOnError(error) {
  if (error) throw error;
}

export async function getLocalRanking() {
  const { data, error } = await supabase.from('users')
    .select('id,name,preferred_position,engagement_points,games_played')
    .is('deleted_at', null)
    .order('engagement_points', { ascending: false })
    .limit(10);
  throwOnError(error);
  return (data || []).map((user, index) => ({
    rank: index + 1,
    name: user.name,
    preferred_position: user.preferred_position,
    engagement_points: Number(user.engagement_points || 0),
    games_played: Number(user.games_played || 0)
  }));
}
