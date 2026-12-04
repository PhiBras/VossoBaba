import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateNoShowPenalty } from './noShowRules.js';

test('terceiro furo em 30 dias bloqueia por sete dias', () => {
  const now = new Date('2025-01-30T12:00:00.000Z');
  const result = calculateNoShowPenalty([
    '2025-01-01T12:00:00.000Z',
    '2025-01-15T12:00:00.000Z',
    '2025-01-29T12:00:00.000Z'
  ], now);

  assert.equal(result.recentCount, 3);
  assert.equal(result.attendanceScorePenalty, 1);
  assert.equal(result.blockedUntil, '2025-02-06T12:00:00.000Z');
});
