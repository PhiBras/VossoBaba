import { api } from './api.js';

export async function listMatches(filters = {}) {
  const params = new URLSearchParams();
  for (const key of ['q', 'level', 'privacy', 'venue_id']) {
    if (filters[key]) params.set(key, filters[key]);
  }
  const query = params.toString();
  const result = await api(`/matches${query ? `?${query}` : ''}`);
  return result.matches;
}

export async function listMyMatches() {
  const result = await api('/matches/mine');
  return result.matches;
}

export async function createMatch(match) {
  const result = await api('/matches', {
    method: 'POST',
    body: JSON.stringify(match)
  });
  return result.match;
}

export async function joinMatch(id, options) {
  return api(`/matches/${encodeURIComponent(id)}/join`, {
    method: 'POST',
    body: JSON.stringify(typeof options === 'string' ? { position: options } : options)
  });
}

export async function leaveMatch(id) {
  return api(`/matches/${encodeURIComponent(id)}/leave`, { method: 'POST' });
}

export async function cancelMatch(id, cancelled_reason) {
  return api(`/matches/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ cancelled_reason })
  });
}

export async function getMyCheckin(id) {
  const result = await api(`/matches/${encodeURIComponent(id)}/my-qr`);
  return result.checkin;
}

export async function checkinPlayer(id, checkin) {
  return api(`/matches/${encodeURIComponent(id)}/checkin`, {
    method: 'POST',
    body: JSON.stringify(typeof checkin === 'string' ? { token: checkin } : checkin)
  });
}

export async function finalizeMatch(id) {
  return api(`/matches/${encodeURIComponent(id)}/finalize`, { method: 'POST' });
}

export async function getMatchCash(id) {
  const result = await api(`/matches/${encodeURIComponent(id)}/cash`);
  return result.cash;
}

export async function getMatch(id) {
  const result = await api(`/matches/${encodeURIComponent(id)}`);
  return result.match;
}

export async function drawMatchTeams(id, seed) {
  const result = await api(`/matches/${encodeURIComponent(id)}/draw`, {
    method: 'POST',
    body: JSON.stringify(seed ? { seed } : {})
  });
  return result;
}

export async function getMatchTeams(id) {
  return api(`/matches/${encodeURIComponent(id)}/teams`);
}

export async function getMyRatings(id) {
  const result = await api(`/matches/${encodeURIComponent(id)}/ratings/mine`);
  return result.ratings;
}

export async function submitMatchRatings(id, ratings) {
  return api(`/matches/${encodeURIComponent(id)}/ratings`, {
    method: 'POST',
    body: JSON.stringify({ ratings })
  });
}

export async function submitVenueReview(id, condition) {
  return api(`/matches/${encodeURIComponent(id)}/venue-review`, {
    method: 'POST',
    body: JSON.stringify({ condition })
  });
}

export async function submitMatchHighlight(id, category, nominee_id) {
  return api(`/matches/${encodeURIComponent(id)}/highlights`, {
    method: 'POST',
    body: JSON.stringify({ category, nominee_id })
  });
}

export async function recordMatchStrike(id, user_id) {
  return api(`/matches/${encodeURIComponent(id)}/strikes`, {
    method: 'POST',
    body: JSON.stringify({ user_id })
  });
}

export async function previewSplit(total_cost_cents, max_players, goalkeeper_free) {
  return api('/matches/split-preview', {
    method: 'POST',
    body: JSON.stringify({ total_cost_cents, max_players, goalkeeper_free })
  });
}
