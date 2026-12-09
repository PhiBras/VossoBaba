import { randomUUID } from 'crypto';
import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { calculateRefundPct, splitCents } from '../utils/matchCalculations.js';
import { calculatePositionSlots } from '../utils/matchSlots.js';
import { isPositionForModality, legacyPositions, positionsForModality } from '../utils/positions.js';
import { filterMyMatchRows } from '../utils/myMatches.js';
import { createPixPayment, refundPaymentForPlayer } from './paymentService.js';
import { registerNoShow } from './strikeService.js';
import { grantEligibleBadges } from './ratingService.js';

export { calculateRefundPct, splitCents };

function throwOnError(error) {
  if (error) throw error;
}

function mapPlayer(player) {
  return {
    id: player.id,
    userId: player.user_id,
    name: player.user?.name || 'Jogador',
    avatarUrl: player.user?.avatar_url || null,
    position: player.position,
    status: player.status,
    createdAt: player.created_at
  };
}

function mapMatch(row, viewerId = null) {
  const players = (row.match_players || []).map(mapPlayer);
  const slots = calculatePositionSlots({
    modality: row.modality || 'society',
    neededPositions: row.needed_positions || {},
    maxPlayers: row.max_players,
    players
  });
  const seated = players.filter((player) => ['confirmado', 'presente', 'pendente_pagamento'].includes(player.status));
  const myPlayer = players.find((player) => player.userId === viewerId && player.status !== 'cancelado');
  const myPayment = (row.match_players || []).find((player) =>
    player.user_id === viewerId && player.status !== 'cancelado')?.payment
    ?.slice().sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
  return {
    id: row.id,
    title: row.title,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    modality: row.modality || 'society',
    level: row.level,
    maxPlayers: row.max_players,
    totalCostCents: row.total_cost_cents,
    priceCents: row.price_cents,
    goalkeeperFree: row.goalkeeper_free,
    neededPositions: row.needed_positions || {},
    customRules: row.custom_rules || null,
    missingPositions: Object.fromEntries(
      Object.entries(row.needed_positions || {}).map(([position, count]) => [
        position,
        Math.max(0, count - seated.filter((player) => player.position === position).length)
      ]).filter(([, count]) => count > 0)
    ),
    privacy: row.privacy,
    minFairPlay: Number(row.min_fair_play),
    isRecurring: row.is_recurring,
    status: row.status,
    venue: row.venue ? {
      id: row.venue.id,
      name: row.venue.name,
      neighborhood: row.venue.neighborhood,
      address: row.venue.address
    } : null,
    organizer: row.organizer ? {
      id: row.organizer.id,
      name: row.organizer.name,
      fairPlayAvg: Number(row.organizer.fair_play_avg)
    } : null,
    occupiedSlots: seated.length,
    missingSlots: Math.max(0, row.max_players - seated.length),
    positionAvailability: Object.fromEntries([
      ...positionsForModality(row.modality || 'society'),
      ...legacyPositions.filter((position) => Number(row.needed_positions?.[position]) > 0)
    ].map((position) => [
      position,
      slots.positionSlots[position] || 0
    ])),
    anyPositionSlots: slots.anyPositionSlots,
    myStatus: row.organizer_id === viewerId ? 'organizador' : myPlayer?.status || null,
    ...(myPayment ? { myPayment: {
      id: myPayment.id,
      status: myPayment.status,
      amountCents: myPayment.amount_cents,
      refundedCents: myPayment.refunded_cents,
      escrowStatus: myPayment.escrow_status,
      expiresAt: myPayment.pix_expires_at
    } } : {}),
    ...(row.invite_code && row.organizer_id === viewerId ? { inviteCode: row.invite_code } : {}),
    players: players.map(({ id, userId, name, avatarUrl, position, status, createdAt }) =>
      ({ id, userId, name, avatarUrl, position, status, createdAt }))
  };
}

const matchSelect = '*,venue:venues(id,name,neighborhood,address),organizer:users!matches_organizer_id_fkey(id,name,fair_play_avg),match_players(id,user_id,position,status,created_at,user:users(name,avatar_url),payment:payments(id,status,amount_cents,refunded_cents,escrow_status,pix_expires_at,created_at))';

