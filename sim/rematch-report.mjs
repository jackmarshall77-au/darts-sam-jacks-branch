// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Report errors per matchup so opposite handicapping mistakes cannot cancel out.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { rematches } from './rematch.mjs';
import { csv } from './sports-report.mjs';

export function writeReport(rows, prefix) {
  const summary = [];
  for (const band of ['1-8','1-5','6-8']) {
    const relevant = rows.filter(r=>band==='1-8' || (band==='1-5' ? r.guest<=5 : r.guest>=6));
    for (const error of ['either','low','high','correct']) {
      const cases = relevant.filter(r=>error==='either' ? r.error!==0 :
        r.error===({low:-1,high:1,correct:0})[error]);
      for (const method of new Set(cases.map(t=>t.method))) {
        const group = cases.filter(t=>t.method===method);
        const total = k=>group.reduce((n,r)=>n+r[k],0);
        const samples = total('samples');
        const percent = k=>+(100*total(k)/samples).toFixed(1);
        summary.push({band,error,method,samples,correctPct:percent('correct'),changedPct:percent('changed'),
          worsePct:percent('worse'),meanLevelError:+(total('errorSum')/samples).toFixed(3),
          meanGapPoints:+(100*total('gap')/group.length).toFixed(2),
          guestWinPct:percent('secondWins'),knownWinPct:percent('knownWins')});
      }
    }
  }
  writeFileSync(prefix+'.csv',csv(summary));
  writeFileSync(prefix+'-pairs.csv',csv(rows));
  console.table(summary.filter(r=>r.band==='1-8'&&r.error==='either'));
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({options:{
    seed:{type:'string',default:'100001'}, samples:{type:'string',default:'500'},
    prefix:{type:'string',default:'BAL-rematch'},
  }});
  writeReport(rematches(Number(values.samples),Number(values.seed)),values.prefix);
}
