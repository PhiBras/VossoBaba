import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRefundCents, mapOrderStatus } from './orderStatus.js';

test('mapeia os estados de Orders API para os estados internos', () => {
  assert.equal(mapOrderStatus('processed'), 'approved');
  assert.equal(mapOrderStatus('approved'), 'approved');
  assert.equal(mapOrderStatus('action_required'), 'pending');
  assert.equal(mapOrderStatus('waiting_transfer'), 'pending');
  assert.equal(mapOrderStatus('expired'), 'expired');
  assert.equal(mapOrderStatus('canceled'), 'cancelled');
  assert.equal(mapOrderStatus('failed'), 'rejected');
});

test('calcula o reembolso em centavos sem exceder o valor pago', () => {
  assert.equal(calculateRefundCents(1251, 50), 625);
  assert.equal(calculateRefundCents(1251, 100), 1251);
});
