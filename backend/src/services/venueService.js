import { randomUUID } from 'crypto';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const venueSelect = '*,venue_photos(id,url,sort_order),venue_slots(id,label,weekday,start_time,end_time,price_cents,kind,is_active)';

function mapVenue(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    neighborhood: row.neighborhood,
    address: row.address,
    city: row.city,
    phone: row.phone,
    floorType: row.floor_type,
    category: row.category,
    description: row.description,
    amenities: row.amenities || [],
    mapsUrl: row.maps_url,
    latitude: row.latitude,
    longitude: row.longitude,
    rating: Number(row.rating_avg || 0),
    ratingCount: row.rating_count || 0,
    isActive: row.is_active,
    photos: (row.venue_photos || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((photo) => ({ id: photo.id, url: photo.url })),
    slots: (row.venue_slots || [])
      .filter((slot) => slot.is_active)
      .map((slot) => ({
        id: slot.id,
        label: slot.label,
        weekday: slot.weekday,
        startTime: slot.start_time,
        endTime: slot.end_time,
        priceCents: slot.price_cents,
        kind: slot.kind
      }))
  };
}

function throwOnError(error) {
  if (error) throw error;
}

async function uploadPhotos(files = []) {
  const uploaded = [];
  const extensionByType = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  for (const file of files) {
    const path = `venues/${randomUUID()}.${extensionByType[file.mimetype]}`;
    const { error } = await supabase.storage
      .from(env.SUPABASE_VENUES_BUCKET)
      .upload(path, file.buffer, { contentType: file.mimetype, upsert: false });
    if (error) {
      if (uploaded.length) {
        const { error: cleanupError } = await supabase.storage
          .from(env.SUPABASE_VENUES_BUCKET)
          .remove(uploaded.map((item) => item.path));
        if (cleanupError) console.error('Falha ao limpar fotos após upload incompleto:', cleanupError.message);
      }
      throw new AppError('VENUE_PHOTO_UPLOAD_FAILED', 'Não foi possível enviar as fotos do local.', 500);
    }

    const { data } = supabase.storage.from(env.SUPABASE_VENUES_BUCKET).getPublicUrl(path);
    uploaded.push({ path, url: data.publicUrl });
  }
  return uploaded;
}

async function cleanupUploaded(uploaded) {
  if (!uploaded.length) return;
  const { error } = await supabase.storage
    .from(env.SUPABASE_VENUES_BUCKET)
    .remove(uploaded.map((item) => item.path));
  if (error) throw error;
}

async function insertVenueRelations(venueId, slots = [], photos = []) {
  if (slots.length) {
    const { error } = await supabase.from('venue_slots').insert(slots.map((slot) => ({
      venue_id: venueId,
      label: slot.label,
      weekday: slot.weekday ?? null,
      start_time: slot.start_time ?? null,
      end_time: slot.end_time ?? null,
      price_cents: slot.price_cents,
      kind: slot.kind || 'normal'
    })));
    throwOnError(error);
  }
  if (photos.length) {
    const { error } = await supabase.from('venue_photos').insert(photos.map((photo, index) => ({
      venue_id: venueId,
      url: photo.url,
      sort_order: index
    })));
    throwOnError(error);
  }
}

async function getOwnedVenue(id, ownerId) {
  const { data, error } = await supabase
    .from('venues')
    .select('id')
    .eq('id', id)
    .eq('owner_id', ownerId)
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('VENUE_NOT_FOUND', 'Local não encontrado.', 404);
  return data;
}

export async function listVenues(filters = {}, ownerId = null) {
  let query = supabase
    .from('venues')
    .select(venueSelect)
    .order('name', { ascending: true });

  if (ownerId) query = query.eq('owner_id', ownerId);
  else query = query.eq('is_active', true);

  if (filters.q) {
    const term = filters.q.replace(/[,*()%_\\]/g, ' ').trim();
    if (term) query = query.or(`name.ilike.%${term}%,neighborhood.ilike.%${term}%`);
  }
  if (filters.floor_type) query = query.eq('floor_type', filters.floor_type);
  if (filters.category) query = query.eq('category', filters.category);

  const { data, error } = await query;
  throwOnError(error);

  const requiredAmenities = filters.amenities
    ? filters.amenities.split(',').map((item) => item.trim()).filter(Boolean)
    : [];
  return (data || [])
    .filter((row) => requiredAmenities.every((amenity) => (row.amenities || []).includes(amenity)))
    .map(mapVenue);
}

