// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate } from '../sim/bull-calibration.mjs';
import { rng } from '../web/board.js';
import { aimPoint, botLevel, throwAt } from '../web/bot.js';
import { errorComponents, experiment, warmup } from '../sim/footy-calibration.mjs';

test('all four goal directions distinguish depth from lateral deviation',()=>{
  for(const seg of [20,6,3,11]){
    for(const mult of [1,3]){
      const [x,y]=aimPoint({seg,mult});
      const [across,along]=errorComponents(seg,{x,y});
      assert.ok(Math.abs(across)<1e-9);
      assert.ok(Math.abs(along-(mult===3?0:31.5))<1e-9);
    }
  }
});

test('paired trials keep the same bull throws and allow estimates outside 3–6',()=>{
  const runs=Array.from({length:100},(_,i)=>warmup(6,i));
  assert.ok(runs.some(r=>r.bull>6));
  for(const [i,r] of runs.entries()){
    const alternate=warmup(6,i,true);
    assert.equal(r.bull,alternate.bull);
    const random = rng(i);
    const darts = Array.from({length:21},()=>throwAt({seg:25,mult:2},botLevel(6).spread,random));
    for(const n of [12,15,21]){
      assert.equal(r['bull'+n],estimate(darts.slice(0,n)));
      assert.equal(r['bull'+n],alternate['bull'+n]);
    }
    assert.ok(Object.values(r).every(n=>n>=1&&n<=15));
  }
});

test('warm-up experiment covers every pairing and preserves the known-level control',()=>{
  const policies={get:()=>({start:501,other:501,out:'double'})};
  const results=experiment(policies,2);
  assert.equal(new Set(results.map(r=>r.guest+'/'+r.regular)).size,16);
  assert.ok(results.every(r=>r.gapPoints===0));
  assert.ok(results.filter(r=>r.method==='known').every(r=>r.exact===2));
});
