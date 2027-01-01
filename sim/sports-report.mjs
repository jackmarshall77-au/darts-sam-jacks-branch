// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

const sum = values => values.reduce((a, b) => a + b, 0);
function distribution(values) {
  values.sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map(q => values[Math.floor((values.length - 1) * q)] ?? null);
}

export function report(c, trials) {
  const rows = trials.filter(r => !r.stalled);
  const count = fn => rows.filter(fn).length;
  const total = fn => sum(rows.map(fn));
  const [low, median, high] = distribution(rows.map(r => sum(r.darts)));
  const [vLow, visits, vHigh] = distribution(rows.map(r => r.visits));
  const [tLow, seconds, tHigh] = distribution(rows.map(r => r.elapsed / 1000));
  const wins = count(r => r.winner >= 0);
  const opener = count(r => r.winner === r.opening);
  const zero = ['baseball', 'bowling', 'english-cricket'].includes(c.game);
  const seats = c.levels.map((_, i) => total(r => r.darts[i]));
  const sides = c.teams ? 2 : seats.length;
  const measured = total(r => r.measured);
  const empty = total(r => r.empty);
  return {
    scenario: c.name, game: c.game,
    'changes from default': Object.entries(c.options).map(([k, v]) => k + '=' + v).join(' | '),
    players: seats.length, 'team mode': c.mode ?? '',
    'bot level': new Set(c.levels).size === 1 ? c.levels[0] : c.levels.join('/'),
    matches: trials.length,
    '10th percentile darts': low, 'lower median darts': median, '90th percentile darts': high,
    'lower median visits': visits, 'opening side wins': opener, 'other side wins': wins - opener,
    draws: count(r => r.winner === -1),
    'both sides scoreless (baseball, bowling, cricket)': zero ? count(r => r.scores.every(n => !n)) : null,
    'both sides scored (baseball, bowling, cricket)': zero ? count(r => r.scores.every(n => n > 0)) : null,
    'unreached target (football, petanque)': ['football-soccer', 'petanque'].includes(c.game) ? count(r => r.unreached) : null,
    'turn cap (snooker)': c.game === 'snooker' ? count(r => r.limited) : null,
    'reds left (snooker)': c.game === 'snooker' ? count(r => r.reds) : null,
    'blank ends (curling)': c.game === 'curling' ? total(r => r.blank) : null,
    'all ends (curling)': c.game === 'curling' ? total(r => r.ends) : null,
    'games with an idle player': count(r => r.darts.includes(0)),
    'baseball games with early handoffs': c.game === 'baseball' ? count(r => r.early) : null,
    completed: rows.length, stalled: trials.length - rows.length,
    'first stalled seed': trials.find(r => r.stalled)?.seed,
    '10th percentile visits': vLow, '90th percentile visits': vHigh,
    'model seconds p10': tLow, 'model seconds median': seconds, 'model seconds p90': tHigh,
    'opening win % of completed': rows.length ? +(100 * opener / rows.length).toFixed(1) : null,
    'wins by side': Array.from({ length: sides }, (_, i) => count(r => r.winner === i)).join('/'),
    'darts by seat': seats.join('/'),
    'visits by seat': seats.map((_, i) => total(r => r.turns[i])).join('/'),
    'scoreless visits': measured ? empty : null, 'measured visits': measured,
    'scoreless visit %': measured ? +(100 * empty / measured).toFixed(1) : null,
    'median winning margin': distribution(rows.map(r => r.margin).filter(n => n != null))[1],
    comebacks: count(r => r.comeback), 'eligible wins': count(r => r.comeback != null),
    'wickets taken': c.game === 'english-cricket' ? total(r => r.wickets) : null,
    seed: c.seed, cap: c.cap, firstMs: c.firstMs, dartMs: c.dartMs,
  };
}

export function csv(rows) {
  const keys = Object.keys(rows[0]);
  const line = fields => fields.map(v => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(',');
  return [line(keys), ...rows.map(r => line(keys.map(k => r[k])))].join('\n') + '\n';
}
