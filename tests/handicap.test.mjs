// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { compute, newMatch } from '../web/engine.js';
import { leg, race, candidates, choose, matrix } from '../sim/handicap.mjs';

test('independent X01 sequences agree with full replay including busts', () => {
  for (const [level,start,out] of [[1,501,'double'],[4,226,'straight'],[8,351,'double'],[15,701,'double']]) {
    const m = newMatch('x01',['A'],{ start, out, in:'straight', legs:1, sets:1, maxDarts:0 });
    const seq = leg(level,start,out,456,m.log);
    const s = compute(m);
    assert.equal(s.winner, 0);
    assert.equal(seq.darts, s.thrown[0]);
    assert.equal(seq.visits, Math.ceil(s.thrown[0]/3));
    assert.ok(seq.chance <= seq.visits);
  }
});

test('two independent logs interleave to the same winner under both orders', () => {
  for (const seed of [1,2,12,53]) {
    const logs = [[],[]];
    const pair = [5,6].map((level,i)=>leg(level,501,'double',seed+i,logs[i]));
    const result = race([pair[0]],[pair[1]]);
    for (const starter of [0,1]) {
      const m = newMatch('x01',['One','Two'],{ start:501, out:'double', legs:1, sets:1, maxDarts:0 });
      const offsets = [0,0];
      let s = compute(m);
      while (s.winner == null) {
        const i = (s.current+starter)%2;
        const d = logs[i][offsets[i]++];
        assert.ok(d);
        m.log.push(d);
        s = compute(m);
      }
      assert.equal(s.winner === starter, Boolean(starter ? result.second : result.first));
    }
  }
});

test('a tied visit count always rewards the opening player', () => {
  const seq = {visits:4, chance:4, low:11, darts:12};
  assert.deepEqual(race([seq],[seq]), { count:2, win:.5, first:1, second:0, chance:.5, prolonged:0, visits:7 });
});

test('equal levels stay standard and casual players retain double-out', () => {
  assert.deepEqual(choose(4,4), { start:501, other:501, out:'double' });
  assert.equal(choose(5,9,(_a,_b,p)=>({win:p.out==='double'?.1:.43,prolonged:0})).out,'double');
  assert.ok(candidates(1,15).every(p=>p.start>=101));
  assert.throws(()=>matrix(0));
});

test('matrix covers all pairs with valid neighbours and separate starters', () => {
  const {rows} = matrix(1);
  assert.equal(new Set(rows.map(r=>r.a+'/'+r.b)).size,120);
  for(const r of rows){
    assert.equal((r.first+r.second)/2,r.win);
    assert.equal(r.aDown==null,r.a===1);
    assert.equal(r.bUp==null,r.b===15);
    assert.ok(r.min<=r.max && r.min>=0 && r.max<=1);
  }
});
