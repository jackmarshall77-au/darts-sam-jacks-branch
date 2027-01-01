// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../web/bot.js';
import { estimate, trials, metrics } from '../sim/bull-calibration.mjs';

test('bull estimates follow the bot scoring and finishing distributions', () => {
  for (const model of ['spread', 'finish']) {
    for (const skill of LEVELS) {
      const radius = Math.SQRT2 * skill[model];
      assert.equal(estimate([{ x: 0, y: radius }], model), skill.level);
      assert.equal(estimate([{ x: -radius, y: 0 }], model), skill.level);
    }
  }
  assert.equal(estimate([{ x: 0, y: 0 }]), LEVELS.length);
  assert.equal(estimate([{ x: 0, y: 171 }]), 1);
  assert.throws(() => estimate([{ x: null, y: 0 }]));
  assert.throws(() => estimate([]));
});

test('deterministic trials count the requested samples for every level and length', () => {
  const runs = trials({ samples: 10, seed: 42 });
  assert.deepEqual(runs, trials({ samples: 10, seed: 42 }));
  assert.deepEqual(runs.map(r=>r.darts), [3,9,18,27]);
  for (const {matrix} of runs) {
    assert.equal(matrix.length, LEVELS.length);
    for (const row of matrix) assert.equal(row.reduce((a,b)=>a+b), 10);
  }
  assert.throws(() => trials({samples:0}));
});

test('metrics separate directional bias from absolute error and include neighbours', () => {
  assert.deepEqual(metrics([[1,1,1],[0,0,0],[0,1,0]]),
    { count:4, exact:0.25, close:0.75, error:1, bias:0.5 });
});
