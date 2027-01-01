// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// A new guest plays one known opponent. Compare different ways of updating
// the guest's provisional rating after the same opening leg.
import { LEVELS } from '../web/bot.js';
import { leg, choose, evaluator } from './handicap.mjs';

const levels = LEVELS.slice(0,8).map(s=>s.level);
const nearest = avg => LEVELS.slice(0,8).reduce((best,skill) =>
  Math.abs(skill.average-avg) < Math.abs(best.average-avg) ? skill : best).level;

export function estimates(initial, history, played) {
  const avg = n => 3*history[n-1].points/history[n-1].darts;
  const overall = avg(played);
  const nine = avg(Math.min(played,3));
  const start = LEVELS[initial-1].average;
  const step = value => initial + Math.sign(nearest(value)-initial);
  return {
    hold: initial,
    overall: nearest(overall),
    firstNine: nearest(nine),
    oneStep: step(overall),
    blend: step((2*start+overall+nine)/4),
    agree: step(overall) === step(nine) ? step(overall) : initial,
  };
}

export function finish(x, y, leads) {
  const win = x.visits < y.visits || (leads && x.visits === y.visits);
  return { win, played: win ? x.visits : y.visits - Number(!leads) };
}

export function rematches(samples = 500, seed = 100001) {
  if (!Number.isInteger(samples) || samples < 2 || samples%2 || !Number.isInteger(seed) ||
      seed<2001 || seed+samples*4>2**32) throw Error('Use an even sample count and a fresh seed block');
  // Recreate the published BAL-01B selection, without accessing its validation outcomes.
  const train = evaluator(500,1);
  const policies = new Map(), cache = new Map();
  function match(guest, initial, regular, i, game, leads) {
    const a = Math.min(initial,regular), b = Math.max(initial,regular);
    const key = a+'/'+b;
    if (!policies.has(key)) policies.set(key,choose(a,b,train));
    const p = policies.get(key);
    function series(level, lower, seat) {
      const start = lower ? p.start : p.other, out = lower ? p.out : 'double';
      const id = [level,start,out,seat,game].join('/');
      if (!cache.has(id)) cache.set(id,[]);
      const runs = cache.get(id);
      if (!runs[i]) {
        const history = game === 0 && seat === 0 ? [] : null;
        const result = leg(level,start,out,seed+4*i+game*2+seat,null,history);
        runs[i] = { ...result, history };
      }
      return runs[i];
    }
    const x = series(guest,initial<=regular,0), y = series(regular,initial>regular,1);
    return { ...finish(x,y,leads), history:x.history };
  }

  const rows = [];
  for (const guest of levels) for (const regular of levels) for (const error of [-1,0,1]) {
    const initial = guest+error;
    if (!levels.includes(initial)) continue;
    const totals = new Map();
    for (let i=0; i<samples; i++) {
      const lead = i%2===0;
      const first = match(guest,initial,regular,i,0,lead);
      const predictions = estimates(initial,first.history,first.played);
      for (const [method,rating] of Object.entries({...predictions,known:guest})) {
        const next = match(guest,rating,regular,i,1,!lead);
        if (!totals.has(method)) totals.set(method,{guest,regular,initial,error,method,samples,seed,
          firstWins:0,secondWins:0,correct:0,changed:0,worse:0,errorSum:0});
        const t = totals.get(method);
        t.firstWins += +first.win;
        t.secondWins += +next.win;
        t.correct += +(rating===guest);
        t.changed += +(rating!==initial);
        t.worse += +(Math.abs(rating-guest)>Math.abs(error));
        t.errorSum += Math.abs(rating-guest);
      }
    }
    const target = totals.get('known').secondWins;
    for (const t of totals.values()) rows.push({...t,knownWins:target, gap:Math.abs(t.secondWins-target)/samples});
  }
  return rows;
}
