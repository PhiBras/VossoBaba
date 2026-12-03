import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVenueSchema,
  updateVenueSchema,
  venueListSchema
} from './venueSchemas.js';

const createBody = {
  name: 'Arena Exemplo',
  neighborhood: 'Centro',
  address: 'Rua dos Campos, 10',
  floor_type: 'sintético',
  category: 'pago',
  amenities: '["iluminacao","vestiario"]',
  slots: '[{"label":"19h – 20h","price_cents":"15000","kind":"pico"}]'
};

test('parse multipart JSON arrays and monetary slot values', () => {
  const parsed = createVenueSchema.safeParse({
    body: createBody,
    params: {},
    query: {}
  });

  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.data.body.amenities, ['iluminacao', 'vestiario']);
  assert.equal(parsed.data.body.slots[0].price_cents, 15000);
});

test('reject paid venue without at least one slot', () => {
  const parsed = createVenueSchema.safeParse({
    body: { ...createBody, slots: '[]' },
    params: {},
    query: {}
  });

  assert.equal(parsed.success, false);
});

test('reject paid slots for donated venues', () => {
  const parsed = createVenueSchema.safeParse({
    body: { ...createBody, category: 'cedido', slots: '[{"label":"Consulta","price_cents":1}]' },
    params: {},
    query: {}
  });

  assert.equal(parsed.success, false);
});

test('validate venue search filters and partial owner updates', () => {
  const list = venueListSchema.safeParse({
    body: {},
    params: {},
    query: { q: 'City Ball', floor_type: 'sintético', category: 'pago', amenities: 'iluminacao' }
  });
  const update = updateVenueSchema.safeParse({
    body: { is_active: 'false' },
    params: { id: 'b6f3b2fb-c22a-4a2d-b1ef-31fef43042af' },
    query: {}
  });

  assert.equal(list.success, true);
  assert.equal(update.success, true);
  assert.equal(update.data.body.is_active, false);
});
