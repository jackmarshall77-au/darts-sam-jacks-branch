// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { estimates, finish, rematches } from '../sim/rematch.mjs';
import { leg } from '../sim/handicap.mjs';

test('guest history includes busts and matches total credited points and charged darts',()=>{
  const history=[];
  const result=leg(2,351,'double',2345,null,history);
  assert.equal(history.length,result.visits);
  assert.deepEqual(history.at(-1),{points:351,darts:result.darts});
  assert.ok(history.slice(0,-1).every((v,i)=>v.darts===3*(i+1)));
});

test('a losing guest can only learn from turns played before checkout',()=>{
  const x={visits:9}, y={visits:5};
  assert.deepEqual(finish(x,y,true),{win:false,played:5});
  assert.deepEqual(finish(x,y,false),{win:false,played:4});
  assert.deepEqual(finish(y,y,true),{win:true,played:5});
  assert.deepEqual(finish(y,y,false),{win:false,played:4});
  const data=[1,2,3,4,5].map(i=>({points:i*44,darts:i*3}));
  data[4].points=350;
  assert.deepEqual(estimates(5,data,4),estimates(5,data.slice(0,4),4));
  assert.equal(estimates(5,data,5).agree,5);
  assert.equal(estimates(5,data,5).oneStep,6);
  assert.equal(estimates(5,data,5).overall,8);
  assert.throws(()=>rematches(3));
});
