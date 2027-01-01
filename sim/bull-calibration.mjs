// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// BAL-01A. Estimate a provisional level from measured bull throws, offline.
import { LEVELS, throwAt } from '../web/bot.js';
import { rng } from '../web/board.js';

// For a centred circular Gaussian, squared distance / 2 is exponential
// with mean spread². Beyond 170 mm the bot compresses the visible miss.
// Use the probability of missing instead of trusting that displayed radius.
import { estimate } from '../web/games/levelCheck.js';
export { estimate };

export function trials({ samples = 1000, seed = 1, source = 'spread', model = 'spread' } = {}) {
  if (!Number.isSafeInteger(samples) || samples < 1 || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !['spread','finish'].includes(source)) throw Error('Invalid trial settings');
  const sizes = [3, 9, 18, 27];
  const matrices = sizes.map(() => LEVELS.map(() => LEVELS.map(() => 0)));
  for (const skill of LEVELS) {
    for (let i = 0; i < samples; i++) {
      const random = rng((seed + i*LEVELS.length + skill.level - 1) >>> 0);
      const darts = Array.from({ length: sizes.at(-1) }, () => throwAt({ seg: 25, mult: 2 }, skill[source], random));
      sizes.forEach((n, k) => {
        const predicted = estimate(darts.slice(0, n), model);
        matrices[k][skill.level-1][predicted-1]++;
      });
    }
  }
  return sizes.map((darts, i) => ({ darts, source, model, seed, samples, matrix: matrices[i] }));
}

export function metrics(matrix) {
  let count = 0, exact = 0, close = 0, error = 0, bias = 0;
  matrix.forEach((row, i) => row.forEach((n, j) => {
    count += n;
    if (i === j) exact += n;
    if (Math.abs(j-i) <= 1) close += n;
    error += n * Math.abs(j-i);
    bias += n * (j-i);
  }));
  return { count, exact: exact/count, close: close/count, error: error/count, bias: bias/count };
}
