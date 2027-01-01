// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Generate the offline 501 comparison dashboard and both CSVs.
import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { matrix } from './handicap.mjs';
import { csv } from './sports-report.mjs';
import { LEVELS } from '../web/bot.js';

export function writeReport(data, prefix) {
  const { rows, comparisons, seed, samples } = data;
  const stored = items => csv(items.map(r => ({ seed, samples, ...r })));
  writeFileSync(prefix+'.csv', stored(rows));
  writeFileSync(prefix+'-trials.csv', stored(comparisons));
  const template = readFileSync(new URL('handicap.html', import.meta.url), 'utf8');
  const payload = { rows, seed, samples, levels: LEVELS.map(l=>l.average) };
  writeFileSync(prefix+'.html', template.replace('/* DATA */null', () => JSON.stringify(payload)));
  console.log(rows.length+' pairings, '+comparisons.length+' policy trials, '+samples+' validation seeds per seat.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    seed: { type:'string', default:'1' }, samples: { type:'string', default:'500' },
    prefix: { type:'string', default:'BAL-01B' },
  } });
  const data = matrix(Number(values.samples), Number(values.seed));
  writeReport(data, values.prefix);
}
