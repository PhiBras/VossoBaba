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

export async function previewSplit(total_cost_cents, max_players, goalkeeper_free) {
  return api('/matches/split-preview', {
    method: 'POST',
    body: JSON.stringify({ total_cost_cents, max_players, goalkeeper_free })
  });
}
