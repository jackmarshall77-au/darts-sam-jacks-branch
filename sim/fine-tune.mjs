// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Paired comparison of a standalone assessment and optional guided X01.
// Use the provisional rating, never the true level, to choose the start.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { LEVELS } from '../web/bot.js';
import { session, fit } from './doubles-calibration.mjs';
import { play } from './guided-301.mjs';
import { csv } from './sports-report.mjs';

export function startFor(rating) {
  if (rating <= 2) return 101;
  if (rating <= 4) return 151;
  if (rating <= 6) return 201;
  if (rating <= 8) return 301;
  if (rating <= 11) return 401;
  return 501;
}

export function assess(base, visits, cap) {
  const used = visits.slice(0,cap);
  const darts = used.flat();
  const before = base.ratings.adaptive24;
  const scoring = [...base.scoring, ...darts.filter(d=>!d.finishing)];
  const finishing = [...base.finishing, ...darts.filter(d=>d.finishing)];
  const after = fit(scoring,finishing);
  return {
    before, after, limited:before+Math.sign(after-before),
    visits:used.length, darts:darts.length, finished:visits.length<=cap,
    attempt:darts.some(d=>d.finishing && d.aim.mult===2),
  };
}

export function trials(samples=2000,seed=900001) {
  const rows=[];
  for (const {level} of LEVELS) {
    const groups={auto6:[],auto3:[],fixed301:[]};
    for (let i=0;i<samples;i++) {
      const s=seed+2*((level-1)*samples+i);
      const base=session(level,s);
      const start=startFor(base.ratings.adaptive24);
      const visits=play(level,s+1,start);
      groups.auto6.push(assess(base,visits,6));
      groups.auto3.push(assess(base,visits,3));
      groups.fixed301.push(assess(base,start===301?visits:play(level,s+1,301),6));
    }
    for (const [method,group] of Object.entries(groups)) {
      const pct=fn=>+(100*group.filter(fn).length/samples).toFixed(2);
      const mean=fn=>+(group.reduce((n,r)=>n+fn(r),0)/samples).toFixed(3);
      rows.push({level,method,samples,seed,
        exactBefore:pct(r=>r.before===level),exactAfter:pct(r=>r.after===level),
        exactLimited:pct(r=>r.limited===level),
        closeBefore:pct(r=>Math.abs(r.before-level)<=1),closeAfter:pct(r=>Math.abs(r.after-level)<=1),
        meanErrorBefore:mean(r=>Math.abs(r.before-level)),meanErrorAfter:mean(r=>Math.abs(r.after-level)),
        corrected:group.filter(r=>r.before!==level && r.after===level).length,
        displaced:group.filter(r=>r.before===level && r.after!==level).length,
        attempt:pct(r=>r.attempt),finished:pct(r=>r.finished),
        meanVisits:mean(r=>r.visits),meanDarts:mean(r=>r.darts)});
    }
  }
  return rows;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const rows=trials();
  writeFileSync(process.argv[2]??'BAL-fine-tune.csv',csv(rows));
  console.table(rows.filter(r=>r.method==='auto6'));
}
