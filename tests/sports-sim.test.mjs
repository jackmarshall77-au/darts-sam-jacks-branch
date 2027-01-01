// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { games, scenario, simulate } from '../sim/sports.mjs';
import { review } from '../sim/sports-review.mjs';
import { csv, report } from '../sim/sports-report.mjs';

test('dashboard CLI embeds the actual scenario summary and offline reporting module', t => {
  const output = join(tmpdir(), randomUUID() + '.html');
  const cli = fileURLToPath(new URL('../sim/sports-sim.mjs', import.meta.url));
  execFileSync(process.execPath, [cli, '--game', 'golf', '--matches', '1', '--dashboard', output]);
  t.after(() => unlinkSync(output));
  const page = readFileSync(output, 'utf8');
  const c = scenario({ game: 'golf', matches: 1 });
  assert.ok(page.includes(JSON.stringify([report(c, [simulate(c)])])));
  assert.match(page, /export function report\(/);
  assert.doesNotMatch(page, /<script[^>]*src=|\/\* RESULTS \*\//);
});

test('the full review matrix has 104 distinct settings and a legal match in each', () => {
  const matrix = review();
  assert.equal(matrix.length, 104);
  assert.equal(new Set(matrix.map(c => JSON.stringify([c.game, c.opts, c.levels]))).size, 104);
  assert.equal(matrix.reduce((n, c) => n + c.matches, 0), 9650);
  assert.equal(games.length, 11);
  for (const c of matrix) {
    const t = simulate(c);
    assert.equal(t.stalled, '', c.game);
    assert.equal(t.visits, t.turns.reduce((a, b) => a + b));
    assert.ok(t.darts.every((n, i) => n >= t.turns[i] && n <= 3 * t.turns[i]));
    if (t.winner >= 0) {
      const best = ['golf', 'x01'].includes(c.game) ? Math.min : Math.max;
      assert.equal(t.scores[t.winner], best(...t.scores), c.game);
    }
    if (c.game === 'curling') assert.ok(t.blank <= t.ends && t.ends === t.visits / c.levels.length);
    if (c.game === 'english-cricket') assert.ok(t.wickets >= 0 && t.wickets <= 2 * c.opts.wickets);
    if (c.game === 'x01') assert.equal(t.scores[t.winner], 0);
  }
});

test('mixed doubles reproduce an individual seed including early keeps', () => {
  const input = { game: 'golf', levels: [1, 5, 10, 15], teams: true, mode: 'ambrose' };
  const t = simulate(scenario(input), 4);
  assert.deepEqual(t, simulate(scenario({ ...input, seed: 5 })));
  assert.equal(t.scores.length, 2);
  assert.ok(t.darts.reduce((a, b) => a + b) < t.visits * 3);
});

test('invalid settings fail before running', () => {
  for (const input of [{ levels: [0, 16] }, { teams: true }, { options: { holes: 12 } }, { cap: 0 }])
    assert.throws(() => scenario({ game: 'golf', ...input }));
  assert.throws(() => scenario({ game: 'baseball', levels: [1, 2, 3] }));
});

test('safety stops are excluded from completed distributions and outcomes', () => {
  const c = scenario({ game: 'x01', cap: 1 });
  const t = simulate(c);
  assert.equal(t.stalled, 'visit cap');
  assert.equal(t.elapsed, c.firstMs + 2 * c.dartMs);
  const r = report(c, [t]);
  assert.equal(r.completed + r.draws + r['opening side wins'], 0);
  assert.equal(r['lower median darts'], null);
  assert.equal(r['first stalled seed'], 1);
});

test('report uses lower median, includes draws and quotes CSV fields', () => {
  const c = scenario({ game: 'golf', name: 'A,"B"' });
  const rows = [8, 4, 10, 2].map((n, i) => ({ darts: [n, n], turns: [1, 1], visits: 2,
    winner: [-1, 0, 1, 0][i], opening: 0, elapsed: 1000, empty: 1, measured: 2 }));
  const r = report(c, rows);
  assert.equal(r['lower median darts'], 8);
  assert.equal(r['opening win % of completed'], 50);
  assert.equal(r.draws, 1);
  assert.equal(r['scoreless visit %'], 50);
  assert.match(csv([r]), /"A,""B"""/);
});