export async function getVenue(id) {
  const { data, error } = await supabase
    .from('venues')
    .select(venueSelect)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('VENUE_NOT_FOUND', 'Local não encontrado.', 404);
  return mapVenue(data);
}

export async function createVenue(ownerId, payload, files) {
  const uploaded = await uploadPhotos(files);
  let venueId;
  try {
    const { data, error } = await supabase
      .from('venues')
      .insert({
        owner_id: ownerId,
        name: payload.name,
        neighborhood: payload.neighborhood,
        address: payload.address,
        city: payload.city,
        phone: payload.phone || null,
        floor_type: payload.floor_type,
        category: payload.category,
        description: payload.description || null,
        amenities: payload.amenities,
        maps_url: payload.maps_url || null
      })
      .select('id')
      .single();
    throwOnError(error);
    venueId = data.id;

    await insertVenueRelations(venueId, payload.slots || [], uploaded);
    return await getOwnedVenueDetails(venueId, ownerId);
  } catch (error) {
    if (venueId) {
      const { error: deleteError } = await supabase.from('venues').delete().eq('id', venueId).eq('owner_id', ownerId);
      if (deleteError) console.error('Falha ao limpar cadastro incompleto de local:', deleteError.message);
    }
    await cleanupUploaded(uploaded);
    throw error;
  }
}

async function getOwnedVenueDetails(id, ownerId) {
  const { data, error } = await supabase
    .from('venues')
    .select(venueSelect)
    .eq('id', id)
    .eq('owner_id', ownerId)
    .single();
  throwOnError(error);
  return mapVenue(data);
}

export async function updateVenue(id, ownerId, payload) {
  await getOwnedVenue(id, ownerId);

  const { slots, amenities, ...fields } = payload;
  const updates = {
    ...(fields.name !== undefined ? { name: fields.name } : {}),
    ...(fields.neighborhood !== undefined ? { neighborhood: fields.neighborhood } : {}),
    ...(fields.address !== undefined ? { address: fields.address } : {}),
    ...(fields.city !== undefined ? { city: fields.city } : {}),
    ...(fields.phone !== undefined ? { phone: fields.phone } : {}),
    ...(fields.floor_type !== undefined ? { floor_type: fields.floor_type } : {}),
    ...(fields.category !== undefined ? { category: fields.category } : {}),
    ...(fields.description !== undefined ? { description: fields.description } : {}),
    ...(fields.maps_url !== undefined ? { maps_url: fields.maps_url } : {}),
    ...(fields.is_active !== undefined ? { is_active: fields.is_active } : {}),
    ...(amenities !== undefined ? { amenities } : {})
  };

  if (Object.keys(updates).length) {
    const { error } = await supabase
      .from('venues')
      .update(updates)
      .eq('id', id)
      .eq('owner_id', ownerId);
    throwOnError(error);
  }

  if (slots) {
    const { error: removeError } = await supabase.from('venue_slots').delete().eq('venue_id', id);
    throwOnError(removeError);
    await insertVenueRelations(id, slots);
  }

  return getOwnedVenueDetails(id, ownerId);
}

function storagePathFromPublicUrl(url) {
  const marker = `/storage/v1/object/public/${env.SUPABASE_VENUES_BUCKET}/`;
  const index = url.indexOf(marker);
  return index < 0 ? null : decodeURIComponent(url.slice(index + marker.length));
}

export async function deleteVenue(id, ownerId) {
  const { data, error: fetchError } = await supabase
    .from('venues')
    .select('id,venue_photos(url)')
    .eq('id', id)
    .eq('owner_id', ownerId)
    .maybeSingle();
  throwOnError(fetchError);
  if (!data) throw new AppError('VENUE_NOT_FOUND', 'Local não encontrado.', 404);

  const { error } = await supabase.from('venues').delete().eq('id', id).eq('owner_id', ownerId);
  throwOnError(error);

  const paths = (data.venue_photos || [])
    .map((photo) => storagePathFromPublicUrl(photo.url))
    .filter(Boolean);
  if (paths.length) {
    const { error: storageError } = await supabase.storage.from(env.SUPABASE_VENUES_BUCKET).remove(paths);
    if (storageError) throw new AppError('VENUE_PHOTO_DELETE_FAILED', 'O local foi excluído, mas não foi possível limpar todas as fotos.', 500);
  }
}
