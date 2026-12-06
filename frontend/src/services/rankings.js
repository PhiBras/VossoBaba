import { api } from './api.js';

export async function getLocalRanking() {
  const result = await api('/rankings?scope=local');
  return result.ranking;
}
