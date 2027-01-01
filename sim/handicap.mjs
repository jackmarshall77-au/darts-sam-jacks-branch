// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// BAL-01B. The X01 bot never consults the opponent, so one throw sequence
// per player can be raced in both starting orders without resampling.
import x01, { checkout } from '../web/games/x01.js';
import { LEVELS, botLevel } from '../web/bot.js';
import { rng } from '../web/board.js';

export function leg(level, start, out, seed, log, history) {
  const opts = { start, out, in: 'straight', legs: 1, sets: 1, maxDarts: 0 };
  const s = { ...x01.init(1, opts), current: 0, opts, turn: [] };
  const random = rng(seed), skill = botLevel(level);
  let visits = 0, chance = Infinity, low = Infinity;
  while (s.winner == null) {
    if (++visits > 500) throw Error('Unfinished leg at seed ' + seed);
    s.turn = [];
    s.turnOver = false;
    s.note = null;
    x01.turnStart(s);
    while (s.turn.length < 3 && !s.turnOver && s.winner == null) {
      const n = s.score[0];
      if (n <= 180 && chance === Infinity && checkout(n, 3 - s.turn.length, out)) chance = visits;
      const d = x01.bot(s, skill, random);
      log?.push({ ...d, t: 'dart', src: 'bot' });
      s.turn.push(d);
      x01.dart(s, d);
      if (s.score[0] <= 40 && low === Infinity) low = s.thrown[0];
    }
    history?.push({ points: s.points[0], darts: s.thrown[0] });
  }
  return { visits, chance, low, darts: s.thrown[0] };
}

export function race(a, b) {
  let first = 0, second = 0, visits = 0, chances = 0, prolonged = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i], y = b[i];
    first += +(x.visits <= y.visits);
    second += +(x.visits < y.visits);
    for (const lead of [true, false]) {
      const won = lead ? x.visits <= y.visits : x.visits < y.visits;
      visits += 2 * Math.min(x.visits, y.visits) - Number(won === lead);
      const turns = won ? x.visits : y.visits - Number(!lead);
      chances += +(x.chance <= turns);
      prolonged += +((won ? x.darts : turns * 3) - x.low >= 12);
    }
  }
  const count = 2 * a.length;
  return { count, win: (first + second)/count, first: first/a.length, second: second/a.length,
    chance: chances/count, prolonged: prolonged/count, visits: visits/count };
}

// Each seed pair is reused across policies. New seed blocks for validation.
export function evaluator(samples, seed) {
  const cache = new Map();
  function series(seat, level, start, out) {
    const key = [seat, level, start, out].join('/');
    if (!cache.has(key)) cache.set(key, Array.from({ length: samples }, (_, i) =>
      leg(level, start, out, seed + 2*i + seat)));
    return cache.get(key);
  }
  return (a,b,p) => race(series(0,a,p.start,p.out), series(1,b,p.other,'double'));
}

const standard = { start: 501, other: 501, out: 'double' };
export function candidates(a,b) {
  const ratio = 501 * botLevel(a).average / botLevel(b).average;
  const odd = Math.max(101, 2*Math.round((ratio-1)/2)+1);
  const choices = new Map();
  function add(start, other, out) {
    choices.set([start,other,out].join('/'), { start, other, out });
  }
  for (const out of ['double','straight']) {
    for (let start = 501; start >= 101; start -= 25) add(start,501,out);
    add(odd,501,out);
    // Extend the stronger player's race when a short start is still insufficient.
    for (const other of [601,701]) for (const start of [101,151,201,251,301]) add(start,other,out);
  }
  return [...choices.values()];
}

export function choose(a,b, evaluate) {
  if (a === b) return standard;
  let best, cost = Infinity;
  for (const p of candidates(a,b)) {
    if (p.out === 'straight' && botLevel(a).average >= 40) continue;
    const r = evaluate(a,b,p);
    if (p.start === 501 && p.out === 'double' && r.win >= .35 && r.win <= .5) return p;
    // Prefer simpler starts and preserve doubles for competent finishers.
    const penalty = (p.other !== 501 ? .02 : 0) + ((501-p.start)%50 ? .01 : 0)
      + (p.out === 'straight' ? .03 : 0);
    const loss = Math.abs(r.win-.425) + penalty + .3*r.prolonged;
    if (loss < cost) { cost = loss; best = p; }
  }
  return best;
}

export function matrix(samples = 500, seed = 1) {
  if (!Number.isSafeInteger(samples) || samples < 1 || !Number.isSafeInteger(seed) ||
      seed < 0 || seed + 4*samples > 2**32) throw Error('Invalid sample count or seed range');
  const train = evaluator(samples, seed), test = evaluator(samples, seed + 2*samples);
  const pairs = LEVELS.flatMap(({level:a}) => LEVELS.filter(s=>s.level>=a).map(({level:b})=>[a,b]));
  const policies = new Map(pairs.map(([a,b]) => [a+'/'+b, choose(a,b,train)]));
  const rows = [], comparisons = [];
  for (const [a,b] of pairs) {
    const selected = policies.get(a+'/'+b);
    const r = test(a,b,selected);
    const base = test(a,b,standard);
    const errors = {};
    for (const [key,x,y] of [['aDown',a-1,b],['aUp',a+1,b],['bDown',a,b-1],['bUp',a,b+1]]) {
      if (x < 1 || y > LEVELS.length || y < 1 || x > LEVELS.length) continue;
      const p = policies.get(Math.min(x,y)+'/'+Math.max(x,y));
      errors[key] = x <= y ? test(a,b,p).win : 1-test(b,a,p).win;
    }
    const ratio = 501*botLevel(a).average/botLevel(b).average;
    const proportional = Math.max(101,2*Math.round((ratio-1)/2)+1);
    rows.push({ a,b,...selected, baseline:base.win, ...r,
      scoreOnly:test(a,b,{...standard,start:proportional}).win,
      finishOnly:test(a,b,{...standard,out:'straight'}).win,
      combined:test(a,b,{...standard,start:proportional,out:'straight'}).win,
      aDown:null,aUp:null,bDown:null,bUp:null,...errors,
      min:Math.min(...Object.values(errors)), max:Math.max(...Object.values(errors)) });
    for (const p of candidates(a,b)) comparisons.push({a,b,...p,...test(a,b,p)});
  }
  return { rows, comparisons, seed, samples };
}
