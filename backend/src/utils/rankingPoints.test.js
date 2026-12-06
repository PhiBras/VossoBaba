import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateRankingPoints } from './rankingPoints.js';

test('combina jogos, avaliações, engajamento e furos na pontuação', () => {
  assert.equal(calculateRankingPoints({
    games_played: 12,
    fair_play_avg: 4.65,
    fair_play_count: 7,
    engagement_points: 35,
    strikes_total: 2
  }), 148);
});

test('não permite pontuação negativa', () => {
  assert.equal(calculateRankingPoints({ strikes_total: 4 }), 0);
});
