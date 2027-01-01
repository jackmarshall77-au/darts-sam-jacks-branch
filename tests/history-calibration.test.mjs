// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { nearest, recorded, winChance } from '../sim/history-calibration.mjs';
import { play } from '../sim/guided-301.mjs';
import { leg } from '../sim/handicap.mjs';
import { levelFor } from '../web/bot.js';
import { excess } from '../sim/team-history.mjs';

test('team selection measures excess over the best possible split and keeps ties',()=>{
  const truth=[20,30,40,55];
  assert.deepEqual(excess(truth,truth),[0]);
  assert.deepEqual(excess(truth,[0,0,0,0]),[40,20,0]);
  assert.deepEqual(excess(truth,[10,40,20,30]),[40]);
});

test('nearest and existing challenge levels differ on a slightly higher average',()=>{
  assert.equal(nearest(45),5);
  assert.equal(levelFor(45).level,6);
  assert.equal(nearest(1000),15);
  assert.equal(nearest(0),1);
});

test('recorded 501 averages use only credited points and charged darts before the opponent wins',()=>{
  for(const level of [1,5,8,15]){
    const h=[],ref=[];
    play(level,123,501,h);
    leg(level,501,'double',123,null,ref);
    assert.deepEqual(h,ref);
    assert.equal(recorded(h,3,true),h[2]);
    assert.equal(recorded(h,3,false),h[1]);
    assert.equal(recorded(h,Infinity,true).points,501);
  }
});

test('even starting orders split equal visits and weight empirical outcomes',()=>{
  const a=new Map([[5,1],[6,3]]), b=new Map([[5,1]]);
  assert.equal(winChance(a,a),.5);
  assert.equal(winChance(a,b),.125);
  assert.equal(winChance(b,a),.875);
});