export async function listMatches(filters = {}, viewerId = null) {
  let venueIds = [];
  const term = filters.q?.replace(/[,*()%_\\]/g, ' ').trim();
  if (term) {
    const { data: venues, error: venueError } = await supabase.from('venues')
      .select('id').ilike('name', `%${term}%`);
    throwOnError(venueError);
    venueIds = (venues || []).map((venue) => venue.id);
  }
  let query = supabase.from('matches').select(matchSelect)
    .in('status', ['aberto', 'confirmado'])
    .gt('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: true });
  if (filters.level) query = query.eq('level', filters.level);
  if (filters.privacy) query = query.eq('privacy', filters.privacy);
  if (filters.venue_id) query = query.eq('venue_id', filters.venue_id);
  if (term) {
    const alternatives = [`title.ilike.%${term}%`, ...(venueIds.length ? [`venue_id.in.(${venueIds.join(',')})`] : [])];
    query = query.or(alternatives.join(','));
  }
  const { data, error } = await query;
  throwOnError(error);
  return (data || []).map((row) => mapMatch(row, viewerId));
}

export async function listMyMatches(userId) {
  const [organized, participated] = await Promise.all([
    supabase.from('matches').select('id').eq('organizer_id', userId),
    supabase.from('match_players').select('match_id').eq('user_id', userId)
      .in('status', ['pendente_pagamento', 'confirmado', 'lista_espera', 'presente', 'furo', 'cancelado'])
  ]);
  throwOnError(organized.error);
  throwOnError(participated.error);
  const ids = [...new Set([
    ...(organized.data || []).map((row) => row.id),
    ...(participated.data || []).map((row) => row.match_id)
  ])];
  if (!ids.length) return [];
  const { data, error } = await supabase.from('matches').select(matchSelect)
    .in('id', ids).order('starts_at', { ascending: false });
  throwOnError(error);
  return filterMyMatchRows(data || [], userId).map((row) => ({
    ...mapMatch(row, userId),
    myStatus: row.myStatus,
    ...(row.organizer_id === userId && row.invite_code ? { inviteCode: row.invite_code } : {})
  }));
}

export async function getMatch(id, viewerId = null) {
  const { data, error } = await supabase.from('matches').select(matchSelect)
    .eq('id', id).maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada.', 404);
  return mapMatch(data, viewerId);
}

export async function createMatch(userId, payload) {
  if (new Date(payload.starts_at).getTime() <= Date.now()) {
    throw new AppError('MATCH_STARTS_IN_PAST', 'A partida precisa começar no futuro.', 422);
  }
  if (payload.slot_id) {
    const { data: slot, error } = await supabase.from('venue_slots').select('id,venue_id,is_active')
      .eq('id', payload.slot_id).eq('venue_id', payload.venue_id).maybeSingle();
    throwOnError(error);
    if (!slot || !slot.is_active) throw new AppError('INVALID_SLOT', 'O horário selecionado não está disponível.', 422);
  }
  if (payload.venue_id) {
    const { data: venue, error } = await supabase.from('venues').select('id')
      .eq('id', payload.venue_id).eq('is_active', true).maybeSingle();
    throwOnError(error);
    if (!venue) throw new AppError('VENUE_NOT_FOUND', 'Local não encontrado ou inativo.', 404);
  }

  const { data: match, error } = await supabase.from('matches').insert({
    organizer_id: userId,
    venue_id: payload.venue_id || null,
    slot_id: payload.slot_id || null,
    title: payload.title,
    starts_at: payload.starts_at,
    ends_at: payload.ends_at || null,
    level: payload.level,
    modality: payload.modality,
    max_players: payload.max_players,
    total_cost_cents: payload.total_cost_cents,
    price_cents: splitCents(payload.total_cost_cents, payload.max_players, payload.goalkeeper_free).price_cents,
    goalkeeper_free: payload.goalkeeper_free,
    needed_positions: payload.needed_positions,
    privacy: payload.privacy,
    min_fair_play: payload.min_fair_play,
    custom_rules: payload.custom_rules || null,
    ...(payload.privacy === 'convidados' ? { invite_code: randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase() } : {}),
    is_recurring: payload.is_recurring
  }).select('id').single();
  throwOnError(error);

  const { error: playerError } = await supabase.from('match_players').insert({
    match_id: match.id,
    user_id: userId,
    position: 'Meia-Atacante',
    status: 'confirmado',
    checkin_token: randomUUID()
  });
  throwOnError(playerError);
  const created = await getMatch(match.id);
  if (payload.privacy === 'convidados') {
    const { data: createdRow, error: createdError } = await supabase.from('matches')
      .select('invite_code').eq('id', match.id).single();
    throwOnError(createdError);
    created.inviteCode = createdRow.invite_code;
  }
  created.myStatus = 'organizador';
  return created;
}

export async function joinMatch(matchId, userId, { position, invite_code, accepted_custom_rules }) {
  const { data: user, error: userError } = await supabase.from('users')
    .select('profile_complete,cpf,phone,preferred_position,blocked_until,fair_play_avg')
    .eq('id', userId).maybeSingle();
  throwOnError(userError);
  if (!user || !user.profile_complete || !user.cpf || !user.phone || !user.preferred_position) {
    throw new AppError('PROFILE_INCOMPLETE', 'Complete seu perfil antes de entrar em uma partida.', 422);
  }
  if (user.blocked_until && new Date(user.blocked_until) > new Date()) {
    throw new AppError('USER_BLOCKED', 'Sua conta está bloqueada temporariamente.', 403);
  }

  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,max_players,price_cents,status,starts_at,privacy,min_fair_play,modality,needed_positions,custom_rules,invite_code')
    .eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || !['aberto', 'confirmado'].includes(match.status) || new Date(match.starts_at) <= new Date()) {
    throw new AppError('MATCH_NOT_AVAILABLE', 'Esta partida não está disponível.', 409);
  }
  if (match.privacy === 'nota_minima' && Number(user.fair_play_avg) < Number(match.min_fair_play)) {
    throw new AppError('FAIR_PLAY_TOO_LOW', 'Sua nota Fair Play não atende ao mínimo desta partida.', 403);
  }
  if (match.privacy === 'convidados' && (!invite_code || invite_code !== match.invite_code)) {
    throw new AppError('INVALID_INVITE_CODE', 'Informe um código de convite válido.', 403);
  }
  if (match.privacy === 'regras_proprias' && !accepted_custom_rules) {
    throw new AppError('CUSTOM_RULES_NOT_ACCEPTED', 'Leia e aceite as regras da partida para continuar.', 422);
  }
  const chosenPosition = position === 'Qualquer posição' ? user.preferred_position : position;
  if (!isPositionForModality(chosenPosition, match.modality || 'society')) {
    throw new AppError('INVALID_POSITION_FOR_MODALITY', 'Essa posição não está disponível nesta modalidade.', 422);
  }

  const { data: existing, error: existingError } = await supabase.from('match_players')
    .select('id,status').eq('match_id', matchId).eq('user_id', userId).maybeSingle();
  throwOnError(existingError);
  if (existing && existing.status !== 'cancelado') {
    throw new AppError('ALREADY_JOINED', 'Você já está inscrito nesta partida.', 409);
  }

  const { data: currentPlayers, error: playersError } = await supabase.from('match_players')
    .select('position,status').eq('match_id', matchId);
  throwOnError(playersError);
  const slots = calculatePositionSlots({
    modality: match.modality || 'society',
    neededPositions: match.needed_positions || {},
    maxPlayers: match.max_players,
    players: currentPlayers || []
  });
  const waitlisted = slots.occupied >= match.max_players;
  if (!waitlisted) {
    const availability = slots.positionSlots[chosenPosition] || 0;
    if (position === 'Qualquer posição' ? slots.anyPositionSlots < 1 : availability < 1) {
      throw new AppError('POSITION_SLOTS_FULL', 'Não há vaga disponível para essa posição.', 409);
    }
  }
  const values = {
    position: chosenPosition,
    status: waitlisted ? 'lista_espera' : Number(match.price_cents) > 0 ? 'pendente_pagamento' : 'confirmado',
    waitlisted_at: waitlisted ? new Date().toISOString() : null,
    checkin_token: randomUUID(),
    cancelled_at: null,
    refund_pct: null
  };
  const result = existing
    ? await supabase.from('match_players').update(values).eq('id', existing.id).select('*').single()
    : await supabase.from('match_players').insert({ match_id: matchId, user_id: userId, ...values }).select('*').single();
  throwOnError(result.error);
  const payment = waitlisted || Number(match.price_cents) === 0 ? null : await createPixPayment(result.data.id);
  return { match_player: result.data, payment };
}

