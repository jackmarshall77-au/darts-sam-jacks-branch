// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import { LEVELS, aimPoint } from '../bot.js';
import { t } from '../i18n.js';
import { tvCameraForTarget } from '../tv-camera.js';

export const targets = [
  { seg: 25, mult: 2 },
  ...[20, 19, 18, 17].map(seg => ({ seg, mult: 3 })),
  ...[16, 1, 20].map(seg => ({ seg, mult: 2 })),
];

// Fit radial errors to the bot spreads. Beyond 170 mm use the probability
// of a miss, since the visible surround compresses very long throws.
export function estimate(darts, spread = 'spread') {
  if (!darts.length || !['spread', 'finish'].includes(spread)) throw Error('Expected bull darts and a known spread');
  let sum = 0, hits = 0;
  for (const { x, y } of darts) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) throw Error('Measured coordinates required');
    const squared = x * x + y * y;
    sum += Math.min(squared, 170 ** 2) / 2;
    if (squared <= 170 ** 2) hits++;
  }
  // Equal prior weight per level. Return the most likely class.
  let best = Infinity, level;
  for (const skill of LEVELS) {
    const variance = skill[spread] ** 2;
    const cost = hits * Math.log(variance) + sum / variance;
    if (cost < best) { best = cost; level = skill.level; }
  }
  return level;
}

// The extended trial fits scoring and finishing accuracy separately.
export function fit(scoring, finishing) {
  const energy = darts => darts.reduce((n, d) => n + d.x * d.x + d.y * d.y, 0) / 2;
  const a = energy(scoring), b = energy(finishing);
  function loss({ spread, finish }) {
    return 2 * scoring.length * Math.log(spread) + a / spread ** 2
      + 2 * finishing.length * Math.log(finish) + b / finish ** 2;
  }
  return LEVELS.reduce((best, skill) => loss(skill) < loss(best) ? skill : best).level;
}

// During a landing or takeout preview the third dart has already been
// recorded, but the displayed round still belongs to the outgoing target.
const target = s => s.winner == null ? targets[s.round - 1] : null;
function aim(s) {
  const bed = target(s);
  if (!bed) return '';
  if (bed.seg === 25) return t('Bull');
  return bed.mult === 3 ? t('Treble {n}', { n: bed.seg }) : t('Double {n}', { n: bed.seg });
}

export default {
  id: 'levelcheck', kind: 'training', localOnly: true, options: [], showTotal: false,
  name: 'Quick Ranking',
  blurb: 'Throw 15 to 24 darts to estimate your level. Use it to find a well-matched bot or balance teams in World of Sports.',
  init(n) {
    return { runs: Array.from({ length: n }, () => ({ errors: [], limit: 15, rating: null, done: false })) };
  },

  out(s, i) { return s.runs[i].done; },

  dart(s, d) {
    const run = s.runs[s.current];
    const [x, y] = aimPoint(target(s));
    const located = Number.isFinite(d.x) && Number.isFinite(d.y);
    // Never count a skipped dart as a measurement. A manual miss has no position.
    if (d.skipped || (!located && d.mult)) run.incomplete = true;
    run.errors.push(located ? { x: d.x - x, y: d.y - y } : { x: 170, y: 0 });
    if (run.errors.length !== run.limit) return;
    const level = run.limit === 15 ? estimate(run.errors) : fit(run.errors.slice(0, 15), run.errors.slice(15));
    if (!run.incomplete && run.limit === 15 && level >= 7) {
      run.limit = 24;
      return;
    }
    if (!run.incomplete) run.rating = level;
    run.done = true;
    if (s.runs.every(r => r.done)) s.winner = -1; // Completed drill, no winner.
  },

  target, aim,
  tvCamera(s) {
    const bed = target(s), cam = tvCameraForTarget(bed);
    return bed?.seg === 25 ? { ...cam, viewBox: [-150, -150, 300, 300] } : cam;
  },
  hint(s) { return target(s) ? t('Aim for {aim}', { aim: aim(s) }) : ''; },
  summary(s, i = s.current) {
    const run = s.runs[i];
    const darts = t('{n} darts', { n: run.errors.length });
    if (run.done) {
      const big = s.winner != null && run.rating ? t('Level {level}', { level: run.rating }) : t('Done');
      return { big, small: darts };
    }
    if (i !== s.current) return { big: run.errors.length, small: t('Darts') };
    return { big: aim(s), small: t('Visit {n}', { n: s.round }) + ' / ' + run.limit / 3 };
  },
  result() { return t('Quick Ranking complete'); },
};

// Only a completed drill can update profiles. Keep the lineup order and
// retain any existing estimate if a participant has unmeasured throws.
export function rankingUpdates(ids, state) {
  if (state.winner == null || ids.length !== state.runs.length) return {};
  const updates = {};
  state.runs.forEach((run, i) => {
    if (run.done && run.rating) updates[ids[i]] = { level: run.rating, darts: run.limit };
  });
  return updates;
}
