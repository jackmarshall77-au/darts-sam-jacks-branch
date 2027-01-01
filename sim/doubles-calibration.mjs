// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Compare optional finishing visits against the same random errors on trebles.
import { pathToFileURL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { LEVELS, aimPoint, botLevel, throwAt } from '../web/bot.js';
import { rng } from '../web/board.js';
import { estimate } from './bull-calibration.mjs';
import { sequence } from './target-calibration.mjs';
import { csv } from './sports-report.mjs';

// Score the first 15 and the extra doubles against their respective spreads.
// The existing bot renderer compresses misses beyond the board edge, so this
// is an approximation using the same coordinates a player would see.
import { fit } from '../web/games/levelCheck.js';
export { fit };

export function session(level,seed) {
  const skill=botLevel(level);
  function visit(target,spread,random) {
    const [x,y]=aimPoint(target);
    return Array.from({length:3},()=>{
      const d=throwAt(target,spread,random);
      return {x:d.x-x,y:d.y-y,hit:d.seg===target.seg && d.mult===target.mult};
    });
  }
  const random=rng(seed);
  const base=sequence.flatMap(t=>visit(t,skill.spread,random));
  const initial=estimate(base);
  const d16=visit({seg:16,mult:2},skill.finish,random);
  const d1=visit({seg:1,mult:2},skill.finish,random);
  const doubles=[...d16,...d1];
  const d20=visit({seg:20,mult:2},skill.finish,random);
  const threeDoubles=fit(base,[...doubles,...d20]);
  const control=rng(seed);
  // Advance over 15 throws, each of which uses two random draws.
  for(let i=0;i<30;i++) control();
  const extra=[16,15].flatMap(seg=>visit({seg,mult:3},skill.spread,control));
  const t20=visit({seg:20,mult:3},skill.spread,control);
  const adjusted=fit(base,doubles);
  return { scoring:base, finishing:initial>=7?[...doubles,...d20]:[],
    hits16:d16.filter(d=>d.hit).length, hits1:d1.filter(d=>d.hit).length,
    hits20:d20.filter(d=>d.hit).length,
    ratings:{initial,trebles:estimate([...base,...extra]),d16:fit(base,d16),d1:fit(base,d1),
      threeDoubles, adaptive24:initial>=7?threeDoubles:initial,
      twoDoublesT20:fit([...base,...t20],doubles),
      doubles:adjusted, naive:estimate([...base,...doubles]),
      from6:initial>=6?adjusted:initial, from7:initial>=7?adjusted:initial,
      from8:initial>=8?adjusted:initial} };
}

export function trials(samples=10000,seed=500001) {
  const rows=[];
  for(const [index,level] of [5,8,12].entries()){
    const runs=Array.from({length:samples},(_,i)=>session(level,seed+index*samples+i));
    for(const group of ['all','estimated7plus','estimated8plus']){
      const cases=group==='all'?runs:runs.filter(r=>r.ratings.initial>=(group==='estimated7plus'?7:8));
      if(!cases.length) continue;
      for(const method of Object.keys(runs[0].ratings)){
        const pct=fn=>+(100*cases.filter(fn).length/cases.length).toFixed(2);
        const mean=fn=>+(cases.reduce((n,r)=>n+fn(r),0)/cases.length).toFixed(3);
        const delta=r=>r.ratings[method]-level;
        rows.push({level,group,method,seed,samples,count:cases.length,
          offeredPct:method==='adaptive24' ? pct(r=>r.ratings.initial>=7)
            : method.startsWith('from') ? pct(r=>r.ratings.initial>=Number(method.slice(4))) : null,
          exact:pct(r=>!delta(r)),withinOne:pct(r=>Math.abs(delta(r))<=1),
          error:mean(r=>Math.abs(delta(r))),bias:mean(delta),
          hit16:mean(r=>r.hits16/3),hit1:mean(r=>r.hits1/3),
          noDoubles:pct(r=>r.hits16+r.hits1===0),hit20:mean(r=>r.hits20/3),
          noneInNine:pct(r=>r.hits16+r.hits1+r.hits20===0)});
      }
    }
  }
  return rows;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=trials();
  writeFileSync(process.argv[2]??'BAL-doubles.csv',csv(rows));
  console.table(rows.filter(r=>r.group==='all'));
}
