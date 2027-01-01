// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// Offline trials use the same event log, game options and bot actions as live play.
import { compute, gameById, newMatch } from '../web/engine.js';
import { rng } from '../web/board.js';
import { botLevel, LEVELS } from '../web/bot.js';
import { sideOf, supportsTeams, teamModes } from '../web/teams.js';
import { GAMES } from '../web/games/index.js';

export const sports = GAMES.filter(g => g.collection === 'world-of-sports').map(g => g.id);
export const games = ['x01', ...sports];

function check(ok, message) {
  if (!ok) throw new Error(message);
}

// Levels are in throwing order. In doubles seats 1 and 3 play seats 2 and 4.
export function scenario({ game, levels = [5, 5], teams = false, mode, options = {}, matches = 100,
                           seed = 1, cap = 500, firstMs = 2200, dartMs = 1200, name = 'custom' }) {
  check(games.includes(game), 'Unknown game: ' + game);
  const g = gameById(game);
  check(Array.isArray(levels) && levels.every(n => Number.isInteger(n) && n >= 1 && n <= LEVELS.length),
    'Choose bot levels from 1 to ' + LEVELS.length);
  check(teams ? supportsTeams(game) && levels.length === 4
    : levels.length >= (g.minPlayers ?? 1) && levels.length <= (g.maxPlayers ?? 6), 'Invalid player count for ' + game);
  check(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'Seed must be an unsigned 32-bit integer');
  for (const [key, n] of Object.entries({ matches, cap, firstMs, dartMs })) {
    check(Number.isSafeInteger(n) && n > 0, key + ' must be a positive integer');
  }
  const modes = teamModes(game).map(([key]) => key);
  if (teams) mode ??= modes[0];
  check(mode == null || (teams && modes.includes(mode)), 'Invalid team mode for ' + game);
  check(options && typeof options === 'object' && !Array.isArray(options), 'Expected an options object');
  for (const [key, value] of Object.entries(options)) {
    if (key === 'balancedAmbrose' && mode === 'ambrose' && typeof value === 'boolean') continue;
    const o = g.options.find(o => o.key === key);
    check(o && (o.choices ? o.choices.some(([v]) => v === value)
      : Number.isInteger(value) && value >= o.min && value <= o.max), 'Invalid ' + game + ' option: ' + key + '=' + value);
  }
  const defaults = Object.fromEntries(g.options.map(o => [o.key, o.default]));
  const opts = { ...defaults, ...g.houseDefaults?.({ ...defaults, ...options }), ...options };
  if (teams) opts.teams = [0, 1, 0, 1];
  if (mode) opts.teamMode = mode;
  if (mode === 'ambrose') opts.golfBest = true;
  return { game, levels, teams, mode, options, opts, matches, seed, cap, firstMs, dartMs, name };
}

const sum = a => a.reduce((n, v) => n + v, 0);
// Higher values lead. In Golf and X01 negate strokes and points remaining.
function standings(id, s) {
  switch (id) {
    case 'x01': return s.opts.sets > 1 ? s.sets : s.opts.legs > 1 ? s.legs : s.score.map(n => -n);
    case 'aussie-rules': return s.teamScores ?? s.qGoals.map((q, i) => 6 * sum(q) + sum(s.qBehinds[i]));
    case 'baseball':
    case 'english-cricket': return s.runs;
    case 'football-soccer': return s.goals;
    case 'golf': return (s.teamScores ?? s.scores).map(n => -n);
    case 'snooker': return s.opts.bestOf > 1 ? s.frames : s.scores;
    default: return s.teamScores ?? s.scores;
  }
}

// A visit with no scoring progress isn't necessarily a bad visit. A baseball
// runner can advance without scoring. Curling points belong to a whole end.
function progressed(id, before, after, side) {
  switch (id) {
    case 'curling': return null;
    case 'golf': return (after.lastVisit?.darts ?? after.turn).some(d => d.mult && d.seg === before.course[before.round - 1]);
    case 'bowling': return after.shots.some(shot => shot.down > 0);
    case 'english-cricket': return side === before.batter ? after.runs[side] > before.runs[side]
      : after.shots.some(shot => shot.wickets > 0);
    case 'sumo': {
      const bout = after.legsEnded !== before.legsEnded ? after.lastBout : after;
      if (before.decider) return bout.decider[side] > 0;
      return bout.rounds.at(-1)[side] > 0;
    }
    case 'snooker': return after.pots.some(p => p > 0);
    case 'x01': return after.points[side] > before.points[side];
    default: return standings(id, after)[side] > standings(id, before)[side];
  }
}

