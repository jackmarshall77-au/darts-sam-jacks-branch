// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Compare the three possible 2v2 assignments by combined 501 scoring pace.
// This is a team-selection proxy, not a model of winning any sport.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { botLevel } from '../web/bot.js';
import { session } from './doubles-calibration.mjs';
import { play } from './guided-301.mjs';
import { recorded } from './history-calibration.mjs';
import { csv } from './sports-report.mjs';

export function gaps(values){
  const [a,b,c,d]=values;
  return [Math.abs(a+b-c-d),Math.abs(a+c-b-d),Math.abs(a+d-b-c)];
}

// Average tied suggestions rather than favouring a particular seat order.
export function excess(truth,estimated){
  const costs=gaps(truth), scores=gaps(estimated);
  const tied=costs.filter((_,i)=>scores[i]===Math.min(...scores));
  return tied.map(v=>v-Math.min(...costs));
}

function player(level,seed,first){
  const warm=session(level,seed).ratings.adaptive24;
  const values={truth:botLevel(level).average,calibration:botLevel(warm).average};
  let points=0,darts=0;
  for(let n=1;n<=10;n++){
    const h=[];
    play(level,seed+2*n-1,501,h);
    const t=recorded(h,play(level,seed+2*n,501).length,n%2===first);
    points+=t.points;
    darts+=t.darts;
    if([1,3,5,10].includes(n)) values['legs'+n]=3*points/darts;
  }
  return values;
}

export function teams(samples=500,seed=6000001){
  const totals=new Map();
  for(let i=0;i<samples;i++){
    const players=Array.from({length:8},(_,j)=>player(j+1,seed+21*(i*8+j),i%2));
    for(let a=0;a<5;a++) for(let b=a+1;b<6;b++) for(let c=b+1;c<7;c++) for(let d=c+1;d<8;d++){
      const four=[a,b,c,d].map(j=>players[j]);
      const truth=four.map(p=>p.truth);
      for(const method of ['random','calibration','legs1','legs3','legs5','legs10']){
        const costs=excess(truth,four.map(p=>p[method]??0));
        if(!totals.has(method)) totals.set(method,{method,samples,seed,groups:0,totalExcess:0,near:0});
        const r=totals.get(method);
        r.groups++;
        r.totalExcess+=costs.reduce((n,v)=>n+v,0)/costs.length;
        r.near+=costs.filter(v=>v<=5).length/costs.length;
      }
    }
  }
  return Array.from(totals.values(),r=>({...r,meanExcess:r.totalExcess/r.groups,withinFive:r.near/r.groups}));
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=teams();
  writeFileSync(process.argv[2]??'BAL-team-history.csv',csv(rows));
  console.table(rows);
}
