import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { calculateIncrementalAverage } from '../utils/incrementalAverage.js';
import { registerNoShow } from './strikeService.js';

function throwOnError(error) {
  if (error) throw error;
}

async function getReviewableMatch(matchId, userId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,organizer_id,venue_id,starts_at,ends_at,status,title')
    .eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || match.status === 'cancelado') {
    throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou cancelada.', 404);
  }
  const endTime = new Date(match.ends_at || match.starts_at);
  if (endTime > new Date()) {
    throw new AppError('MATCH_NOT_FINISHED', 'A avaliação estará disponível após a partida.', 409);
  }
  const { data: participation, error } = await supabase.from('match_players')
    .select('id').eq('match_id', matchId).eq('user_id', userId).eq('status', 'presente').maybeSingle();
  throwOnError(error);
  if (!participation) {
    throw new AppError('PLAYER_NOT_PRESENT', 'Somente jogadores presentes podem avaliar esta partida.', 403);
  }
  return match;
}

export async function getRatingsForMatch(matchId, userId) {
  await getReviewableMatch(matchId, userId);
  const { data, error } = await supabase.from('player_ratings')
    .select('rated_user_id,stars,tags').eq('match_id', matchId).eq('rater_id', userId);
  throwOnError(error);
  return data || [];
}

export async function submitRatings(matchId, userId, ratings) {
  await getReviewableMatch(matchId, userId);
  if (ratings.some((rating) => rating.rated_user_id === userId)) {
    throw new AppError('SELF_RATING_NOT_ALLOWED', 'Você não pode avaliar a si mesmo.', 422);
  }
  const ratedIds = ratings.map((rating) => rating.rated_user_id);
  const { data: players, error: playersError } = await supabase.from('match_players')
    .select('user_id').eq('match_id', matchId).eq('status', 'presente').in('user_id', ratedIds);
  throwOnError(playersError);
  if (new Set((players || []).map((player) => player.user_id)).size !== ratedIds.length) {
    throw new AppError('RATING_TARGET_NOT_PRESENT', 'Só é possível avaliar jogadores que fizeram check-in.', 422);
  }
  const { data: existing, error: existingError } = await supabase.from('player_ratings')
    .select('rated_user_id').eq('match_id', matchId).eq('rater_id', userId).in('rated_user_id', ratedIds);
  throwOnError(existingError);
  if (existing?.length) {
    throw new AppError('RATING_ALREADY_SUBMITTED', 'Você já avaliou um ou mais jogadores desta partida.', 409);
  }

  const { error: insertError } = await supabase.from('player_ratings').insert(ratings.map((rating) => ({
    match_id: matchId,
    rater_id: userId,
    rated_user_id: rating.rated_user_id,
    stars: rating.stars,
    tags: rating.tags
  })));
  if (insertError?.code === '23505') {
    throw new AppError('RATING_ALREADY_SUBMITTED', 'Você já enviou essa avaliação.', 409);
  }
  throwOnError(insertError);

  const { data: users, error: usersError } = await supabase.from('users')
    .select('id,fair_play_avg,fair_play_count').in('id', ratedIds);
  throwOnError(usersError);
  for (const user of users || []) {
    const newRatings = ratings.filter((rating) => rating.rated_user_id === user.id).map((rating) => rating.stars);
    const updated = calculateIncrementalAverage(user.fair_play_avg, user.fair_play_count, newRatings);
    const { error } = await supabase.from('users').update({
      fair_play_avg: updated.average,
      fair_play_count: updated.count
    }).eq('id', user.id);
    throwOnError(error);
  }
  await grantEligibleBadges([userId, ...ratedIds]);
  return { status: 'ok', ratings_submitted: ratings.length };
}

export async function submitVenueReview(matchId, userId, condition) {
  const match = await getReviewableMatch(matchId, userId);
  if (!match.venue_id) {
    throw new AppError('VENUE_NOT_AVAILABLE', 'Esta partida não tem um local cadastrado para avaliar.', 422);
  }
  const { data, error } = await supabase.from('venue_reviews').upsert({
    match_id: matchId,
    venue_id: match.venue_id,
    user_id: userId,
    condition
  }, { onConflict: 'match_id,user_id' }).select('id,condition').single();
  throwOnError(error);
  return data;
}

export async function submitHighlight(matchId, userId, { category, nominee_id: nomineeId }) {
  await getReviewableMatch(matchId, userId);
  if (nomineeId === userId) {
    throw new AppError('SELF_HIGHLIGHT_NOT_ALLOWED', 'Você não pode indicar a si mesmo.', 422);
  }
  const { data: nominee, error: nomineeError } = await supabase.from('match_players')
    .select('id').eq('match_id', matchId).eq('user_id', nomineeId).eq('status', 'presente').maybeSingle();
  throwOnError(nomineeError);
  if (!nominee) throw new AppError('HIGHLIGHT_TARGET_NOT_PRESENT', 'O destaque deve ser um jogador presente na partida.', 422);
  const { data, error } = await supabase.from('match_highlights').upsert({
    match_id: matchId,
    voter_id: userId,
    nominee_id: nomineeId,
    category
  }, { onConflict: 'match_id,voter_id,category' }).select('id,category,nominee_id').single();
  throwOnError(error);
  return data;
}

export async function recordOrganizerStrike(matchId, organizerId, userId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,organizer_id,starts_at,status').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || match.organizer_id !== organizerId) {
    throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  }
  if (match.status === 'cancelado' || new Date(match.starts_at) > new Date()) {
    throw new AppError('MATCH_NOT_FINISHED', 'O furo só pode ser registrado após o início da partida.', 409);
  }
  const result = await registerNoShow({
    matchId, userId, reportedBy: organizerId, source: 'organizador'
  });
  if (result.reason === 'player_not_confirmed') {
    throw new AppError('PLAYER_NOT_CONFIRMED', 'O jogador não tem uma inscrição confirmada nesta partida.', 409);
  }
  return { status: result.recorded ? 'registered' : 'already_recorded' };
}

export async function grantEligibleBadges(userIds) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (!ids.length) return [];
  const { data: users, error } = await supabase.from('users')
    .select('id,fair_play_avg,fair_play_count,attendance_score,games_played')
    .in('id', ids);
  throwOnError(error);
  const awards = [];
  for (const user of users || []) {
    const games = Number(user.games_played || 0);
    const attendance = Number(user.attendance_score || 0);
    const fairPlay = Number(user.fair_play_avg || 0);
    if (games >= 20 && attendance >= 4.5) {
      awards.push({ user_id: user.id, code: 'vip_pro' }, { user_id: user.id, code: 'assiduo' });
    }
    if (fairPlay >= 4.8 && Number(user.fair_play_count || 0) >= 10) {
      awards.push({ user_id: user.id, code: 'fair_play' });
    }
  }
  if (awards.length) {
    const { error: awardError } = await supabase.from('user_badges')
      .upsert(awards, { onConflict: 'user_id,code', ignoreDuplicates: true });
    throwOnError(awardError);
  }
  return awards;
}
