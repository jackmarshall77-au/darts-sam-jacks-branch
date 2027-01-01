// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

import test from 'node:test';
import assert from 'node:assert/strict';
import { assess501 } from '../web/stats.js';
import { botTargets, botMatch, closestBot, LEVELS, playerAssessment, aimPoint, throwAt } from '../web/bot.js';

import { compute } from '../web/engine.js';
import { rng } from '../web/board.js';
import levelCheck, { rankingUpdates, targets } from '../web/games/levelCheck.js';

const match = (opts = {}) => ({
  game: 'x01', opts, players: ['Sam', 'Alex'], me: 0,
  visits: [180, 180, 141].flatMap((points, i) => [
    [0, i + 1, 0, 0, null, 45, 3], [1, i + 1, 0, 0, null, points, 3],
  ]),
});

test('501 assessment counts completed losses and weights by darts across legs', () => {
  const m = match({ legs: 2 });
  const second = match().visits.slice(1);
  second[1][5] = 75;
  m.visits.push(...second, m.visits[0]);
  assert.deepEqual(assess501([m]), { legs: 2, darts: 15, average: 51 });
  assert.deepEqual(assess501([{ ...match(), me: 1 }]), { legs: 1, darts: 9, average: 167 });
});

test('unrelated, incomplete and modified games supply no estimate', () => {
  const opts = [{ start: 301 }, { in: 'double' }, { out: 'straight' }, { out: 'master' },
    { maxDarts: 30 }, { practice: true }];
  assert.equal(assess501([...opts.map(match), { ...match(), game: 'golf' },
    { ...match(), visits: match().visits.slice(0, -1) }]), null);
  assert.equal(botMatch([null, undefined]), null);
});

test('bot matches use equal player weights, lower ties and bounded levels', () => {
  const a = LEVELS[3].average, b = LEVELS[4].average;
  const players = [{ average: a, legs: 1 }, null, { average: b, legs: 50 }];
  assert.equal(closestBot((a + b) / 2).level, 4);
  assert.deepEqual(botMatch(players), { average: (a + b) / 2, level: 4 });
  assert.equal(botMatch([{ average: 0 }]).level, 1);
  assert.equal(botMatch([{ average: 180 }]).level, LEVELS.length);
});

test('one-time recommendations use the actual sides for pairs and the group mean otherwise', () => {
  const bot = { bot: true }, a = LEVELS[6], b = LEVELS[2];
  assert.deepEqual(botTargets([a, b, bot, bot], true), [null, null, 7, 3]);
  assert.deepEqual(botTargets([bot, bot, a, b], true), [7, 3, null, null]);
  assert.deepEqual(botTargets([a, bot, b, bot], true), [null, 3, null, 7]);
  assert.deepEqual(botTargets([bot, a, b, bot], true), [3, null, null, 7]);
  assert.deepEqual(botTargets([a, bot, bot, bot], true), [null, 7, 7, 7]);
  assert.deepEqual(botTargets([a, null, bot, bot], true), [null, null, 7, 7]);
  assert.deepEqual(botTargets([a, b, b, bot], true), [null, null, null, 7]);
  assert.deepEqual(botTargets([a, b, b, bot], false), [null, null, null, closestBot((a.average + 2*b.average)/3).level]);
  assert.deepEqual(botTargets([null, bot], false), []);
});

test('manual player ratings are provisional and never become recorded 501 averages', () => {
  const saved = { manual: true, level: 9 };
  const history = { legs: 4, average: 45 };
  const manual = playerAssessment(history, saved);
  assert.equal(manual.manual, true);
  assert.equal(manual.darts, undefined);
  assert.equal(botMatch([manual]).level, 9);
  assert.equal(history.average, 45);
  history.legs++;
  assert.equal(playerAssessment(history, saved), history);
});

const play = log => compute({ gameId: 'levelcheck', players: ['Alex'], opts: {}, log });

