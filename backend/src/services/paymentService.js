import { randomUUID } from 'crypto';
import { env } from '../config/env.js';
import { mercadoPagoRefund, mercadoPagoRequest } from '../config/mercadopago.js';
import { supabase } from '../config/supabase.js';
import { AppError } from '../utils/errors.js';
import { calculateRefundCents, mapOrderStatus } from '../utils/orderStatus.js';
import { runIdempotentWebhook } from '../utils/webhookIdempotency.js';
import { promoteWaitlist } from './matchService.js';

function throwOnError(error) {
  if (error) throw error;
}

function centsToBRL(cents) {
  return (cents / 100).toFixed(2);
}

export async function createPixOrder({ amountCents, externalReference, payerEmail, payerName }) {
  const email = env.PAYMENTS_MODE === 'sandbox'
    ? env.MP_TEST_PAYER_EMAIL || payerEmail
    : payerEmail;
  if (!email) {
    throw new AppError('PIX_PAYER_EMAIL_REQUIRED', 'Informe o e-mail do pagador de teste ou do usuário.', 422);
  }
  const amount = centsToBRL(amountCents);
  const order = await mercadoPagoRequest('/v1/orders', {
    method: 'POST',
    idempotencyKey: externalReference,
    body: {
      type: 'online',
      processing_mode: 'automatic',
      external_reference: externalReference,
      total_amount: amount,
      payer: {
        email,
        first_name: env.PAYMENTS_MODE === 'sandbox' ? 'APRO' : payerName
      },
      transactions: {
        payments: [{
          amount,
          payment_method: { id: 'pix', type: 'bank_transfer' },
          expiration_time: `PT${env.PIX_EXPIRATION_MINUTES}M`
        }]
      }
    }
  });
  const providerPayment = order.transactions?.payments?.[0];
  const pixCode = providerPayment?.payment_method?.qr_code;
  if (!order.id || !pixCode) {
    throw new AppError('INVALID_ORDER_RESPONSE', 'O Mercado Pago não retornou o QR Pix da ordem.', 502);
  }
  return {
    order,
    pixCode,
    pixBase64: providerPayment.payment_method.qr_code_base64 || null
  };
}

function paymentView(payment) {
  return {
    id: payment.id,
    match_id: payment.match_id,
    match_player_id: payment.match_player_id,
    amount_cents: payment.amount_cents,
    status: payment.status,
    escrow_status: payment.escrow_status,
    pix_qr_code: payment.pix_qr_code,
    pix_qr_base64: payment.pix_qr_base64,
    pix_expires_at: payment.pix_expires_at
  };
}

export async function createPixPayment(matchPlayerId) {
  const { data: player, error: playerError } = await supabase.from('match_players')
    .select('id,match_id,user_id,match:matches(title,price_cents),user:users(email,name)')
    .eq('id', matchPlayerId).maybeSingle();
  throwOnError(playerError);
  if (!player) throw new AppError('MATCH_PLAYER_NOT_FOUND', 'Inscrição não encontrada.', 404);

  const { data: existing, error: existingError } = await supabase.from('payments')
    .select('*').eq('match_player_id', matchPlayerId).eq('status', 'pending')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  throwOnError(existingError);
  if (existing?.pix_qr_code) return paymentView(existing);

  const id = randomUUID();
  const expiresAt = new Date(Date.now() + env.PIX_EXPIRATION_MINUTES * 60000).toISOString();
  const amountCents = Number(player.match.price_cents);
  const { data: payment, error: insertError } = await supabase.from('payments').insert({
    id,
    match_id: player.match_id,
    match_player_id: matchPlayerId,
    payer_id: player.user_id,
    amount_cents: amountCents,
    external_reference: id,
    pix_expires_at: expiresAt
  }).select('*').single();
  throwOnError(insertError);

  try {
    const { order, pixCode, pixBase64 } = await createPixOrder({
      amountCents,
      externalReference: payment.id,
      payerEmail: player.user.email,
      payerName: player.user.name
    });

    const { data: updated, error: updateError } = await supabase.from('payments').update({
      pix_qr_code: pixCode,
      pix_qr_base64: pixBase64,
      provider_payment_id: String(order.id),
      raw_provider_payload: order
    }).eq('id', payment.id).select('*').single();
    throwOnError(updateError);
    return paymentView(updated);
  } catch (error) {
    const { error: paymentCleanupError } = await supabase.from('payments')
      .update({ status: 'rejected' }).eq('id', payment.id);
    throwOnError(paymentCleanupError);
    const { error: playerCleanupError } = await supabase.from('match_players').update({
      status: 'cancelado',
      cancelled_at: new Date().toISOString()
    }).eq('id', matchPlayerId).eq('status', 'pendente_pagamento');
    throwOnError(playerCleanupError);
    await promoteWaitlist(player.match_id);
    if (error instanceof AppError) throw error;
    throw new AppError('PIX_CREATION_FAILED', error.message || 'Não foi possível gerar o Pix.', 502);
  }
}

