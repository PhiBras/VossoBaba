import { api } from './api.js';

export async function getPayment(id) {
  const result = await api(`/payments/${encodeURIComponent(id)}`);
  return result.payment;
}

export async function simulateApprovePayment(id) {
  const result = await api(`/payments/${encodeURIComponent(id)}/simulate-approve`, { method: 'POST' });
  return result.payment;
}
