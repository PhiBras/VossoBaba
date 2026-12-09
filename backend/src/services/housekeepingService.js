import { env } from '../config/env.js';
import { supabase } from '../config/supabase.js';
import { finalizeMatch, promoteWaitlist } from './matchService.js';

function throwOnError(error) {
  if (error) throw error;
}

async function runHousekeepingOnce(now) {
  const nowIso = now.toISOString();
  const { data: pastMatches, error: pastError } = await supabase.from('matches')
    .select('*').in('status', ['aberto', 'confirmado', 'em_andamento'])
    .lte('starts_at', nowIso);
  throwOnError(pastError);
  const endedMatches = (pastMatches || []).filter((match) => {
    const defaultEnd = new Date(new Date(match.starts_at).getTime() + 2 * 60 * 60 * 1000);
    return new Date(match.ends_at || defaultEnd) <= now;
  });
  for (const match of endedMatches) await finalizeMatch(match.id, match.organizer_id, now);

  const { data: candidates, error: candidatesError } = await supabase.from('matches')
    .select('id,max_players,confirm_threshold_pct')
    .in('status', ['aberto'])
    .gt('starts_at', nowIso);
  throwOnError(candidatesError);
  for (const match of candidates || []) {
    const { count, error } = await supabase.from('match_players')
      .select('id', { count: 'exact', head: true }).eq('match_id', match.id)
      .in('status', ['confirmado', 'presente']);
    throwOnError(error);
    if ((count || 0) * 100 >= match.max_players * match.confirm_threshold_pct) {
      const { error: updateError } = await supabase.from('matches').update({ status: 'confirmado' })
        .eq('id', match.id).eq('status', 'aberto');
      throwOnError(updateError);
    }
  }

  const expiredBefore = now.getTime() - env.WAITLIST_PAYMENT_MINUTES * 60000;
  const { data: expired, error: expiredError } = await supabase.from('match_players')
    .select('id,match_id,created_at,promoted_at').eq('status', 'pendente_pagamento');
  throwOnError(expiredError);
  const expiredPlayers = (expired || []).filter((row) =>
    new Date(row.promoted_at || row.created_at).getTime() <= expiredBefore);
  const matchIds = [...new Set(expiredPlayers.map((row) => row.match_id))];
  for (const player of expiredPlayers) {
    const { error } = await supabase.from('match_players').update({
      status: 'cancelado',
      cancelled_at: nowIso,
      refund_pct: 100
    }).eq('id', player.id).eq('status', 'pendente_pagamento');
    throwOnError(error);
  }
  if (expiredPlayers.length) {
    const { error: paymentUpdateError } = await supabase.from('payments')
      .update({ status: 'expired' }).in('match_player_id', expiredPlayers.map((player) => player.id))
      .eq('status', 'pending');
    throwOnError(paymentUpdateError);
  }
  for (const matchId of matchIds) {
    while (await promoteWaitlist(matchId)) {}
  }
}

let activeHousekeeping = null;

export function runHousekeeping(now = new Date()) {
  if (activeHousekeeping) return activeHousekeeping;
  activeHousekeeping = runHousekeepingOnce(now).finally(() => {
    activeHousekeeping = null;
  });
  return activeHousekeeping;
}
