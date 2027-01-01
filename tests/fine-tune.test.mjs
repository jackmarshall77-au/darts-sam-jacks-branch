// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { startFor, assess, trials } from '../sim/fine-tune.mjs';
import { session } from '../sim/doubles-calibration.mjs';
import { play } from '../sim/guided-301.mjs';

test('X01 selection covers the 15 provisional ratings',()=>{
  assert.deepEqual(Array.from({length:15},(_,i)=>startFor(i+1)),
    [101,101,151,151,201,201,301,301,401,401,401,501,501,501,501]);
});

test('only adaptive throws and the permitted visits contribute to the revised rating',()=>{
  for (const level of [1,5,8,12]) for (let i=1;i<=20;i++){
    const base=session(level,i);
    const start=startFor(base.ratings.adaptive24);
    assert.equal(base.finishing.length,base.ratings.initial>=7?9:0);
    const visits=play(level,300+i,start);
    const r=assess(base,visits,6);
    assert.equal(r.finished,visits.length<=6);
    assert.equal(r.darts,visits.slice(0,6).flat().length);
    assert.ok(Math.abs(r.limited-r.before)<=1);
    if(visits.length>6) assert.deepEqual(assess(base,[...visits.slice(0,6),[]],6),r);
  }
});

test('paired comparisons share the same baseline and account for rating changes',()=>{
  const rows=trials(20);
  assert.equal(rows.length,45);
  for(const r of rows){
    assert.equal(r.exactBefore,rows.find(t=>t.level===r.level).exactBefore);
    assert.equal(r.exactAfter-r.exactBefore,5*(r.corrected-r.displaced));
    assert.ok(r.attempt>=r.finished);
  }
});
