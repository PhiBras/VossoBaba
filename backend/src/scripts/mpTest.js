import { randomUUID } from 'crypto';
import { env } from '../config/env.js';
import { createPixOrder } from '../services/paymentService.js';

async function main() {
  if (env.PAYMENTS_MODE !== 'sandbox') {
    throw new Error('O comando mp:test só pode ser executado com PAYMENTS_MODE=sandbox.');
  }
  if (!env.MP_TEST_PAYER_EMAIL) {
    throw new Error('Configure MP_TEST_PAYER_EMAIL com o e-mail do usuário comprador de teste do Mercado Pago.');
  }
  const { order, pixCode } = await createPixOrder({
    amountCents: 1000,
    externalReference: randomUUID(),
    payerEmail: env.MP_TEST_PAYER_EMAIL,
    payerName: 'Teste VossoBaba'
  });
  console.log(JSON.stringify({
    status: order.status || 'indisponível',
    order_id: order.id,
    pix_code_prefix: pixCode.slice(0, 30)
  }, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({
    message: error.message,
    provider_status: error.details?.provider_status || null,
    mercado_pago: error.providerPayload || null
  }, null, 2));
  process.exitCode = 1;
});