export async function leaveMatch(matchId, userId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('starts_at,status,organizer_id').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || !['aberto', 'confirmado'].includes(match.status) || new Date(match.starts_at) <= new Date()) {
    throw new AppError('MATCH_NOT_AVAILABLE', 'Esta partida não está disponível para saída.', 409);
  }
  const { data: player, error: playerError } = await supabase.from('match_players').select('id,status')
    .eq('match_id', matchId).eq('user_id', userId)
    .in('status', ['pendente_pagamento', 'confirmado', 'lista_espera', 'presente', 'furo'])
    .maybeSingle();
  throwOnError(playerError);
  if (!player) throw new AppError('MATCH_PLAYER_NOT_FOUND', 'Sua inscrição ativa não foi encontrada.', 404);
  const refundPct = calculateRefundPct(match.starts_at);
  const { data: approvedPayment, error: paymentError } = await supabase.from('payments')
    .select('id,amount_cents,refunded_cents').eq('match_player_id', player.id).eq('status', 'approved').limit(1).maybeSingle();
  throwOnError(paymentError);
  const refundCents = await refundPaymentForPlayer(player.id, refundPct, match.organizer_id);
  const { error } = await supabase.from('match_players').update({
    status: 'cancelado',
    cancelled_at: new Date().toISOString(),
    refund_pct: refundPct
  }).eq('id', player.id);
  throwOnError(error);
  await promoteWaitlist(matchId);
  return {
    refund_pct: refundPct,
    refund_cents: refundCents,
    has_payment: Boolean(approvedPayment),
    refund_message: approvedPayment && refundCents > 0
      ? env.PAYMENTS_MODE === 'sandbox'
        ? 'registrado no ledger local; o Sandbox não processa o reembolso financeiro'
        : 'solicitado ao Mercado Pago; o prazo depende do provedor'
      : null
  };
}

