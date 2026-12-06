import { randomUUID } from 'crypto';
import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { drawBalancedTeams } from '../utils/teamDraw.js';

function throwOnError(error) {
  if (error) throw error;
}

function publicPlayer(player) {
  return {
    user_id: player.id,
    match_player_id: player.match_player_id,
    name: player.name || 'Jogador',
    position: player.is_goalkeeper_line ? 'Goleiro de linha' : player.position,
    fair_play_avg: Number(player.fair_play_avg || 0),
    is_goalkeeper_line: Boolean(player.is_goalkeeper_line)
  };
}

function mapTeam(team) {
  const players = team.map(publicPlayer);
  return {
    players,
    fair_play_sum: Number(players.reduce((sum, player) => sum + player.fair_play_avg, 0).toFixed(2))
  };
}

export async function drawMatchTeams(matchId, organizerId, requestedSeed) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,status,organizer_id').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || match.organizer_id !== organizerId) {
    throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  }
  if (match.status !== 'confirmado') {
    throw new AppError('MATCH_NOT_CONFIRMED', 'O sorteio fica disponível quando a partida estiver confirmada.', 409);
  }

  const { data: rows, error } = await supabase.from('match_players')
    .select('id,user_id,position,status,user:users(name,fair_play_avg,engagement_points)')
    .eq('match_id', matchId).in('status', ['confirmado', 'presente']);
  throwOnError(error);
  const players = (rows || []).map((row) => ({
    id: row.user_id,
    match_player_id: row.id,
    name: row.user?.name,
    position: row.position,
    status: row.status,
    fair_play_avg: Number(row.user?.fair_play_avg || 0),
    engagement_points: Number(row.user?.engagement_points || 0)
  }));
  const seed = requestedSeed || randomUUID();
  const result = drawBalancedTeams(players, seed);

  for (const teamName of ['verde', 'preto']) {
    const userIds = result.teams[teamName].players.map((player) => player.id);
    if (!userIds.length) continue;
    const { error: updateError } = await supabase.from('match_players')
      .update({ team: teamName }).eq('match_id', matchId)
      .in('user_id', userIds).in('status', ['confirmado', 'presente']);
    throwOnError(updateError);
  }

  const mapAssignedTeam = (team) => ({
    players: team.players.map((player) => publicPlayer({
      ...player,
      match_player_id: players.find((candidate) => candidate.id === player.id)?.match_player_id
    })),
    fair_play_sum: team.fair_play_sum
  });
  return {
    seed: result.seed,
    teams: {
      verde: mapAssignedTeam(result.teams.verde),
      preto: mapAssignedTeam(result.teams.preto)
    }
  };
}

export async function getMatchTeams(matchId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match) throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada.', 404);
  const { data: rows, error } = await supabase.from('match_players')
    .select('id,user_id,position,status,team,user:users(name,fair_play_avg,engagement_points)')
    .eq('match_id', matchId).in('status', ['confirmado', 'presente'])
    .not('team', 'is', null);
  throwOnError(error);
  const teams = { verde: [], preto: [] };
  for (const row of rows || []) {
    if (!teams[row.team]) continue;
    teams[row.team].push({
      id: row.user_id,
      match_player_id: row.id,
      name: row.user?.name,
      position: row.position,
      fair_play_avg: Number(row.user?.fair_play_avg || 0),
      engagement_points: Number(row.user?.engagement_points || 0)
    });
  }
  const goalkeeperCount = [...teams.verde, ...teams.preto]
    .filter((player) => player.position === 'Goleiro').length;
  if (goalkeeperCount === 1) {
    const lineKeeper = teams.preto.filter((player) =>
      ['Zagueiro / Fixo', 'Zagueiro', 'Fixo'].includes(player.position))
      .sort((a, b) => b.fair_play_avg - a.fair_play_avg || b.engagement_points - a.engagement_points)[0];
    if (lineKeeper) lineKeeper.is_goalkeeper_line = true;
  }
  return {
    teams: {
      verde: mapTeam(teams.verde),
      preto: mapTeam(teams.preto)
    }
  };
}
