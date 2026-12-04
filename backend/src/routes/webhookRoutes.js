import { createHmac, timingSafeEqual } from 'crypto';
import { Router } from 'express';
import { env } from '../config/env.js';
import { validate } from '../middlewares/validate.js';
import { webhookSchema } from '../schemas/paymentSchemas.js';
import * as paymentService from '../services/paymentService.js';
import { AppError } from '../utils/errors.js';

export const webhookRoutes = Router();

function validSignature(signatureHeader, requestId, dataId) {
  if (!env.MP_WEBHOOK_SECRET || !signatureHeader || !requestId || !dataId) return false;
  const parts = Object.fromEntries(signatureHeader.split(',').map((part) => {
    const [key, value] = part.trim().split('=');
    return [key, value];
  }));
  if (!parts.ts || !parts.v1) return false;
  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = createHmac('sha256', env.MP_WEBHOOK_SECRET).update(manifest).digest('hex');
  const actualBuffer = Buffer.from(parts.v1, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

webhookRoutes.post('/mercadopago', validate(webhookSchema), async (req, res, next) => {
  try {
    const dataId = req.validated.body.data?.id || req.query['data.id'];
    const signature = req.get('x-signature');
    const requestId = req.get('x-request-id');
    const body = req.validated.body;
    const providerType = body.type || req.query.type || body.action?.split('.')[0];
    if (env.MP_WEBHOOK_SECRET && !validSignature(signature, requestId, dataId)) {
      throw new AppError('INVALID_WEBHOOK_SIGNATURE', 'Assinatura do webhook inválida.', 401);
    }
    if (!env.MP_WEBHOOK_SECRET) {
      console.warn('MP_WEBHOOK_SECRET não configurado; webhook aceito sem validação de assinatura.');
    }
    if (!dataId) throw new AppError('INVALID_WEBHOOK_EVENT', 'O webhook não informou o identificador do evento.', 422);

    const providerPayment = providerType === 'order'
      ? await paymentService.fetchProviderOrder(String(dataId))
      : await paymentService.fetchProviderPayment(String(dataId));
    const eventKey = String(body.id || `${body.action || providerType || 'payment'}:${dataId}`);
    const result = await paymentService.processMercadoPagoWebhook(
      providerPayment,
      eventKey,
      req.body
    );
    res.json({ received: true, ...result });
  } catch (error) {
    next(error);
  }
});
