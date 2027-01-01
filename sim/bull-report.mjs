// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Generate a self-contained comparison of bull calibration results.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { LEVELS } from '../web/bot.js';
import { trials, metrics } from './bull-calibration.mjs';
import { csv } from './sports-report.mjs';

const { values } = parseArgs({ options: {
  samples: { type: 'string', default: '1000' }, seed: { type: 'string', default: '1' },
  html: { type: 'string' }, csv: { type: 'string' },
} });
const samples = Number(values.samples), seed = Number(values.seed);
const cases = [
  ['Scoring', 'spread', 'spread'],
  ['Finishing', 'finish', 'finish'],
  ['Finishing read as scoring', 'finish', 'spread'],
];
const rows = [], views = [];
const pct = x => (100*x).toFixed(1) + '%';
const summary = [];
for (const [name, source, model] of cases) {
  for (const { darts, matrix } of trials({ samples, seed, source, model })) {
    const m = metrics(matrix);
    summary.push({ name, darts, exact: pct(m.exact), withinOne: pct(m.close),
      meanError: m.error.toFixed(2), bias: m.bias.toFixed(2) });
    const body = matrix.map((row, i) => {
      const { level, average } = LEVELS[i];
      const close = row.reduce((n,v,j) => n + (Math.abs(j-i)<=1 ? v : 0), 0);
      rows.push({ name, seed, samples, darts, level, average, exact: row[i], withinOne: close,
        ...Object.fromEntries(row.map((v,j)=>['estimated '+(j+1), v])) });
      return '<tr><th>' + level + '</th><td>' + average + '</td>' +
        row.map((v,j)=>`<td title="Level ${level} ? ${j+1} · ${v} of ${samples}"
          style="background:rgba(${i===j?'27,179,147':'81,130,203'},${Math.sqrt(v/samples)})">${v?pct(v/samples):'·'}</td>`).join('') +
        '<td>' + pct(close/samples) + '</td></tr>';
    }).join('');
    views.push({ name, darts, body });
  }
}
console.table(summary);
if (values.csv) writeFileSync(values.csv, csv(rows));
if (values.html) writeFileSync(values.html, `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Even Match · Bull calibration</title>
<style>
body{margin:3%;background:#0b111b;color:#eff6ff;font:16px/1.45 system-ui;font-variant-numeric:tabular-nums}
main{max-width:1380px;margin:auto}h1{margin:0}p{color:#bccce0;max-width:85ch}b{color:#57e1c6}
select{background:#192638;color:white;border:1px solid #52708e;padding:9px;border-radius:6px;font:inherit}
div{overflow:auto}table{width:100%;text-align:center;font-size:14px;border-spacing:3px}
td,th{padding:6px}th{background:#1a283b}#summary{font-size:19px;margin:16px 0}
</style><main><b>Darts S.A.M. / BAL-01A</b><h1>Nine darts at the bull</h1>
<p>${samples.toLocaleString('en')} simulated players per level · Starting seed ${seed}. The same throws are used for the shorter and longer tests.</p>
<label>Throw model <select id="model">${cases.map(([name])=>'<option>'+name+'</option>').join('')}</select></label>
<label>Darts <select id="size">${views.filter(v=>v.name===cases[0][0]).map(v=>'<option>'+v.darts+'</option>').join('')}</select></label>
<div id="summary" aria-live="polite"></div>
<p>Read across from the true bot level and its listed 501 average to the estimated level. Green cells are exact matches. The last column includes adjacent levels.</p>
<div><table><thead><tr><th>Level</th><th>Avg</th>${LEVELS.map(s=>'<th>'+s.level+'</th>').join('')}<th>±1</th></tr></thead>
<tbody></tbody></table></div>
<p>Mean error is the average absolute distance in levels. Positive bias means overrating. Compare the two matched models with the deliberate mismatch to see why real players need a separate check.</p>
</main><script>
const views=${JSON.stringify(views)}, stats=${JSON.stringify(summary)};
const size=document.querySelector('#size'), model=document.querySelector('#model');
function show(){
 const i=views.findIndex(v=>v.name===model.value && v.darts===Number(size.value));
 const r=stats[i];
 document.querySelector('tbody').innerHTML=views[i].body;
 document.querySelector('#summary').textContent='Exact '+r.exact+' · Within one '+r.withinOne+' · Mean error '+r.meanError+' · Bias '+r.bias;
}
size.value='9';
size.onchange=model.onchange=show;
show();
</script></html>`);
