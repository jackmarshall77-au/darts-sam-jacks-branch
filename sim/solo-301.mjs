// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Use the same throws for each format, ending the solo assessment at
// checkout or six visits. No unseen dart contributes to the estimate.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { play, measure } from './guided-301.mjs';
import { warmup } from './footy-calibration.mjs';
import { session } from './doubles-calibration.mjs';
import { csv } from './sports-report.mjs';

export function solo(level, seed) {
  const visits = play(level, seed);
  const used = Math.min(6, visits.length);
  const result = measure(visits, used);
  const darts = visits.slice(0,used).flat();
  return { ...result, visits:used,
    checkoutAttempt:darts.some(d=>d.finishing && d.aim.mult===2),
    onlyT20:darts.every(d=>d.aim.seg===20 && d.aim.mult===3) };
}

export function trials(samples=5000,seed=800001) {
  const rows=[];
  for(const level of [1,3,4,5,6,8,12]){
    const sessions=Array.from({length:samples},(_,i)=>{
      const s=seed+(level-1)*samples+i;
      const guided=solo(level,s);
      const {bull,bull12,bull15,centred,centredOnly}=warmup(level,s);
      const {ratings:r}=session(level,s);
      return {guided,methods:{bull:[bull,9],bull12:[bull12,12],bull15:[bull15,15],
        footy:[centredOnly,12],bullFooty:[centred,21],moving:[r.initial,15],
        movingD16:[r.d16,18],adaptive:[r.adaptive24,r.initial>=7?24:15],
        solo301:[guided.rating,guided.darts]}};
    });
    const pct=f=>+(100*sessions.filter(f).length/samples).toFixed(2);
    const mean=f=>+(sessions.reduce((sum,r)=>sum+f(r),0)/samples).toFixed(3);
    for(const method of Object.keys(sessions[0].methods)){
      const error=r=>Math.abs(r.methods[method][0]-level);
      const counts=sessions.map(r=>r.methods[method][1]).sort((a,b)=>a-b);
      rows.push({level,method,samples,seed,exact:pct(r=>!error(r)),withinOne:pct(r=>error(r)<=1),
        meanError:mean(error),medianDarts:counts[Math.floor((samples-1)/2)],meanDarts:mean(r=>r.methods[method][1]),
        finished:method==='solo301'?pct(r=>r.guided.done):null,
        attemptedFinish:method==='solo301'?pct(r=>r.guided.checkoutAttempt):null,
        onlyT20:method==='solo301'?pct(r=>r.guided.onlyT20):null});
    }
  }
  return rows;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=trials();
  writeFileSync(process.argv[2]??'BAL-solo-301.csv',csv(rows));
  console.table(rows.filter(r=>r.method==='solo301'));
}