export async function getPayment(paymentId, userId) {
  const { data, error } = await supabase.from('payments')
    .select('*').eq('id', paymentId).eq('payer_id', userId).maybeSingle();
  throwOnError(error);
  if (!data) throw new AppError('PAYMENT_NOT_FOUND', 'Pagamento não encontrado.', 404);
  if (data.status === 'pending' && data.provider_payment_id) {
    const order = await fetchProviderOrder(data.provider_payment_id);
    const eventKey = `reconcile:${order.id}:${order.status}:${order.status_detail || ''}`;
    await processMercadoPagoWebhook(order, eventKey, { source: 'polling', order_id: order.id });
    const { data: reconciled, error: reconcileError } = await supabase.from('payments')
      .select('*').eq('id', paymentId).eq('payer_id', userId).maybeSingle();
    throwOnError(reconcileError);
    if (!reconciled) throw new AppError('PAYMENT_NOT_FOUND', 'Pagamento não encontrado.', 404);
    return paymentView(reconciled);
  }
  return paymentView(data);
}

async function addLedgerEntry({ paymentId, matchId, entryType, amountCents, toUserId, note }) {
  const { data: existing, error: existingError } = await supabase.from('escrow_ledger')
    .select('id').eq('payment_id', paymentId).eq('entry_type', entryType)
    .eq('amount_cents', amountCents).limit(1).maybeSingle();
  throwOnError(existingError);
  if (existing) return;
  const { error } = await supabase.from('escrow_ledger').insert({
    payment_id: paymentId,
    match_id: matchId,
    entry_type: entryType,
    amount_cents: amountCents,
    to_user_id: toUserId || null,
    note: note || null
  });
  throwOnError(error);
}

async function applyPaymentStatus(providerPayment, localPayment) {
  const status = mapOrderStatus(providerPayment.status);
  if (!status) return;

  const { data: matchPlayer, error: playerError } = await supabase.from('match_players')
    .select('id,user_id,status,match_id').eq('id', localPayment.match_player_id).maybeSingle();
  throwOnError(playerError);
  if (!matchPlayer) return;

  if (status === 'pending') {
    const { error: paymentUpdateError } = await supabase.from('payments').update({
      raw_provider_payload: providerPayment
    }).eq('id', localPayment.id).eq('status', 'pending');
    throwOnError(paymentUpdateError);
    return;
  }

  if (status === 'approved') {
    if (['pending', 'cancelled', 'expired'].includes(localPayment.status)) {
      let expectedStatus = localPayment.status;
      let { data: updatedPayment, error: paymentUpdateError } = await supabase.from('payments').update({
        status,
        escrow_status: 'held',
        raw_provider_payload: providerPayment
      }).eq('id', localPayment.id).eq('status', expectedStatus).select('id').maybeSingle();
      throwOnError(paymentUpdateError);
      if (!updatedPayment) {
        const { data: latest, error: latestError } = await supabase.from('payments')
          .select('status,escrow_status').eq('id', localPayment.id).maybeSingle();
        throwOnError(latestError);
        if (latest?.status === 'approved') {
          Object.assign(localPayment, latest);
        } else if (['cancelled', 'expired'].includes(latest?.status)) {
          expectedStatus = latest.status;
          const retried = await supabase.from('payments').update({
            status,
            escrow_status: 'held',
            raw_provider_payload: providerPayment
          }).eq('id', localPayment.id).eq('status', expectedStatus).select('id').maybeSingle();
          throwOnError(retried.error);
          updatedPayment = retried.data;
          if (!updatedPayment) return;
          localPayment.status = status;
          localPayment.escrow_status = 'held';
        } else {
          return;
        }
      } else {
        localPayment.status = status;
        localPayment.escrow_status = 'held';
      }
    } else if (localPayment.status !== 'approved') {
      return;
    }
    if (!['released', 'refunded', 'partially_refunded'].includes(localPayment.escrow_status)) {
      await addLedgerEntry({
        paymentId: localPayment.id,
        matchId: localPayment.match_id,
        entryType: 'hold',
        amountCents: localPayment.amount_cents,
        note: 'Pagamento Pix aprovado; valor retido em custódia.'
      });
    }
    if (matchPlayer.status === 'cancelado') {
      await refundPaymentForPlayer(matchPlayer.id, 100);
      return;
    }
    if (matchPlayer.status === 'pendente_pagamento') {
      const { data: confirmed, error } = await supabase.from('match_players').update({ status: 'confirmado' })
        .eq('id', matchPlayer.id).eq('status', 'pendente_pagamento').select('id').maybeSingle();
      throwOnError(error);
      if (!confirmed) {
        const { data: latestPlayer, error: latestPlayerError } = await supabase.from('match_players')
          .select('status').eq('id', matchPlayer.id).maybeSingle();
        throwOnError(latestPlayerError);
        if (latestPlayer?.status === 'cancelado') {
          await refundPaymentForPlayer(matchPlayer.id, 100);
        }
        return;
      }
      const { error: notificationError } = await supabase.from('notifications').insert({
        user_id: matchPlayer.user_id,
        title: 'Pagamento confirmado',
        message: 'Seu pagamento Pix foi aprovado e sua vaga está confirmada.',
        icon: 'check',
        data: { match_id: localPayment.match_id, payment_id: localPayment.id }
      });
      throwOnError(notificationError);
    }
    return;
  }

  const { error: paymentUpdateError } = await supabase.from('payments').update({
    status,
    raw_provider_payload: providerPayment
  }).eq('id', localPayment.id).eq('status', 'pending');
  throwOnError(paymentUpdateError);
  if (matchPlayer.status === 'pendente_pagamento') {
    const { error } = await supabase.from('match_players').update({
      status: 'cancelado',
      cancelled_at: new Date().toISOString()
    }).eq('id', matchPlayer.id).eq('status', 'pendente_pagamento');
    throwOnError(error);
    await promoteWaitlist(matchPlayer.match_id);
  }
}

