// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Use the selected settings from the local BAL-01B CSV.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { experiment } from './footy-calibration.mjs';
import { csv } from './sports-report.mjs';

export function policiesFrom(text) {
  const policies=new Map();
  for(const line of text.trim().split(/\r?\n/).slice(1)){
    const [, ,a,b,start,other,out]=line.split(',').map(s=>s.replaceAll('"',''));
    if(!['double','straight'].includes(out) || !Number.isInteger(+start) || !Number.isInteger(+other))
      throw Error('Expected the selected BAL-01B CSV');
    policies.set(a+'/'+b,{start:+start,other:+other,out});
  }
  return policies;
}

export function writeReport(rows,prefix){
  const summary=[];
  for(const aim of new Set(rows.map(r=>r.aim))) for(const method of new Set(rows.map(r=>r.method))){
    const group=rows.filter(r=>r.aim===aim && r.method===method);
    // Each guest's estimate is reused against four opponents.
    const unique=group.filter(r=>r.regular===3);
    const sum=k=>unique.reduce((n,r)=>n+r[k],0);
    const count=sum('samples');
    const pct=k=>+(100*sum(k)/count).toFixed(2);
    summary.push({aim,method,count,exactPct:pct('exact'),withinOnePct:pct('withinOne'),
      meanError:+(sum('absoluteError')/count).toFixed(3),corrected:sum('corrected'),spoiled:sum('spoiled'),
      meanWinGapPoints:+(group.reduce((n,r)=>n+r.gapPoints,0)/group.length).toFixed(2)});
  }
  writeFileSync(prefix+'.csv',csv(summary));
  writeFileSync(prefix+'-pairs.csv',csv(rows));
  console.table(summary);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [file='BAL-01B.csv',prefix='BAL-footy']=process.argv.slice(2);
  writeReport(experiment(policiesFrom(readFileSync(file,'utf8'))),prefix);
}