export async function promoteWaitlist(matchId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('max_players,title,price_cents,status,starts_at').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || !['aberto', 'confirmado'].includes(match.status) || new Date(match.starts_at) <= new Date()) return null;
  const { count, error: countError } = await supabase.from('match_players')
    .select('id', { count: 'exact', head: true }).eq('match_id', matchId)
    .in('status', ['confirmado', 'presente', 'pendente_pagamento']);
  throwOnError(countError);
  if ((count || 0) >= match.max_players) return null;

  const { data: next, error: nextError } = await supabase.from('match_players')
    .select('id,user_id').eq('match_id', matchId).eq('status', 'lista_espera')
    .order('waitlisted_at', { ascending: true }).limit(1).maybeSingle();
  throwOnError(nextError);
  if (!next) return null;
  const promotedAt = new Date().toISOString();
  const { data: promoted, error } = await supabase.from('match_players')
    .update({
      status: Number(match.price_cents) > 0 ? 'pendente_pagamento' : 'confirmado',
      promoted_at: promotedAt
    })
    .eq('id', next.id).eq('status', 'lista_espera').select('*').maybeSingle();
  throwOnError(error);
  if (!promoted) return null;
  const { error: notificationError } = await supabase.from('notifications').insert({
    user_id: next.user_id,
    title: 'Vaga disponível',
    message: `Uma vaga foi liberada em ${match.title}. Confirme sua participação.`,
    icon: 'users',
    data: { match_id: matchId, match_player_id: promoted.id }
  });
  throwOnError(notificationError);
  const payment = Number(match.price_cents) > 0 ? await createPixPayment(promoted.id) : null;
  return { ...promoted, payment };
}

