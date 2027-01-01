// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import { games, sports, scenario } from './sports.mjs';
import { teamModes } from '../web/teams.js';

// Follow the 104 scenarios from the dab9d48 Bot-trials review with current defaults.
const variants = [
  ...[3, 3, 5].map((innings, i) => ['baseball', { innings, halfInning: 'darts', tie: 'draw', ...(i && { directRuns: true }) }]),
  ['baseball', { innings: 3, runnerOnThird: true, playLimit: 2 }],
  ['english-cricket', { cricketFormat: 'quick', cricketOvers: 5, wickets: 3, allRuns: true }],
  ['football-soccer', { target: 3 }],
  ['snooker', { reds: 3 }],
  ...[12, 24].map(playLimit => ['snooker', { reds: 6, shortBreak: true, playLimit }]),
  ['curling', { takeout: true, hammer: true }],
  ['petanque', { goalPoints: 7 }],
  ...[{ capPins: false, neighbours: true }, { easyPins: true }, {}, { neighbours: true }]
    .map(o => ['bowling', { bowlFrames: 5, ...o }]),
];

export function review(overrides = {}) {
  const rows = [];
  function add(name, game, options, levels) {
    for (const n of levels) rows.push(scenario({ name, game, options, levels: [n, n], ...overrides }));
  }
  for (const game of games) add('default', game, {}, [1, 5, 10, 15]);
  for (const [game, options] of variants) add('variant', game, options, [1, 5, 15]);
  for (const game of sports) {
    const modes = teamModes(game).map(([key]) => key);
    for (const mode of modes.length ? modes : [undefined]) {
      rows.push(scenario({ name: 'teams', game, teams: true, mode, levels: [5, 5, 5, 5], matches: 50, ...overrides }));
    }
  }
  return rows;
}
