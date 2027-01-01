// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, throwAt } from '../web/bot.js';
import { rng } from '../web/board.js';
import { compute } from '../web/engine.js';
import { targets } from '../web/games/levelCheck.js';
import { session, trials } from '../sim/doubles-calibration.mjs';
import { calibration } from '../sim/target-calibration.mjs';

test('double extension keeps the first five visits and uses only the provisional rating',()=>{
  for(const level of [5,8,12]) for(let seed=1;seed<=100;seed++){
    const {ratings:r,hits16,hits1,hits20}=session(level,seed);
    assert.equal(r.initial,calibration(level,seed).moving);
    assert.ok([hits16,hits1,hits20].every(n=>Number.isInteger(n)&&n>=0&&n<=3));
    assert.equal(r.adaptive24,r.initial>=7?r.threeDoubles:r.initial);
    for(const threshold of [6,7,8]){
      assert.equal(r['from'+threshold],r.initial>=threshold?r.doubles:r.initial);
    }
  }
});

test('each conditional trial includes everyone in its overall results',()=>{
  const rows=trials(100);
  for(const level of [5,8,12]){
    const all=rows.filter(r=>r.level===level&&r.group==='all');
    assert.ok(all.every(r=>r.count===100 && r.exact<=r.withinOne));
    assert.ok(all.every(r=>r.noneInNine<=r.noDoubles));
    assert.equal(all.find(r=>r.method==='from7').offeredPct,all.find(r=>r.method==='adaptive24').offeredPct);
    const offered=all.filter(r=>r.method.startsWith('from')).map(r=>r.offeredPct);
    assert.ok(offered[0]>=offered[1] && offered[1]>=offered[2]);
  }
});

test('guided practice reproduces the simulation for beginners through experts', () => {
  const play = log => compute({ gameId: 'levelcheck', players: ['Alex'], opts: {}, log });
  for (const skill of LEVELS) {
    for (const seed of [103, 987, 3333]) {
      const random = rng(seed);
      const log = targets.flatMap((bed, i) => Array.from({ length: 3 }, () => ({
        t: 'dart', ...throwAt(bed, i < 5 ? skill.spread : skill.finish, random),
      })));
      const expected = session(skill.level, seed).ratings;
      const result = play(log);
      assert.equal(result.runs[0].rating, expected.adaptive24);
      assert.equal(result.throws.length, expected.initial >= 7 ? 24 : 15);
      assert.equal(result.winner, -1);
      assert.equal(play(log.slice(0, result.runs[0].limit - 1)).runs[0].rating, null);
    }
  }
});