export async function cancelMatch(matchId, userId, reason) {
  const { data: match, error: fetchError } = await supabase.from('matches')
    .select('id,title,status,starts_at').eq('id', matchId).eq('organizer_id', userId).maybeSingle();
  throwOnError(fetchError);
  if (!match) throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  if (['cancelado', 'encerrado'].includes(match.status)) {
    throw new AppError('MATCH_ALREADY_CLOSED', 'Esta partida já foi encerrada.', 409);
  }
  if (!['aberto', 'confirmado'].includes(match.status) || new Date(match.starts_at).getTime() <= Date.now()) {
    throw new AppError('MATCH_CANCELLATION_UNAVAILABLE', 'Este baba já aconteceu ou não pode mais ser cancelado.', 409);
  }
  const { data: players, error: playersError } = await supabase.from('match_players')
    .select('id,user_id,status').eq('match_id', matchId).neq('status', 'cancelado');
  throwOnError(playersError);
  const refundPct = 100;
  for (const player of players || []) await refundPaymentForPlayer(player.id, refundPct, userId);
  const { error } = await supabase.from('matches').update({
    status: 'cancelado',
    cancelled_reason: reason || 'Cancelada pelo organizador.'
  }).eq('id', matchId);
  throwOnError(error);
  const { error: playerUpdateError } = await supabase.from('match_players').update({
    status: 'cancelado',
    cancelled_at: new Date().toISOString(),
    refund_pct: refundPct
  }).eq('match_id', matchId).neq('status', 'cancelado');
  throwOnError(playerUpdateError);
  const ids = [...new Set((players || []).map((player) => player.user_id).filter((id) => id !== userId))];
  if (ids.length) {
    const { error: notificationError } = await supabase.from('notifications').insert(ids.map((id) => ({
      user_id: id,
      title: 'Partida cancelada',
      message: `A partida ${match.title} foi cancelada pelo organizador.`,
      icon: 'bell',
      data: { match_id: matchId }
    })));
    throwOnError(notificationError);
  }
  return { status: 'cancelado' };
}

export async function getMyCheckin(matchId, userId) {
  const { data, error } = await supabase.from('match_players')
    .select('checkin_token,status,match:matches!inner(*)')
    .eq('match_id', matchId).eq('user_id', userId).maybeSingle();
  throwOnError(error);
  const activeStatuses = ['aberto', 'confirmado', 'em_andamento'];
  const matchStartsAt = data?.match ? new Date(data.match.starts_at) : null;
  const endsAt = data?.match
    ? new Date(data.match.ends_at || matchStartsAt.getTime() + 2 * 60 * 60 * 1000)
    : null;
  if (!data || !data.match || data.status !== 'confirmado' ||
      !activeStatuses.includes(data.match.status) || endsAt <= new Date()) {
    throw new AppError('CHECKIN_NOT_AVAILABLE', 'Seu QR de check-in não está disponível.', 404);
  }
  const startsAt = new Date(data.match.starts_at);
  return {
    checkin_token: data.checkin_token,
    opens_at: new Date(startsAt.getTime() - env.CHECKIN_OPENS_MINUTES_BEFORE * 60000).toISOString(),
    closes_at: new Date(startsAt.getTime() - env.CHECKIN_CLOSES_MINUTES_BEFORE * 60000).toISOString()
  };
}

export async function checkinPlayer(matchId, organizerId, { token, match_player_id: matchPlayerId }) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,starts_at,status').eq('id', matchId).eq('organizer_id', organizerId).maybeSingle();
  throwOnError(matchError);
  if (!match) throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  if (!['aberto', 'confirmado', 'em_andamento'].includes(match.status)) {
    throw new AppError('CHECKIN_NOT_AVAILABLE', 'O check-in não está disponível para esta partida.', 409);
  }
  const now = new Date();
  const startsAt = new Date(match.starts_at);
  const opensAt = startsAt.getTime() - env.CHECKIN_OPENS_MINUTES_BEFORE * 60000;
  const closesAt = startsAt.getTime() - env.CHECKIN_CLOSES_MINUTES_BEFORE * 60000;
  if (now.getTime() < opensAt || now.getTime() > closesAt) {
    throw new AppError('CHECKIN_WINDOW_CLOSED', 'O check-in só pode ser feito dentro da janela permitida.', 409);
  }
  let playerQuery = supabase.from('match_players')
    .update({ status: 'presente', checked_in_at: now.toISOString() })
    .eq('match_id', matchId).eq('status', 'confirmado');
  playerQuery = matchPlayerId
    ? playerQuery.eq('id', matchPlayerId)
    : playerQuery.eq('checkin_token', token);
  const { data: player, error } = await playerQuery.select('id,user_id').maybeSingle();
  throwOnError(error);
  if (!player) throw new AppError('INVALID_CHECKIN_TOKEN', 'Token inválido ou jogador já registrado.', 404);
  return { status: 'presente', user_id: player.user_id };
}

