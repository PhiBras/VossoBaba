import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { errorHandler } from '../middlewares/errorHandler.js';

test('Mercado Pago webhook is rejected when its signing secret is missing', async () => {
  process.env.NODE_ENV = 'test';
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key-1234567890';
  process.env.JWT_SECRET = 'test-jwt-secret-should-not-be-used-32-chars';
  process.env.MP_WEBHOOK_SECRET = '';

  const { webhookRoutes } = await import('./webhookRoutes.js');
  const app = express();
  app.use(express.json());
  app.use('/api/webhooks', webhookRoutes);
  app.use(errorHandler);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/webhooks/mercadopago`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'payment', data: { id: 'test-payment' } })
    });
    const result = await response.json();
    assert.equal(response.status, 503);
    assert.equal(result.error.code, 'WEBHOOK_SECRET_MISSING');
  } finally {
    server.close();
    await once(server, 'close');
  }
});
