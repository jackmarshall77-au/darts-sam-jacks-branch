// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { guide, limits, play, trials } from '../sim/guided-301.mjs';
import { leg } from '../sim/handicap.mjs';
import { solo } from '../sim/solo-301.mjs';

test('guide gives a specific target before every throw and tracks the X01 bot',()=>{
  assert.deepEqual(guide(301,3).aim,{seg:20,mult:3});
  assert.deepEqual(guide(32,1).aim,{seg:16,mult:2});
  for(const level of [1,3,5,8,12]) for(let seed=1;seed<=20;seed++){
    const log=[], visits=play(level,seed);
    const standard=leg(level,301,'double',seed,log);
    assert.equal(visits.length,standard.visits);
    assert.deepEqual(visits.flat().map(({d})=>({...d,t:'dart',src:'bot'})),log);
    assert.ok(visits.flat().every(({aim,x,y})=>aim.seg && aim.mult && Number.isFinite(x+y)));
  }
});

test('first checkout grants at most three visits from that moment',()=>{
  assert.deepEqual(limits(5,10,0),[5,4]);
  assert.deepEqual(limits(10,5,0),[5,5]);
  assert.deepEqual(limits(5,10),[5,7]);
  assert.deepEqual(limits(10,5),[8,5]);
  assert.deepEqual(limits(5,5),[5,5]);
  assert.deepEqual(limits(6,5),[6,5]);
});

test('solo assessment stops after six visits or checkout, including early busts',()=>{
  const outcomes=new Set();
  for(const level of [1,5,12]) for(let seed=1;seed<=50;seed++){
    const visits=play(level,seed);
    const result=solo(level,seed);
    assert.equal(result.done,visits.length<=6);
    assert.equal(result.visits,Math.min(6,visits.length));
    assert.equal(result.darts,visits.slice(0,6).flat().length);
    assert.ok(result.darts<=18);
    if(result.done) assert.ok(result.checkoutAttempt);
    outcomes.add(Math.sign(visits.length-6));
  }
  assert.equal(outcomes.size,3);
});

test('completion percentages include each extra turn and preserve both seat orders',()=>{
  const rows=trials(10);
  assert.equal(rows.length,25);
  for(const r of rows){
    assert.ok(r.bothAfterOne<=r.bothAfterTwo && r.bothAfterTwo<=r.bothFinished);
    assert.equal(r.bothFinished,rows.find(t=>t.level===r.opponent && t.opponent===r.level).bothFinished);
  }
});
