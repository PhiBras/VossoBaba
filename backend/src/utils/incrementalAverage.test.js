import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateIncrementalAverage } from './incrementalAverage.js';

test('calcula média e contagem incrementais com arredondamento a duas casas', () => {
  assert.deepEqual(calculateIncrementalAverage(4, 3, [5]), { average: 4.25, count: 4 });
});
