<!-- Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
SPDX-License-Identifier: AGPL-3.0-only -->

# World of Sports bot trials

Run from the repository root with Node.js 22. The tool uses the game's own bot, scoring and turn transitions offline. It needs no server, cameras, accounts or additional packages.

```powershell
node sim/sports-sim.mjs --review --csv review.csv --json trials.json
node sim/sports-sim.mjs --game all --levels 1,5,10,15 --matches 10
node sim/sports-sim.mjs --game baseball --levels 1,5 --option innings=3 --option halfInning=darts --option directRuns=true
node sim/sports-sim.mjs --game golf --teams --mode ambrose --seats 1,5,1,5 --seed 42 --matches 1
node sim/sports-sim.mjs --game bowling --players 6 --matches 50 --csv bowling.csv
node sim/sports-sim.mjs --help
```

Each level runs a separate matched group. Use `--seats` for mixed skills in throwing order. In doubles seats 1 and 3 face 2 and 4. Swap the levels to check whether starting first matters. The default group is two level-5 bots. Use the option keys and values in the game's module under `web/games`. The runner validates individual values and applies game defaults. Choose compatible settings as the runner does not reproduce the setup screen's visibility rules.

The review follows the independent dab9d48 Bot-trials CSV with current game defaults. Bowling now caps pinfall by default, so one adjacent-lane scenario explicitly switches it off to retain the comparison. The review covers 44 defaults including 501, 45 house-rule scenarios and 15 doubles formats. Each singles scenario runs 100 matches and each doubles scenario runs 50. Use `--review --matches 1` for a smoke test. The original seeds and harness were unavailable.

## Developer dashboard

```powershell
node sim/sports-sim.mjs --review --dashboard dashboard.html
node sim/sports-sim.mjs --game baseball --levels 1,5 --option directRuns=true --json baseball.json
```

Open `dashboard.html` directly in a browser. It contains the summary data and runs offline. Use `--dashboard` with any scenario. Run the command again to refresh after changes to game logic.

Try filtering to Baseball at level 1. Select the default row and choose **Pin for comparison**, then select a shorter variant. The range uses a shared scale across visible rows. Changing filters rescales the chart and preserves the pinned scenario. On narrow screens scroll the table horizontally for additional columns.

**Add trials JSON** appends simulator results to this session and clears filters. Repeated imports count again. Reload the page to restore the original scenarios. **Export visible CSV** saves the current selection in sort order. No data is sent to the server.

## Reproduction and interpretation

- The default seed is 1. Each match adds its zero-based index modulo 2³². Game choices use the match seed. Bot throws use a separate stream seeded by XOR with 0x9e3779b9. Reuse the same code revision, options, seats, pace and individual seed with `--matches 1`. The JSON contains configurations and match records. The CSV contains one row per scenario. Output paths are overwritten.
- A visit is an actual turn in the engine. Keeping a Golf score early adds no dart. A continuing Snooker break can span multiple visits. A visit cap of 500 and a secondary event guard protect against runaway games. Set `--cap` higher for long formats. Stalls trigger exit code 2 and are excluded from outcome and duration statistics. Game-defined limits count as ordinary finishes.
- P10, lower median and P90 use the sorted value at floor((N − 1) × percentile fraction). Darts and visits cover everyone combined. Model seconds allow 2,200 ms for a first dart and 1,200 ms per subsequent dart or bot decision. Override with `--firstMs` and `--dartMs`. Pace can affect timed Sumo. The model excludes retrieval, summaries, calibration and human decisions. Do not publish these seconds as human playing times.
- Opening win percentage includes draws in its denominator. Side and seat totals follow playing order. JSON indices start at zero and a winner of −1 means a draw. Idle means zero darts. A winning margin compares the best two final scores in game units, including strokes, points remaining, runs, goals, bouts or series wins as applicable. Solo games and draws have no winning margin.
- A comeback means the winner previously trailed at a sampled checkpoint. Compare completed innings in Baseball, ends in Curling, holes in Golf, visits in Snooker and rotations in other games. Single-bout Sumo uses balance. English Cricket's asymmetric batting order is excluded. Treat these as indicators, especially when delayed Bowling bonuses or changing turn orders affect the comparison.
- A scoreless visit means no net scoring gain, with sport-specific measures for Golf (no hit on the hole), Bowling (no pins), Snooker (no pot), Sumo (no positive movement or decider score) and English Cricket (no batting runs or no bowling wickets). Curling uses blank ends instead. Winning possession and advancing runners can still be useful. Snooker counts matches with at least one capped frame and those with reds left at a cap. Baseball counts matches with a side change or finish before dart three.

## Initial comparison

On the da85faa game code, seed 1, all 9,650 trials completed. In 96 of 104 scenarios the lower median was within three darts of the earlier CSV. The largest difference was level-15 Sumo, up from 33 to 45 darts. Repeat across more seeds before attributing differences to game changes.

Of 100 default matches between level-1 bots per sport, Baseball ended 0–0 in 87, Snooker reached its turn limit in 99, Football missed its target in 89 and Pétanque missed its target in 92. One of 50 Ambrose matches left a player idle. Compare beginner presets and real players before changing traditional rules. Bot level 1 is a throwing model and cannot measure beginner understanding or enjoyment.
