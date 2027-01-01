// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { sequence, variants } from '../sim/target-calibration.mjs';
import { warmup } from '../sim/footy-calibration.mjs';

test('moving targets use five visits and the original 15-dart bull control',()=>{
  assert.deepEqual(sequence.map(t=>[t.seg,t.mult]),[[25,2],[20,3],[19,3],[18,3],[17,3]]);
  for(const level of [3,4,5,6]) for(let seed=0;seed<30;seed++){
    const standard=variants.normal(level,seed);
    assert.equal(standard.bull,warmup(level,seed).bull15);
    assert.equal(standard.moving,variants.repeat10(level,seed).moving);
    for(const trial of [variants.switch25,variants.switch50]){
      const stress=trial(level,seed);
      assert.equal(stress.bull,standard.bull);
      assert.equal(stress.skipFirst,standard.skipFirst);
    }
  }
});