async function claimWebhookEvent(eventKey, payload) {
  const { error } = await supabase.from('webhook_events').insert({
    provider: 'mercadopago',
    event_key: eventKey,
    payload
  });
  if (error?.code === '23505') return null;
  throwOnError(error);
  return {
    release: async () => {
      const { error: deleteError } = await supabase.from('webhook_events')
        .delete().eq('provider', 'mercadopago').eq('event_key', eventKey);
      throwOnError(deleteError);
    }
  };
}

export async function processMercadoPagoWebhook(providerPayment, eventKey, payload) {
  const externalReference = providerPayment.external_reference;
  if (!externalReference) throw new AppError('INVALID_PAYMENT_REFERENCE', 'Referência de pagamento inválida.', 422);
  const { data: localPayment, error } = await supabase.from('payments')
    .select('*').eq('id', externalReference).maybeSingle();
  throwOnError(error);
  if (!localPayment) throw new AppError('PAYMENT_NOT_FOUND', 'Pagamento local não encontrado.', 404);
  const providerAmount = providerPayment.total_amount ??
    providerPayment.transactions?.payments?.[0]?.amount ??
    providerPayment.transaction_amount;
  if (providerAmount !== undefined &&
      Math.round(Number(providerAmount) * 100) !== Number(localPayment.amount_cents)) {
    throw new AppError('PAYMENT_AMOUNT_MISMATCH', 'O valor informado pelo provedor não corresponde ao pagamento.', 422);
  }

  const result = await runIdempotentWebhook(
    eventKey,
    (key) => claimWebhookEvent(key, payload),
    async () => {
      await applyPaymentStatus(providerPayment, localPayment);
      const { error: updateError } = await supabase.from('webhook_events')
        .update({ processed_at: new Date().toISOString() })
        .eq('provider', 'mercadopago').eq('event_key', eventKey);
      throwOnError(updateError);
    }
  );
  return result;
}

export async function fetchProviderOrder(orderId) {
  return mercadoPagoRequest(`/v1/orders/${encodeURIComponent(orderId)}`);
}

export async function fetchProviderPayment(paymentId) {
  return mercadoPagoRequest(`/v1/payments/${encodeURIComponent(paymentId)}`);
}