test('guided ranking adapts visit count to the initial estimate and only rates complete runs', () => {
  // Fixed examples from the seeded calibration trial, independent of the research scripts.
  for (const [level, length, rating] of [[1, 15, 2], [3, 15, 3], [6, 24, 7], [12, 24, 14]]) {
    const skill = LEVELS[level - 1], random = rng(103);
    const log = targets.flatMap((bed, i) => Array.from({ length: 3 }, () => ({
      t: 'dart', ...throwAt(bed, i < 5 ? skill.spread : skill.finish, random),
    })));
    assert.equal(play(log.slice(0, length - 1)).runs[0].rating, null);
    const result = play(log);
    assert.equal(result.throws.length, length);
    assert.equal(result.runs[0].rating, rating);
    assert.equal(result.winner, -1);
  }
});

test('each target lasts three darts and skipping cannot produce a saved rating', () => {
  const log = [];
  for (const bed of targets) {
    const [x, y] = aimPoint(bed);
    for (let i = 0; i < 3; i++) {
      assert.deepEqual(levelCheck.target(play(log)), bed);
      log.push({ t: 'dart', ...bed, x, y });
    }
  }
  assert.equal(play(log).runs[0].rating, 15);
  const skipped = play([log[0], { t: 'next' }, ...log]);
  assert.equal(skipped.runs[0].rating, null);
  assert.equal(skipped.winner, -1);
  assert.equal(play(Array(15).fill({ t: 'dart', seg: 0, mult: 0 })).runs[0].rating, 1);
});

test('saved estimates supply bot suggestions until five standard legs', () => {
  const saved = { level: 8, darts: 24 };
  for (const legs of [0, 1, 2, 3, 4, 5, 6]) {
    const history = assess501(Array.from({ length: legs }, () => match()));
    assert.equal(playerAssessment(history, null), history);
    const source = playerAssessment(history, saved);
    assert.equal(botMatch([source]).level, legs < 5 ? 8 : 5);
  }
});

test('group ranking rotates by target, skips finished players and saves only on completion', () => {
  for (const advanced of [[], [0], [3], [1, 3], [0, 1, 2, 3]]) {
    const players = ['Sam', 'Alex', 'Tom', 'Kim'], ids = [11, 22, 33, 44];
    const log = [];
    const replay = () => compute({ gameId: 'levelcheck', players, opts: {}, log });
    for (const [round, bed] of targets.entries()) {
      for (const i of players.keys()) {
        const extra = advanced.includes(i);
        if (!extra && round >= 5) continue;
        const state = replay();
        assert.equal(state.current, i);
        assert.equal(state.round, round + 1);
        assert.deepEqual(levelCheck.target(state), bed);
        assert.deepEqual(rankingUpdates(ids, state), {});
        for (const j of players.keys()) {
          if (state.runs[j].done) assert.equal(levelCheck.summary(state, j).big, 'Done');
        }
        const [x, y] = aimPoint(bed);
        for (let n = 0; n < 3; n++) log.push(extra ? { t: 'dart', ...bed, x, y }
          : { t: 'dart', seg: 0, mult: 0, src: 'miss' });
      }
    }
    const final = replay(), updates = rankingUpdates(ids, final);
    assert.equal(final.winner, -1);
    ids.forEach((id, i) => assert.deepEqual(updates[id], advanced.includes(i)
      ? { level: 15, darts: 24 } : { level: 1, darts: 15 }));
    log.pop();
    assert.deepEqual(rankingUpdates(ids, replay()), {});
  }
});

test('Quick Ranking keeps the bull and treble ring in view until the visit clears', () => {
  const darts = Array.from({ length: 3 }, (_, x) => ({ t: 'dart', seg: 25, mult: 2, x, y: 0 }));
  const before = play(darts.slice(0, 2)), after = play(darts);
  const landing = { ...before, throws: after.throws, turn: darts, turnOver: true };
  const takeout = { ...after, round: before.round, turn: darts, turnOver: true };
  for (const view of [before, landing, takeout]) {
    assert.deepEqual(levelCheck.target(view), targets[0]);
    const [x, y, w, h] = levelCheck.tvCamera(view).viewBox;
    assert.ok(x < -107 && y < -107 && x + w > 107 && y + h > 107);
  }
  assert.deepEqual(levelCheck.target(after), targets[1]);
});
