import { supabase } from '../config/supabase.js';
import { calculateNoShowPenalty } from '../utils/noShowRules.js';
import { AppError } from '../utils/errors.js';

function throwOnError(error) {
  if (error) throw error;
}

export async function registerNoShow({ matchId, userId, reportedBy, source, now = new Date() }) {
  const { data: existing, error: existingError } = await supabase.from('strikes')
    .select('id').eq('match_id', matchId).eq('user_id', userId).maybeSingle();
  throwOnError(existingError);
  if (existing) return { recorded: false, reason: 'already_recorded' };

  const { data: player, error: playerError } = await supabase.from('match_players')
    .select('id,status').eq('match_id', matchId).eq('user_id', userId).maybeSingle();
  throwOnError(playerError);
  if (!player || player.status !== 'confirmado') {
    return { recorded: false, reason: 'player_not_confirmed' };
  }

  const { data: strike, error: insertError } = await supabase.from('strikes')
    .insert({
      match_id: matchId,
      user_id: userId,
      reported_by: reportedBy,
      source,
      penalty: 1
    }).select('id').maybeSingle();
  if (insertError?.code === '23505') return { recorded: false, reason: 'already_recorded' };
  throwOnError(insertError);

  const { data: changedPlayer, error: updatePlayerError } = await supabase.from('match_players')
    .update({ status: 'furo' }).eq('id', player.id).eq('status', 'confirmado')
    .select('id').maybeSingle();
  throwOnError(updatePlayerError);
  if (!changedPlayer) {
    const { error: deleteError } = await supabase.from('strikes').delete().eq('id', strike.id);
    throwOnError(deleteError);
    return { recorded: false, reason: 'player_not_confirmed' };
  }

  const { data: user, error: userError } = await supabase.from('users')
    .select('strikes_total,attendance_score,blocked_until').eq('id', userId).maybeSingle();
  throwOnError(userError);
  if (!user) throw new AppError('USER_NOT_FOUND', 'Usuário da partida não encontrado.', 404);
  const { data: strikes, error: strikesError } = await supabase.from('strikes')
    .select('created_at').eq('user_id', userId).in('source', ['auto', 'organizador'])
    .gte('created_at', new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString());
  throwOnError(strikesError);
  const penalty = calculateNoShowPenalty((strikes || []).map((item) => item.created_at), now);
  const blockedUntil = penalty.blockedUntil &&
    (!user.blocked_until || new Date(user.blocked_until) < new Date(penalty.blockedUntil))
    ? penalty.blockedUntil : user.blocked_until;
  const { error: updateUserError } = await supabase.from('users').update({
    strikes_total: Number(user.strikes_total || 0) + 1,
    attendance_score: Math.max(0, Number(user.attendance_score || 0) - penalty.attendanceScorePenalty),
    blocked_until: blockedUntil
  }).eq('id', userId);
  throwOnError(updateUserError);
  return { recorded: true, strike_id: strike.id, penalty };
}