async function releasePlayerPayments(matchId, matchPlayerId, organizerId) {
  const { data: payments, error } = await supabase.from('payments')
    .select('*').eq('match_player_id', matchPlayerId).in('escrow_status', ['held', 'released']);
  throwOnError(error);
  for (const payment of payments || []) {
    const { data: ledger, error: ledgerError } = await supabase.from('escrow_ledger')
      .select('id').eq('payment_id', payment.id).eq('entry_type', 'release').limit(1).maybeSingle();
    throwOnError(ledgerError);
    if (payment.escrow_status === 'held') {
      const { data: released, error: updateError } = await supabase.from('payments').update({
        escrow_status: 'released',
        released_at: new Date().toISOString()
      }).eq('id', payment.id).eq('escrow_status', 'held').select('id').maybeSingle();
      throwOnError(updateError);
      if (!released) continue;
    }
    if (!ledger) {
      const { error: insertError } = await supabase.from('escrow_ledger').insert({
        payment_id: payment.id,
        match_id: matchId,
        entry_type: 'release',
        amount_cents: payment.amount_cents - Number(payment.refunded_cents || 0),
        to_user_id: organizerId,
        note: 'Valor liberado ao organizador após finalização da partida.'
      });
      throwOnError(insertError);
    }
  }
}

async function syncGamesPlayed(userId, matchId) {
  const { count, error } = await supabase.from('match_players')
    .select('match_id,match:matches!inner(status)', { count: 'exact', head: true })
    .eq('user_id', userId).eq('status', 'presente')
    .eq('match.status', 'encerrado').neq('match_id', matchId);
  throwOnError(error);
  const { error: updateError } = await supabase.from('users')
    .update({ games_played: (count || 0) + 1 }).eq('id', userId);
  throwOnError(updateError);
}

export async function finalizeMatch(matchId, organizerId, now = new Date()) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id,organizer_id,starts_at,status').eq('id', matchId).maybeSingle();
  throwOnError(matchError);
  if (!match || match.organizer_id !== organizerId) {
    throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  }
  if (match.status === 'cancelado') {
    throw new AppError('MATCH_ALREADY_CLOSED', 'Uma partida cancelada não pode ser finalizada.', 409);
  }
  if (new Date(match.starts_at) > now) {
    throw new AppError('MATCH_NOT_STARTED', 'A partida só pode ser finalizada após o horário de início.', 409);
  }
  const { data: players, error } = await supabase.from('match_players')
    .select('id,user_id,status').eq('match_id', matchId)
    .in('status', ['presente', 'confirmado', 'furo']);
  throwOnError(error);

  for (const player of players || []) {
    if (player.status === 'presente') {
      await releasePlayerPayments(matchId, player.id, organizerId);
      continue;
    }
    if (player.status === 'confirmado') {
      await registerNoShow({
        matchId,
        userId: player.user_id,
        reportedBy: organizerId,
        source: 'auto',
        now
      });
    }
    await releasePlayerPayments(matchId, player.id, organizerId);
  }
  const presentPlayerIds = (players || []).filter((player) => player.status === 'presente')
    .map((player) => player.user_id);
  for (const userId of new Set(presentPlayerIds)) await syncGamesPlayed(userId, matchId);
  await grantEligibleBadges((players || []).map((player) => player.user_id));
  const { error: closeError } = await supabase.from('matches').update({ status: 'encerrado' })
    .eq('id', matchId).neq('status', 'cancelado');
  throwOnError(closeError);
  return { status: 'encerrado' };
}

export async function getMatchCash(matchId, organizerId) {
  const { data: match, error: matchError } = await supabase.from('matches')
    .select('id').eq('id', matchId).eq('organizer_id', organizerId).maybeSingle();
  throwOnError(matchError);
  if (!match) throw new AppError('MATCH_NOT_FOUND', 'Partida não encontrada ou você não é o organizador.', 404);
  const { data: entries, error } = await supabase.from('escrow_ledger')
    .select('entry_type,amount_cents').eq('match_id', matchId);
  throwOnError(error);
  const totals = (entries || []).reduce((result, entry) => {
    if (entry.entry_type === 'hold') result.held_cents += entry.amount_cents;
    if (entry.entry_type === 'release') result.released_cents += entry.amount_cents;
    if (entry.entry_type === 'refund') result.refunded_cents += entry.amount_cents;
    return result;
  }, { held_cents: 0, released_cents: 0, refunded_cents: 0 });
  totals.held_cents = Math.max(0, totals.held_cents - totals.released_cents - totals.refunded_cents);
  return totals;
}
