import { MercadoPagoConfig, PaymentRefund } from 'mercadopago';
import { env } from './env.js';
import { AppError } from '../utils/errors.js';

const client = env.MP_ACCESS_TOKEN
  ? new MercadoPagoConfig({ accessToken: env.MP_ACCESS_TOKEN })
  : null;

export const mercadoPagoRefund = client ? new PaymentRefund(client) : null;
export const mercadoPagoAccessToken = env.MP_ACCESS_TOKEN;

function providerMessage(payload) {
  const orderError = Array.isArray(payload?.errors) ? payload.errors[0] : null;
  if (orderError) {
    const details = Array.isArray(orderError.details)
      ? orderError.details.map((item) => typeof item === 'string' ? item : item.description || JSON.stringify(item)).join('; ')
      : typeof orderError.details === 'string'
        ? orderError.details
        : orderError.details ? JSON.stringify(orderError.details) : '';
    return [orderError.message, details, orderError.code && `(${orderError.code})`]
      .filter(Boolean).join(' ');
  }
  const cause = Array.isArray(payload?.cause)
    ? payload.cause.find((item) => item.description)?.description
    : null;
  return cause ||
    payload?.message ||
    payload?.error ||
    'O Mercado Pago recusou a solicitação.';
}

export async function mercadoPagoRequest(path, { method = 'GET', body, idempotencyKey } = {}) {
  if (!mercadoPagoAccessToken) {
    throw new AppError('MP_ACCESS_TOKEN_MISSING', 'Configure MP_ACCESS_TOKEN para usar o pagamento Sandbox.', 503);
  }
  const headers = {
    Authorization: `Bearer ${mercadoPagoAccessToken}`,
    Accept: 'application/json'
  };
  if (body) headers['Content-Type'] = 'application/json';
  if (idempotencyKey) headers['X-Idempotency-Key'] = idempotencyKey;

  let response;
  try {
    response = await fetch(`https://api.mercadopago.com${path}`, {
      method,
      headers,
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  } catch (error) {
    console.error('Falha de comunicação com a API Orders do Mercado Pago.', {
      message: error.message
    });
    throw new AppError('MERCADOPAGO_CONNECTION_ERROR', error.message || 'Não foi possível conectar ao Mercado Pago.', 502);
  }
  const responseText = await response.text();
  let payload = {};
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = { message: responseText };
    }
  }
  if (!response.ok) {
    console.error('Falha na API Orders do Mercado Pago.', {
      status: response.status,
      body: JSON.stringify(payload, null, 2)
    });
    const error = new AppError('MERCADOPAGO_API_ERROR', providerMessage(payload), 502, {
      provider_status: response.status
    });
    error.providerPayload = payload;
    throw error;
  }
  return payload;
}