export async function simulateApprove(paymentId, userId) {
  if (!env.SANDBOX_TOOLS || env.PAYMENTS_MODE !== 'sandbox' || env.NODE_ENV === 'production') {
    throw new AppError('SANDBOX_TOOL_DISABLED', 'A ferramenta de teste só está disponível no Sandbox.', 403);
  }
  const { data: localPayment, error } = await supabase.from('payments')
    .select('*').eq('id', paymentId).eq('payer_id', userId).maybeSingle();
  throwOnError(error);
  if (!localPayment) throw new AppError('PAYMENT_NOT_FOUND', 'Pagamento não encontrado.', 404);
  await processMercadoPagoWebhook({
    id: `sandbox-test-${paymentId}`,
    external_reference: paymentId,
    status: 'processed',
    total_amount: centsToBRL(localPayment.amount_cents)
  }, `sandbox-test:${paymentId}:processed`, { source: 'sandbox-test' });
  return getPayment(paymentId, userId);
}

export async function refundPaymentForPlayer(matchPlayerId, refundPct, organizerId = null) {
  let totalRefundedCents = 0;
  const { data: payments, error } = await supabase.from('payments').select('*')
    .eq('match_player_id', matchPlayerId).in('status', ['approved', 'pending']);
  throwOnError(error);
  for (const payment of payments || []) {
    if (payment.status === 'pending') {
      const { error: cancelError } = await supabase.from('payments').update({ status: 'cancelled' })
        .eq('id', payment.id).eq('status', 'pending');
      throwOnError(cancelError);
      continue;
    }
    if (!refundPct) {
      await releaseRemainder(payment, Number(payment.refunded_cents || 0), organizerId);
      continue;
    }
    const targetRefund = calculateRefundCents(payment.amount_cents, refundPct);
    const refundCents = targetRefund - Number(payment.refunded_cents || 0);
    if (refundCents <= 0) {
      await releaseRemainder(payment, Number(payment.refunded_cents || 0), organizerId);
      continue;
    }
    try {
      const providerTransactionId = payment.raw_provider_payload?.transactions?.payments?.[0]?.id;
      if (!providerTransactionId || !mercadoPagoRefund) {
        throw new AppError('MP_REFUND_REFERENCE_MISSING', 'O Mercado Pago não retornou a referência da transação para reembolso.', 502);
      }
      if (refundCents === payment.amount_cents) {
        await mercadoPagoRefund.total({
          payment_id: String(providerTransactionId),
          requestOptions: { idempotencyKey: `${payment.id}-refund-${targetRefund}` }
        });
      } else {
        await mercadoPagoRefund.create({
          payment_id: String(providerTransactionId),
          body: { amount: Number(centsToBRL(refundCents)) },
          requestOptions: { idempotencyKey: `${payment.id}-refund-${targetRefund}` }
        });
      }
    } catch (error) {
      if (env.PAYMENTS_MODE !== 'sandbox') throw error;
      console.warn('O reembolso Sandbox não foi aceito pelo Mercado Pago; mantendo o registro no ledger local.', {
        status: error.status || error.statusCode,
        code: error.code || 'MP_REFUND_FAILED'
      });
    }
    const refundedCents = Number(payment.refunded_cents || 0) + refundCents;
    totalRefundedCents += refundCents;
    const escrowStatus = refundedCents >= payment.amount_cents ? 'refunded' : 'partially_refunded';
    await addLedgerEntry({
      paymentId: payment.id,
      matchId: payment.match_id,
      entryType: 'refund',
      amountCents: refundCents,
      note: `Reembolso de ${refundPct}% conforme à política de saída.`
    });
    const { error: updateError } = await supabase.from('payments').update({
      refunded_cents: refundedCents,
      escrow_status: escrowStatus,
      ...(escrowStatus === 'refunded' ? { status: 'refunded' } : {})
    }).eq('id', payment.id);
    throwOnError(updateError);
    await releaseRemainder({ ...payment, escrow_status: escrowStatus }, refundedCents, organizerId);
  }
  return totalRefundedCents;
}

async function releaseRemainder(payment, refundedCents, organizerId) {
  const remainingCents = payment.amount_cents - refundedCents;
  if (!organizerId || remainingCents <= 0) return;
  await addLedgerEntry({
    paymentId: payment.id,
    matchId: payment.match_id,
    entryType: 'release',
    amountCents: remainingCents,
    toUserId: organizerId,
    note: 'Saldo após reembolso liberado ao organizador conforme à política de saída.'
  });
  if (payment.escrow_status === 'held') {
    const { error } = await supabase.from('payments').update({
      escrow_status: 'released',
      released_at: new Date().toISOString()
    }).eq('id', payment.id).eq('escrow_status', 'held');
    throwOnError(error);
  }
}
