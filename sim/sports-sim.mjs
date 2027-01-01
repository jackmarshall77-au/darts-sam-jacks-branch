// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import { parseArgs } from 'node:util';
import { readFileSync, writeFileSync } from 'node:fs';
import { games, scenario, simulate } from './sports.mjs';
import { review } from './sports-review.mjs';
import { csv, report } from './sports-report.mjs';

const usage = `node sim/sports-sim.mjs --review
node sim/sports-sim.mjs --game golf --levels 1,5,10,15 --players 2 --option holes=18
node sim/sports-sim.mjs --game golf --seats 1,5,1,5 --teams --mode ambrose

Games: all, ${games.join(', ')}
--levels runs separate matched trials. --seats sets levels in throwing order.
--teams pairs seats 1+3 against 2+4. Repeat --option key=value for house rules.
Common flags: --matches 100 --seed 1 --cap 500 --firstMs 2200 --dartMs 1200
--csv summary.csv --json trials.json --dashboard dashboard.html
See docs/sports-simulation.md`;

function configurations(v) {
  const shared = {};
  for (const k of ['matches', 'seed', 'cap', 'firstMs', 'dartMs']) {
    if (v[k] != null) shared[k] = Number(v[k]);
  }
  if (v.review) {
    if (['game', 'levels', 'players', 'seats', 'teams', 'mode', 'option'].some(k => k in v))
      throw Error('Use --review alone with common flags or output files');
    return review(shared);
  }
  if (!v.game) throw Error('Choose --game or --review');
  if (v.seats && (v.players || v.levels)) throw Error('--seats already specifies players and levels');
  const options = Object.fromEntries((v.option ?? []).map(pair => {
    const [key, value, ...extra] = pair.split('=');
    if (!key || !value || extra.length) throw Error('Expected --option key=value');
    return [key, /^(true|false|-?\d+)$/.test(value) ? JSON.parse(value) : value];
  }));
  const players = Number(v.players ?? (v.teams ? 4 : 2));
  if (!Number.isInteger(players) || players < 1 || players > 6) throw Error('Choose 1 to 6 players');
  const groups = v.seats ? [v.seats.split(',').map(Number)]
    : (v.levels ?? '5').split(',').map(n => Array(players).fill(Number(n)));
  return (v.game === 'all' ? games : [v.game]).flatMap(game => groups.map(levels =>
    scenario({ ...shared, game, levels, teams: v.teams, mode: v.mode, options })));
}

function main() {
  const { values: v } = parseArgs({ options: {
    ...Object.fromEntries('game levels seats players mode matches seed cap firstMs dartMs csv json dashboard'.split(' ')
      .map(k => [k, { type: 'string' }])),
    option: { type: 'string', multiple: true }, teams: { type: 'boolean' },
    review: { type: 'boolean' }, help: { type: 'boolean' },
  } });
  if (v.help || !process.argv.slice(2).length) return console.log(usage);
  const details = [];
  const summaries = configurations(v).map(config => {
    const trials = Array.from({ length: config.matches }, (_, i) => simulate(config, i));
    if (v.json) details.push({ config, trials });
    return report(config, trials);
  });
  if (v.csv) writeFileSync(v.csv, csv(summaries));
  if (v.dashboard) {
    // Inline the same reporting module for offline imports, even on file://.
    const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
    const data = JSON.stringify(summaries).replaceAll('<', '\\u003c');
    const html = read('sports-dashboard.html')
      .replace('/* REPORT_MODULE */', () => read('sports-report.mjs'))
      .replace('/* RESULTS */[]', () => data);
    writeFileSync(v.dashboard, html);
  }
  if (v.json) writeFileSync(v.json, JSON.stringify(details, null, 2) + '\n');
  console.table(summaries.map(r => ({
    game: r.game, level: r['bot level'], rules: r['team mode'] || r['changes from default'] || r.scenario,
    completed: r.completed, stalled: r.stalled, draws: r.draws, idle: r['games with an idle player'],
    darts: r['lower median darts'], visits: r['lower median visits'], modelSeconds: r['model seconds median'],
  })));
  if (summaries.some(r => r.stalled)) process.exitCode = 2;
}

try { main(); } catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