// Compare like stages only. A team waiting to bat isn't trailing in Cricket.
function checkpoint(id, s, visits, start) {
  switch (id) {
    case 'english-cricket': return false;
    case 'x01': return visits % s.players.length === 0;
    case 'baseball': return s.batting === 0 && s.halfVisits === 0 && !s.outs;
    case 'curling': return s.endScores.length > start.endScores.length;
    case 'golf': return s.round !== start.round;
    case 'snooker': return true;
    case 'aussie-rules': return visits % (s.opts.teamMode === 'alternate' ? 2 : s.players.length) === 0;
    case 'bowling': return visits % (s.opts.teamMode === 'baker' ? 2 : s.players.length) === 0;
    default: return visits % 2 === 0;
  }
}

export function simulate(config, index = 0) {
  const { game: id, levels, opts, cap, firstMs, dartMs } = config;
  const seed = (config.seed + index) >>> 0;
  const random = rng(seed ^ 0x9e3779b9), game = gameById(id);
  const m = newMatch(id, levels.map((_, i) => 'Bot ' + (i + 1)), { ...opts, seed });
  m.started = 0;
  const skills = levels.map(botLevel);
  let s = compute(m), start = s, visits = 0, elapsed = 0, empty = 0, measured = 0;
  let early = false, limited = 0, reds = 0, wickets = 0, stalled = '';
  const darts = levels.map(() => 0), turns = levels.map(() => 0);
  const opening = sideOf(s, s.current), trailed = new Set();
  while (s.winner == null) {
    if (visits >= cap) { stalled = 'visit cap'; break; }
    if (m.log.length >= cap * 5) { stalled = 'event cap'; break; }
    const player = s.current, side = sideOf(s, player);
    const ev = { t: 'dart', ...game.bot(s, skills[s.chooser ?? player], random), src: 'bot' };
    if (ev.t === 'dart') {
      elapsed += s.turn.length ? dartMs : firstMs;
      darts[player]++;
    }
    if (ev.t !== 'dart') elapsed += dartMs;
    ev.ts = elapsed;
    m.log.push(ev);
    const before = s;
    s = compute(m);
    if (ev.t === 'nominate' && before.chooser !== s.chooser) continue;
    if (ev.t === 'dart' && (s.throws.length !== before.throws.length + 1 || s.throws.at(-1).player !== player)) {
      stalled = 'dart rejected or credited to wrong player';
      break;
    }
    if (ev.t !== 'dart' && ev.t !== 'next') { stalled = 'unhandled bot action'; break; }
    if (s.turn.length && s.winner == null) continue;
    visits++;
    turns[player]++;
    const progress = progressed(id, start, s, side);
    if (progress != null) { measured++; if (!progress) empty++; }
    if (id === 'english-cricket') wickets += sum(s.shots.map(v => v.wickets));
    if (id === 'baseball' && s.handoff?.throwCount === s.throws.length && before.turn.length < 2) early = true;
    if (id === 'snooker' && s.framesPlayed > before.framesPlayed && s.frameLimited) {
      limited++;
      // A new frame has already reset the rack. A final red can only
      // end a turn when the break is passed on that dart.
      reds += s.winner != null ? s.redsLeft
        : before.redsLeft - Number(before.on === 1 && s.pots.at(-1) === 1);
    }
    if (s.winner == null && checkpoint(id, s, visits, start)) {
      const scores = id === 'sumo' && opts.bouts === 1 ? [s.balance, -s.balance] : standings(id, s);
      scores.forEach((n, i) => { if (n < Math.max(...scores)) trailed.add(i); });
    }
    start = s;
  }
  const scores = standings(id, s);
  const winner = s.winner == null || s.winner < 0 ? s.winner : sideOf(s, s.winner);
  const sorted = [...scores].sort((a, b) => b - a);
  const target = id === 'football-soccer' ? opts.target : id === 'petanque' ? opts.goalPoints : null;
  return {
    seed, stalled, winner, opening, darts, turns, visits, elapsed, empty, measured,
    scores: ['golf', 'x01'].includes(id) ? scores.map(Math.abs) : scores,
    margin: winner >= 0 && winner != null && scores.length > 1 ? sorted[0] - sorted[1] : null,
    comeback: id === 'english-cricket' || scores.length < 2 || winner == null || winner < 0 ? null : trailed.has(winner),
    ...(target && { unreached: sorted[0] < target }),
    ...(id === 'baseball' && { early }),
    ...(id === 'english-cricket' && { wickets }),
    ...(id === 'snooker' && { limited, reds }),
    ...(id === 'curling' && { ends: s.endScores.length, blank: s.endScores.filter(a => sum(a) === 0).length }),
  };
}
