export function mapOrderStatus(status) {
  switch (String(status || '').toLowerCase()) {
    case 'processed':
    case 'approved':
      return 'approved';
    case 'action_required':
    case 'waiting_transfer':
    case 'created':
    case 'pending':
      return 'pending';
    case 'expired':
      return 'expired';
    case 'canceled':
    case 'cancelled':
      return 'cancelled';
    case 'failed':
      return 'rejected';
    default:
      return null;
  }
}

export function calculateRefundCents(amountCents, refundPct) {
  return Math.floor(Number(amountCents) * Number(refundPct) / 100);
}
