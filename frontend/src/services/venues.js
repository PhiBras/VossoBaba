import { api } from './api.js';

export async function listVenues(filters = {}, { signal } = {}) {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.floorType && filters.floorType !== 'todos') params.set('floor_type', filters.floorType);
  if (filters.category && filters.category !== 'todas') params.set('category', filters.category);
  if (filters.amenities?.length) params.set('amenities', filters.amenities.join(','));

  const query = params.toString();
  const result = await api(`/venues${query ? `?${query}` : ''}`, { signal });
  return result.venues;
}

export async function getVenue(id) {
  const result = await api(`/venues/${encodeURIComponent(id)}`);
  return result.venue;
}

export async function createVenue(formData) {
  const result = await api('/venues', { method: 'POST', body: formData });
  return result.venue;
}

export async function updateVenue(id, venue) {
  const result = await api(`/venues/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(venue)
  });
  return result.venue;
}

export async function deleteVenue(id) {
  return api(`/venues/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function listMyVenues() {
  const result = await api('/venues/mine');
  return result.venues;
}
