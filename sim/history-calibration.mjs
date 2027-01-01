// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Compare saved 501 averages with explicit calibration for bot selection.
// All histories use fresh standard double-out legs. Opponents cut short
// the losing player's history at the visit that actually ended the leg.
import { LEVELS, botLevel, levelFor } from '../web/bot.js';
import { session } from './doubles-calibration.mjs';
import { play } from './guided-301.mjs';
import { startFor, assess } from './fine-tune.mjs';
import { csv } from './sports-report.mjs';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function nearest(avg) {
  return LEVELS.reduce((best,s)=>Math.abs(s.average-avg)<Math.abs(best.average-avg)?s:best).level;
}

export function recorded(history, opponentVisits, first) {
  return history[Math.min(history.length,opponentVisits-Number(!first))-1];
}

// Pair two independent draws from the empirical visit distributions.
// A tie in visits goes to the opener, with each starting half the time.
export function winChance(a,b) {
  let wins=0, total=0;
  for(const [x,n] of a) for(const [y,m] of b){
    total+=n*m;
    wins+=n*m*(x<y?1:x===y?.5:0);
  }
  return wins/total;
}

function reference(seed) {
  const distributions=LEVELS.map(({level})=>{
    const counts=new Map();
    for(let i=0;i<3000;i++){
      const visits=play(level,seed++,501).length;
      counts.set(visits,(counts.get(visits)??0)+1);
    }
    return counts;
  });
  return distributions.map(a=>distributions.map(b=>winChance(a,b)));
}

export function trials(samples=1000,seed=1200001) {
  const checkpoints=[1,2,3,5,10,15,20,30];
  const opponents=['matched','stronger','weaker','solo'];
  const rows=[], odds=reference(seed);
  let next=seed+45000;
  for(const {level} of LEVELS){
    const groups=new Map();
    function add(opponent,legs,method,rating,darts=0) {
      const key=[opponent,legs,method].join('/');
      if(!groups.has(key)) groups.set(key,{level,opponent,legs,method,samples,seed,
        exact:0,close:0,error:0,bias:0,win:0,gap:0,darts:0});
      const r=groups.get(key), p=odds[level-1][rating-1];
      r.exact+=Number(rating===level);
      r.close+=Number(Math.abs(rating-level)<=1);
      r.error+=Math.abs(rating-level);
      r.bias+=rating-level;
      r.win+=p;
      r.gap+=Math.abs(p-.5);
      r.darts+=darts;
    }
    for(let i=0;i<samples;i++){
      const base=session(level,next++), calibrated=base.ratings.adaptive24;
      const tuned=assess(base,play(level,next++,startFor(calibrated)),6);
      const count=base.scoring.length+base.finishing.length;
      add('none',0,'adaptive',calibrated,count);
      add('none',0,'fineTune',tuned.after,count+tuned.darts);
      const totals=opponents.map(()=>({points:0,darts:0}));
      for(let n=1;n<=checkpoints.at(-1);n++){
        const history=[];
        play(level,next++,501,history);
        const otherSeed=next++;
        const first=(i+n)%2===0;
        for(const [j,opponent] of opponents.entries()){
          const other=botLevel(level+[0,2,-2,0][j]).level;
          const visits=opponent==='solo'?Infinity:play(other,otherSeed,501).length;
          const record=recorded(history,visits,first);
          const t=totals[j];
          t.points+=record.points;
          t.darts+=record.darts;
          if(!checkpoints.includes(n)) continue;
          const avg=3*t.points/t.darts;
          add(opponent,n,'current',levelFor(avg).level,t.darts);
          add(opponent,n,'nearest',nearest(avg),t.darts);
          // Simple sensitivity test: calibration counts as three legs.
          add(opponent,n,'blend',nearest((n*avg+3*botLevel(calibrated).average)/(n+3)),t.darts);
        }
      }
    }
    for(const row of groups.values()){
      for(const key of ['exact','close','error','bias','win','gap','darts']) row[key]/=samples;
      rows.push(row);
    }
  }
  return rows;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=trials();
  writeFileSync(process.argv[2]??'BAL-history.csv',csv(rows));
  console.log(rows.length+' comparisons');
}
