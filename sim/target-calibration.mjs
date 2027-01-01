// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Test changing the requested target, with identical random throws across
// methods. Stress cases are assumptions about practice, not measured effects.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { aimPoint, botLevel, throwAt } from '../web/bot.js';
import { rng } from '../web/board.js';
import { estimate } from './bull-calibration.mjs';
import { experiment } from './footy-calibration.mjs';
import { policiesFrom, writeReport } from './footy-report.mjs';

const bull = {seg:25, mult:2};
export const sequence = [bull, ...[20,19,18,17].map(seg=>({seg,mult:3}))];

export function calibration(level, seed, {switchFactor=1, repeatFactor=1}={}) {
  const spread=botLevel(level).spread;
  const fixed=rng(seed), moving=rng(seed);
  const controls=[], residuals=[];
  sequence.forEach((target,visit)=>{
    const [x,y]=aimPoint(target);
    for(let i=0;i<3;i++){
      controls.push(throwAt(bull,spread*(visit ? repeatFactor : 1),fixed));
      const d=throwAt(target,spread*(visit && i===0 ? switchFactor : 1),moving);
      residuals.push({x:d.x-x,y:d.y-y});
    }
  });
  return {
    bull:estimate(controls),
    moving:estimate(residuals),
    skipFirst:estimate(residuals.filter((_,i)=>i===0 || i%3!==0)),
    known:level,
  };
}

export const variants={
  normal: (l,s)=>calibration(l,s),
  switch25: (l,s)=>calibration(l,s,{switchFactor:1.25}),
  switch50: (l,s)=>calibration(l,s,{switchFactor:1.5}),
  repeat10: (l,s)=>calibration(l,s,{repeatFactor:0.9}),
};

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [file='BAL-01B.csv',prefix='BAL-targets']=process.argv.slice(2);
  const rows=experiment(policiesFrom(readFileSync(file,'utf8')),1000,300001,variants);
  writeReport(rows,prefix);
}
