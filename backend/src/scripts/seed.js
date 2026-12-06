import { createHash } from 'crypto';
import { supabase } from '../config/supabase.js';

const demoVenues = [
  {
    name: 'City Ball',
    neighborhood: 'Cidade Nova',
    address: 'Ladeira do Ypiranga, 40',
    floor_type: 'sintético',
    category: 'pago',
    phone: '(71) 98467-6767',
    description: 'Society sintético · aberto até às 23h',
    amenities: ['iluminacao', 'vestiario', 'estacionamento'],
    maps_url: 'https://www.google.com/maps/search/?api=1&query=-12.9634552,-38.4876251&query_place_id=ChIJ3dLicCsFFgcRWZe2t1GCZGk',
    rating_avg: 4.5,
    photos: [
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=entropy',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=center'
    ],
    slots: [
      { label: '18h – 19h', price_cents: 16000, kind: 'normal', start_time: '18:00', end_time: '19:00' },
      { label: '19h – 21h', price_cents: 20000, kind: 'pico', start_time: '19:00', end_time: '21:00' },
      { label: '22h – 23h', price_cents: 13000, kind: 'ocioso', start_time: '22:00', end_time: '23:00' }
    ]
  },
  {
    name: 'Arena Guanabara',
    neighborhood: 'Pituaçu',
    address: 'R. do Xaréu, 8010',
    floor_type: 'sintético',
    category: 'pago',
    phone: '(71) 99735-2781',
    description: 'Campo novo · bar e estacionamento no local',
    amenities: ['vestiario', 'estacionamento'],
    maps_url: 'https://www.google.com/maps/search/?api=1&query=-12.971881,-38.4135059&query_place_id=ChIJWeXdL6wbFgcRNA1IJcHWP8s',
    rating_avg: 4.9,
    photos: [
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=entropy',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=center'
    ],
    slots: [
      { label: '17h – 18h', price_cents: 10000, kind: 'ocioso', start_time: '17:00', end_time: '18:00' },
      { label: '19h – 20h', price_cents: 17000, kind: 'pico', start_time: '19:00', end_time: '20:00' },
      { label: '20h – 21h', price_cents: 17000, kind: 'pico', start_time: '20:00', end_time: '21:00' }
    ]
  },
  {
    name: 'Arena Jorge Amado',
    neighborhood: 'Boca do Rio',
    address: 'R. Bombeiro Eliéser de Alexandrino, 107',
    floor_type: 'sintético',
    category: 'pago',
    phone: '(71) 3211-0510',
    description: 'Iluminação noturna · bar interno com espetinho',
    amenities: ['iluminacao', 'vestiario'],
    maps_url: 'https://www.google.com/maps/search/?api=1&query=-12.970494,-38.4241199&query_place_id=ChIJP4zeyXIbFgcR16-Y2N0kX_0',
    rating_avg: 4.7,
    photos: [
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=entropy',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=center',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80'
    ],
    slots: [
      { label: '18h – 19h', price_cents: 17000, kind: 'normal', start_time: '18:00', end_time: '19:00' },
      { label: '19h – 21h', price_cents: 21000, kind: 'pico', start_time: '19:00', end_time: '21:00' },
      { label: '22h – 23h', price_cents: 14000, kind: 'ocioso', start_time: '22:00', end_time: '23:00' }
    ]
  },
  {
    name: 'Champion Multi Arena',
    neighborhood: 'Pernambués',
    address: 'Shopping Bela Vista',
    floor_type: 'sintético',
    category: 'pago',
    phone: '(71) 99609-1810',
    description: '3 campos · estacionamento do shopping com desconto',
    amenities: ['estacionamento', 'vestiario'],
    maps_url: 'https://www.google.com/maps/search/?api=1&query=-12.9702464,-38.4742498&query_place_id=ChIJtZt7bKkbFgcRkV0f6h7vNvE',
    rating_avg: 4.4,
    photos: [
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=entropy',
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80&crop=center'
    ],
    slots: [
      { label: '17h – 18h', price_cents: 9000, kind: 'ocioso', start_time: '17:00', end_time: '18:00' },
      { label: '19h – 20h', price_cents: 16000, kind: 'pico', start_time: '19:00', end_time: '20:00' },
      { label: '20h – 21h', price_cents: 16000, kind: 'pico', start_time: '20:00', end_time: '21:00' }
    ]
  },
  {
    name: 'Campo do Clube Social',
    neighborhood: 'Imbuí',
    address: 'cedido por morador do bairro',
    floor_type: 'sintético',
    category: 'cedido',
    phone: null,
    description: 'Espaço privado cedido · entrada por QR Code',
    amenities: ['iluminacao', 'estacionamento'],
    maps_url: null,
    rating_avg: 4.7,
    photos: [
      'https://images.unsplash.com/photo-1700914299576-fb86d797b37d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1509077613385-f89402467146?auto=format&fit=crop&w=1200&q=80'
    ],
    slots: [{ label: 'Consultar disponibilidade', price_cents: 0, kind: 'normal', start_time: null, end_time: null }]
  }
];

function assertNoError(error) {
  if (error) throw error;
}

function demoVenueId(name) {
  const namespace = Buffer.from('6ba7b8119dad11d180b400c04fd430c8', 'hex');
  const hash = createHash('sha1')
    .update(namespace)
    .update(`vossobaba:demo-venue:${name}`)
    .digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function seedVenue(venue) {
  const venueId = demoVenueId(venue.name);
  const venueData = {
    id: venueId,
    name: venue.name,
    neighborhood: venue.neighborhood,
    address: venue.address,
    city: 'Salvador',
    phone: venue.phone,
    floor_type: venue.floor_type,
    category: venue.category,
    description: venue.description,
    amenities: venue.amenities,
    maps_url: venue.maps_url,
    rating_avg: venue.rating_avg,
    is_active: true
  };

  const { error: venueError } = await supabase
    .from('venues')
    .upsert(venueData, { onConflict: 'id' });
  assertNoError(venueError);

  const { error: photosDeleteError } = await supabase.from('venue_photos').delete().eq('venue_id', venueId);
  assertNoError(photosDeleteError);
  if (venue.photos.length) {
    const { error } = await supabase.from('venue_photos').insert(
      venue.photos.map((url, sort_order) => ({ venue_id: venueId, url, sort_order }))
    );
    assertNoError(error);
  }
  const { data: existingSlots, error: existingSlotsError } = await supabase
    .from('venue_slots')
    .select('id,label')
    .eq('venue_id', venueId);
  assertNoError(existingSlotsError);

  const desiredLabels = venue.slots.map((slot) => slot.label);
  for (const slot of venue.slots) {
    const existingSlot = (existingSlots || []).find((item) => item.label === slot.label);
    if (existingSlot) {
      const { error } = await supabase
        .from('venue_slots')
        .update(slot)
        .eq('id', existingSlot.id);
      assertNoError(error);
    } else {
      const { error } = await supabase.from('venue_slots').insert({ ...slot, venue_id: venueId });
      assertNoError(error);
    }
  }

  const staleIds = (existingSlots || [])
    .filter((slot) => !desiredLabels.includes(slot.label))
    .map((slot) => slot.id);
  if (staleIds.length) {
    const { error } = await supabase.from('venue_slots').delete().in('id', staleIds);
    assertNoError(error);
  }
}

async function main() {
  for (const venue of demoVenues) await seedVenue(venue);
  console.log(`${demoVenues.length} locais de demonstração sincronizados.`);
}

main().catch((error) => {
  console.error('Falha ao carregar locais de demonstração:', error.message);
  process.exitCode = 1;
});
