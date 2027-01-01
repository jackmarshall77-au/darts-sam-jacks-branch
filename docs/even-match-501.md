<!-- Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
SPDX-License-Identifier: AGPL-3.0-only -->

# Even Match · Start with 501

Research and trial plan · 31 December 2026

**Use a different starting score to equalise the race. Offer a different finishing rule when doubles prevent someone enjoying the finish.** Use 40 points per three darts as a provisional point to favour score-only assistance. No governing threshold emerged from the sources reviewed.

## What others do

| Precedent | Takeaway |
| --- | --- |
| [Autodarts X01](https://docs.autodarts.com/game-modes/x01/) | Individual start, entry and exit rules. Its beginner example pairs 301 straight-out with 501 double-out. An HC indicator identifies handicapped play. |
| [The Darts App league handicaps](https://help.thedarts.app/league-handicaps) | Proportional starts, raising the stronger player's target, fixed differences or tiers. Ratings can blend gradually from a provisional value. Handicaps are locked for play. |
| [Radikal Darts league guide](https://www.radikaldarts.com/help/addiana_english_operadores/ligas_con_handicap.htm) | Electronic leagues use points per dart across games as the input to a handicap. Compare like formats before applying ratings to steel-tip play. |
| [ADDA season 47 policy, F Division](https://addadarts.com/documents/monday/ADDAPolicies_Season_47.pdf#page=1) | A historical rule allowed a switch to single-out after a 60-dart condition with both players' and captains' agreement. This addresses prolonged games, independently of starting ability. |

## Plain-language scale

Use the weighted three-dart average over standard straight-in, double-out 501 legs. Include losses and show how many legs contributed. The bands are working descriptions for testing, never qualifications. The under-40 split is ours. The middle bands draw on [Darts Matt's coaching guide](https://www.dartsmatt.com/post/what-is-a-good-3-dart-average). [PDC tournament statistics](https://www.pdc.tv/news/2026/december/26/stats-update-2026-27-paddy-power-world-darts-championship/) illustrate elite performances. A single high match average cannot establish a player's level.

| Overall average | Suggested description | Nearest DartSAM bot levels by published average |
| --- | --- | --- |
| Under 25 | Absolute beginner | 1 |
| 25 to under 40 | Beginner | 2–4 |
| 40 to under 50 | Casual player | 5 |
| 50 to under 60 | Regular pub player | 6–7 |
| 60 to under 70 | League player | 8 |
| 70 to under 80 | Strong league player | 9–10 |
| 80 to under 90 | Leading amateur | 11 |
| 90 to under 100 | Professional standard | 12–13 |
| 100 or more sustained | Championship contender | 14–15 |

**Keep the scale out of mandatory setup.** A first-time guest is unknown. Never assign the lowest rating simply because there is no history.

## Getting started with Even Match

When Even Match is off, leave setup unchanged. When it is on, use the saved player's comparable 501 history automatically. For someone without reliable history, offer exactly two actions.

| Action | Player experience |
| --- | --- |
| Enter my 501 average | Enter an approximate three-dart average. Show an example such as “Around 45 points per turn”. Use it provisionally and allow edits. |
| Calibrate with 9 darts | “Aim all nine darts at the centre bull. Throw three at a time.” Reuse the [warm-up flow](../web/routine.js), including takeout and undo. Skip a duplicate warm-up for this player. |

**Calibration is a rough starting point.** Use measured distance from the bull as well as spread. A tight group far from the bull is consistent but off target. Keep genuine misses in the evidence, allow corrections and never fabricate coordinates from a typed score. If the board cannot supply reliable locations, retain the average option and allow ordinary play. Keep these darts outside match statistics. Reuse the existing bot spreads for an initial comparison, then test against human players with known averages before trusting the conversion. Bull throws cannot establish doubles ability or checkout knowledge. Show a provisional recommendation, avoid assigning a precise average or automatically relaxing checkouts from this test alone.

**Returning players.** Reuse [DartSAM statistics](../web/stats.js) for overall average, first nine and doubles. The existing form checks use 300 darts for average and 50 double attempts for checkout. Assess each separately so sparse doubles data never discards a usable average. As comparable play accumulates, replace provisional estimates with actual results. Update advice between legs and keep the current leg fixed.

**Regular opponents.** Reuse `headToHead` on finished two-player matches filtered to the same pair and comparable 501 rules. Show “Alex 7–3 Sam · 10 matches” in the details, with draws separate where applicable. Keep standard and assisted records distinct. Use stable identities and avoid merging different people who share a Guest seat. Treat repeated one-sided results as a reason to review the recommendation. Avoid an automatic adjustment after a loss or forcing a 50/50 record. Check that per-player starting scores and finish rules replay correctly before using assisted averages.

## Measure scoring and finishing separately

[DartCounter](https://dartcounter.net/darts-manual/dartcounter-statistics) combines overall average, first nine, checkout rate and leg length. DartSAM already has [visit and leg statistics](../web/stats.js) and [estimated double attempts](../web/games/x01.js).

- **Overall three-dart average** equals three times total credited points divided by total darts charged. Points per dart is the same measure divided by three. Busts score zero and DartSAM charges a full visit. Use this as the initial estimate of pace.
- **First nine** uses each player's opening three visits. It measures early scoring with less influence from finishing. Use it provisionally for guests. Avoid treating the gap from overall average as a doubles percentage. A player repeatedly beaten before reaching a finish can have a flattering overall average.
- **Doubles conversion** divides successful finishes by estimated darts at a winning double. Show the denominator. Mark unknown when only visit totals are available. A camera sees the landing, not intent. No opportunities is different from missing every attempt.
- **Time to finish** tracks darts after first reaching 40 or less, plus legs still unfinished when the opponent wins. Count setup darts and busts. Track how often each player reached that zone separately. A player who never gets there primarily needs a shorter race.

## Evidence from the DartSAM engine

Exploratory solo simulations on game revision da85faa. Each row uses 500 legs per finish rule, 7,000 legs overall. Each pair used the same random seeds 10001–10500, passed directly to the board RNG. Straight-in, 501, no leg limit. Standard bot targeting and full-visit bust accounting. The long-finish measure counts legs needing at least 12 further charged darts after first reaching 40 or less. It is a trial measure, not an official statistic.

| Bot | Double-out average | First nine | Mean darts double-out | Mean darts straight-out | Long finish double / straight |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 18 | 22 | 82.6 | 70.9 | 52.6% / 12.2% |
| 2 | 25 | 28 | 59.5 | 53.6 | 28.6% / 3.2% |
| 3 | 31 | 34 | 48.0 | 44.5 | 15.0% / 0% |
| 4 | 38 | 40 | 39.5 | 37.1 | 8.4% / 0% |
| 5 | 44 | 45 | 34.5 | 32.5 | 4.8% / 0% |
| 6 | 51 | 53 | 29.4 | 28.3 | 0.6% / 0% |
| 7 | 56 | 59 | 26.8 | 25.8 | 1.2% / 0% |

The steepest reduction in frustration is at the bottom. At 44 the average benefit is only two darts. The [bots](../web/bot.js) use separate scoring and finishing spreads and know checkout routes. Humans with the same scoring pace may struggle far more on doubles. These solo trials measure pace, not competitive win rates.

## BAL-01A · Nine-dart calibration results

Run from the repository root with Node 22. Open the generated HTML directly. The CSV reports counts by true and estimated level.

```powershell
node sim/bull-report.mjs --samples 1000 --seed 1 --html calibration.html --csv calibration.csv
```

The developer trial generates 1,000 sets of 27 bull throws per [bot level](../web/bot.js) and compares the first 3, 9, 18 and 27 darts of each set. The [estimator](../sim/bull-calibration.mjs) chooses the most likely level assuming equal prior weights and a centred circular distribution. It counts an off-board dart as beyond 170 mm because the bot compresses displayed misses. Missing coordinates are rejected.

| Darts | Exact level | Within one | Mean absolute error in levels |
| ---: | ---: | ---: | ---: |
| 3 | 31.0% | 66.1% | 1.34 |
| 9 | 46.8% | 84.8% | 0.73 |
| 18 | 58.7% | 93.8% | 0.48 |
| 27 | 65.9% | 97.2% | 0.37 |

These figures use scoring spread for both generation and estimation. A second run starting at seed 900001 gave 84.6% within one at nine darts. Levels 1–5 reached 98.1% within one in the first run. Wider gaps between their spreads make them easier to distinguish.

The model assumption matters more than extra darts. Matching the finishing spreads gave 81.2% within one at nine darts. Treating finishing throws as scoring throws overrated the bots by 4.15 levels on average. This deliberate mismatch demonstrates sensitivity, not an estimate of human error.

Keep nine darts as an optional provisional assessment. Before using it for humans, compare known players' bull groups against their recorded 501 histories. Avoid changing checkout rules based on bull accuracy. Carry one-level errors in either direction into the next experiment.

## BAL-01B · Handicap matrix

Generate the offline dashboard, selected settings CSV and full candidate CSV from the repository root. A full run can take several minutes. For a quick smoke test use `--samples 2`.

```powershell
node sim/handicap-report.mjs --prefix BAL-01B --samples 500 --seed 1
```

### Reading the experiment

- **Rows** are player A, the lower rated player. Columns are player B. All 15 equal-level controls keep 501 double-out. The other 105 pairings have a working target of 35–50% wins for A. Both players use straight-in. B always finishes on a double.
- **Candidates** include 101 through 501 in 25-point steps plus a proportional odd start, with a floor of 101. B starts on 501. To explore large gaps, B can also start on 601 or 701 against 101, 151, 201, 251 or 301. These are experimental per-player settings. The live game has shared options.
- **Selection** preserves standard 501 when it already fits the target in training. Otherwise minimise distance from 42.5% plus 30% of A's prolonged-finish rate. Add penalties of one percentage point for starts outside the 50-point grid, two for extending B's start and three for straight-out. From a listed average of 40, only double-out is eligible for selection. The trials CSV still includes straight-out for comparison. These weights are design choices, open to revision.
- **Measurement** uses 500 independent pairs of bot sequences to choose a policy and another 500 to test it. The two players get consecutive seeds per pair. Validation starts 1,000 seeds after training. Candidate rules reuse the same seeds. The [runner](../sim/handicap.mjs) uses X01 targeting, scoring and busts. Neither bot looks at the opponent, so each sequence pair can be compared under both orders. Equal visit counts favour whoever throws first. The 1,000 outcomes per cell share 500 pairs of throws. Small differences of several percentage points can be sampling noise.
- **CSV fields** are fractions for rates. `first` and `second` are A's chances when starting and following. `chance` means A had a legal route with the darts left in an actual visit. `prolonged` counts 12 further charged darts after A reaches 40 or below, up to the end of the race. `visits` averages both players' combined visits. The dashboard's alternative score-only and combined views use the proportional start.
- **Calibration errors** apply the policy for a neighbouring pairing to the true players. Change just one estimate by one level, respecting levels 1–15. Blank entries mean unavailable neighbours. The minimum and maximum are scenario bounds, not confidence intervals or predictions of real guest behaviour.

### Findings from seed 1

Of 105 unequal pairs, 7 met the working win-rate target under standard rules, 88 with a proportional start alone and 100 with the selected policy. A won 42.4% on average across the selected pairings. Only 13 selected straight-out, all for levels 1–3. Automatically adding straight-out to the proportional start put A above 50% in 99 pairings. Avoid stacking these aids by default.

The five exceptions were 1 vs 5 and 1 vs 14 (both 34.8%), 2 vs 9 (50.9%), 6 vs 7 (33.2%) and 7 vs 8 (32.7%). All are close enough to warrant fresh samples before tuning.

At level 5 vs 8, 351 double-out against 501 improved A's win rate from 8.2% to 45.8%. A won 56.8% when starting and 34.8% when following. Alternate starters over multiple legs.

**BAL-01C priority.** None of the 100 in-range settings stayed in range under every possible one-level rating error. Only 67 of 392 individual error scenarios across all unequal pairs stayed within 35–50%. These are stress tests, not an estimate of real-world error frequency. Compare stable assignments across repeated sessions, including rules for retaining a level near a boundary and declining an uncertain adjustment. Weight errors using BAL-01A before trusting automatic changes.

## BAL-01C · Can a warm-up leg correct the guest rating?

Run `node sim/rematch-report.mjs --prefix BAL-rematch` for summary and per-pair CSVs. The default run uses seed 100001 and 500 two-leg sessions per case. Both players and all assigned ratings stay within levels 1–8. The opponent's rating is known. We forced the guest one level high or low wherever possible (56,000 sessions) and tested an accurate start separately (32,000 controls). Each opening leg uses the BAL-01B handicap. The rematch uses new darts and the opposite starter. Methods share identical throws where possible. Only completed guest visits before the first leg ends contribute.

| Update after leg one | Corrected an error | Made the error larger | Displaced a correct rating |
| --- | ---: | ---: | ---: |
| Replace with nearest level by overall average | 37.0% | 17.7% | 58.1% |
| Replace using opening three visits | 23.7% | 39.2% | 72.0% |
| Move one level towards overall average | 64.6% | 9.3% | 58.1% |
| Blend initial, overall and opening averages (2/1/1), move at most one | 48.5% | 7.7% | 43.4% |
| Move one only if overall and opening averages indicate the same direction | 46.5% | 5.8% | 38.3% |

The one-step rule reduced the mean absolute gap in guest rematch win rate from 18.86 to 7.55 percentage points against the known-rating reference. This compares rates per scenario before averaging. Replacing the rating outright produced a smaller 5.29-point gap but larger individual errors can cancel within a group. Opening and overall averages share darts. Short starts, easier finishes and interrupted losing legs affect these numbers.

These are deliberately forced mistakes and controls, not the frequencies of actual nine-dart calibration errors. Keep leg one provisional. Test retaining the original assessment unless the evidence is strong, including a second leg of confirmation. Validate using the actual calibration error distribution before making automatic changes.

### Aussie Rules warm-up · Levels 3–6

Run `node sim/footy-report.mjs BAL-01B.csv BAL-footy` after generating the selected matrix above. This writes summary and per-pair CSVs. Each of 4,000 guests throws nine at bull and plays four three-dart quarters aiming at 20, 6, 3 and 11. The simulation uses the game's actual bot targets and throws, then repeats the same random draws aiming at the outer single. There is no need to simulate an opponent's footy score because the target changes on a fixed schedule. Estimates can land anywhere on the 15-level scale.

| Method | Exact, treble aim | Exact, outer-single aim |
| --- | ---: | ---: |
| Nine bulls | 59.8% | 59.8% |
| 12 bulls | 64.9% | 64.9% |
| 15 bulls | 71.1% | 71.1% |
| 21 bulls for comparison | 77.4% | 77.4% |
| Footy alone, fitted depth | 66.3% | 66.2% |
| Nine bulls plus footy, assume treble | 77.7% | 53.7% |
| Nine bulls plus footy, sideways error only | 71.5% | 71.6% |
| Nine bulls plus footy, fitted depth | 77.6% | 77.2% |

The `centred` method measures sideways error relative to each goal's centre line. It also measures scatter along the wedge around the guest's own mean aiming depth across all quarters, allowing one fitted parameter. Of 1,366 guests initially off by one level, this corrected 900 with treble aim and 894 with outer singles. Of 2,392 initially correct guests, 267 and 274 respectively moved away from the correct rating.

Race each guest against known opponents at levels 3–6 with fresh 501 throws, balancing the opener. Mean absolute win-rate difference from a correctly assigned handicap across all 16 pairings fell from 2.74 percentage points to 1.62 (treble) or 1.86 (outer single). These are differences in group win rates, not individual guarantees.

The 12- and 15-dart tests use the same opening throws as the nine- and 21-dart controls. Extending from nine to 12 to 15 darts reduced errors greater than one level from 242 to 129 to 98 out of 4,000. The corresponding 501 win-rate gaps were 2.74, 2.49 and 2.14 percentage points. Trial 12 darts as a short default if avoiding large errors matters most. Test 15 when exact assignment is the priority.

Keep footy optional. It supplies about as much evidence as 12 more bull darts under these assumptions. Validate on people who vary their target depth, deliberately chase behinds or miss the board before using it for live recommendations. The trial uses displayed coordinates including compressed surround misses.

### Changing targets over five visits

Run `node sim/target-calibration.mjs BAL-01B.csv BAL-targets`. The same 4,000 simulated guests at levels 3–6 throw three darts each at bull, T20, T19, T18 and T17, compared with 15 at bull. Each dart is measured from its requested target centre. Matching the same random errors makes the tests effectively equivalent except for coordinate rounding and compressed surround misses.

Exact identification was 71.1% on bull and 71.6% on changing targets. Both were within one level 97.55% of the time. The mean 501 win-rate gaps from known ratings were 2.14 and 2.11 percentage points respectively.

Two hypothetical effects pull in opposite directions. Increasing spread by 25% or 50% on the first dart after each change reduced exact identification to 68.3% or 56.7%. Reducing bull spread by 10% after the opening visit reduced identification to 59.0% by overrating repeat practice. In all scenarios subsequent 501 skill was held fixed. These effects are sensitivity checks, not human observations.

For a real-board comparison, alternate which routine comes first across players with established 501 histories. Compare errors against their previous form, missed target instructions and first versus later darts. Count every throw initially. Skipping the first dart of each changed target left only 11 observations and reduced baseline accuracy to 64.8%.

### Optional D16 and D1 visits

Run `node sim/doubles-calibration.mjs BAL-doubles.csv`. The trial uses 10,000 paired sessions at each of levels 5, 8 and 12, starting with seed 500001. Everyone throws the same first five visits as the moving-target trial. Compare three darts each at D16 and D1 with six more scoring darts at T16 and T15. A player keeps aiming at the requested double after a hit.

| True level | Exact after 15 | Exact with both doubles | Exact with two more trebles | Offered doubles at provisional 7+ |
| --- | ---: | ---: | ---: | ---: |
| 5 | 65.0% | 69.1% | 72.9% | 2.5% |
| 8 | 41.5% | 46.8% | 48.4% | 97.5% |
| 12 | 35.1% | 42.1% | 41.8% | 100% |

Treat provisional level 7 as a candidate trigger for a real-board trial. At this threshold the share within one level rose from 97.6% to 99.2%, 86.8% to 90.4% and 84.4% to 89.5% respectively. A threshold of 8 skipped 23.6% of true level 8 players and reduced their overall exact identification to 40.4%. Test levels 6 and 7 before settling on the boundary.

The combined estimate evaluates scoring and finishing throws against the two distinct spreads in the bot definitions. Counting them all as scoring darts overrated levels 8 and 12 by approximately one level. The model uses displayed coordinates, which compress misses near the surround. D16 and D1 showed similar hit rates. The bots have no individual favourite doubles and six attempts cannot establish a dependable human checkout rate. The case for doubles is variety and finishing practice, with no clear accuracy advantage over two more treble visits.

### Third optional double · D20

The same command now includes D20 after D16 and D1. Compare `from7` (21 darts) with `adaptive24` (24 darts) in the `all` rows. Both stop after 15 darts below provisional level 7. Of 10,000 sessions each at true levels 5, 8 and 12, respectively 245, 9,752 and 10,000 reached the extension.

| True level | Exact before / after D20 | Within one before / after D20 |
| --- | ---: | ---: |
| 5 | 65.10% / 65.14% | 99.17% / 99.40% |
| 8 | 46.82% / 49.62% | 90.39% / 91.46% |
| 12 | 42.10% / 44.49% | 89.50% / 91.47% |

Among players offered the extension (`estimated7plus`), substituting T20 for D20 gave similar exact accuracy at levels 8 and 12. The extra visit appears to explain the benefit. Trial D20 if finishing practice is valuable to players. These sessions test calibration only.

### Guided 301 as a shared warm-up

Run `node sim/guided-301.mjs BAL-301.csv`. The study uses 2,000 straight-in, double-out games for each of 15 pairings across levels 1, 3, 5, 8 and 12. Players alternate who starts. Each dart gets the bot's specific checkout, setup or scoring target. The estimate uses distance from that target with the existing scoring and finishing spreads. Only actual darts count, including bust darts. The second player gets up to three visits immediately after the first checkout, stopping on their own checkout. There is no additional equalising visit.

| Pair | Both finished after two extra visits | Both finished after three | Median combined visits |
| --- | ---: | ---: | ---: |
| 1 vs 1 | 19.6% | 29.1% | 31 |
| 3 vs 8 | 12.3% | 22.9% | 13 |
| 5 vs 8 | 45.9% | 66.3% | 12 |
| 8 vs 12 | 68.3% | 88.0% | 9 |
| 12 vs 12 | 92.2% | 98.9% | 8 |

Compare `beforeExact` at first checkout with `guidedExact` after the extra turns and `fixedExact` for the adaptive 15/24-dart sequence. Level 5 against level 8 improved from 61.1% to 68.8%, compared with 64.6% for fixed targets. Level 12 against level 8 finished in a median 11 darts and fell from 43.6% with fixed targets to 29.5% with guided play. These are exact level identifications, not subsequent match win rates.

Try this as an optional introduction to 501. Show one bed per throw and recalculate after each dart. After checkout show “Alex finished · Sam has 3 visits left”. End with “Warm-up complete” even if the second player has points left. Preserve an established player's history and exclude the warm-up from rivalry results. Keep the shorter target routine available. The bots always follow the requested aim and use separate finishing accuracy. Human compliance and time spent reading guidance remain untested.

### Solo 301 with a six-visit limit

Run `node sim/solo-301.mjs BAL-solo-301.csv` to compare nine routines on the same seeds, with 5,000 simulated players each at levels 1, 3, 4, 5, 6, 8 and 12. Use straight-in, double-out with a target before every dart. Stop at checkout or the end of visit six. A bust consumes a visit. Only actual throws count towards calibration.

Across levels 3–6, solo 301 identified the exact level in 73.0% of trials, compared with 73.1% for the five moving targets plus D16. The share within one level was 96.9% versus 98.0%. Only 10.3% of level 3 players attempted a winning double and 44.5% aimed exclusively at T20. At level 12 the median was 11 darts, with 30.5% exact identification versus 44.8% for the adaptive routine.

Consider solo 301 for guided practice. For calibration favour the adaptive routine. If trialling 301, explain up front that completing six visits is a success and checking out simply ends the exercise early. All estimates assume the requested aim is followed. Off-board coordinates are compressed by the bot model, which limits comparisons at low skill levels.

### Adaptive warm-up with optional guided X01

Run `node sim/fine-tune.mjs BAL-fine-tune.csv`. This paired experiment uses 2,000 sessions per level, seed 900001. After the 15/24-dart assessment, select a straight-in, double-out challenge by provisional level. Levels 1–2 start at 101, 3–4 at 151, 5–6 at 201, 7–8 at 301, 9–11 at 401 and 12–15 at 501. Refit using all measured throws from both stages, up to checkout or six further visits. The CSV compares this with stopping after three visits and with always starting at 301.

| Levels 3–6 | Exact level | Within one | Attempted a winning double | Finished | Mean extra darts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Initial assessment | 74.0% | 98.7% | — | — | 0 |
| Selected start, three visits | 80.1% | 99.5% | 35.7% | 14.9% | 8.8 |
| Selected start, six visits | 81.8% | 99.7% | 97.9% | 79.9% | 13.5 |
| Fixed 301, six visits | 85.0% | 99.8% | 43.6% | 26.5% | 17.4 |

The selected six-visit challenge corrected 1,129 estimates but displaced 502 correct ones among these 8,000 sessions. Across all 15 levels equally weighted, exact identification rose from 58.1% to 68.0%. Limiting the change to one level retained 67.8%. Keep Play as the primary action and offer a single optional guided challenge with its start and six-visit limit visible. Test a one-level limit before adopting larger changes. This measures bot identification and completion, not subsequent match balance or willingness to play longer.

## When to use history instead of calibration

**Make calibration an optional player tool.** In Players, offer it to someone without a usable 501 history. A known average can immediately suggest a bot. After three comparable legs, use history for team sorting. Around five legs, stop proactively suggesting calibration for a close bot match. Keep an optional refresh available through the player's profile. These are product recommendations for trials, not minimum requirements for playing.

The [home screen](../web/screens/home.js) already loads 501 averages and suggests a bot in X01. The current [level selection](../web/bot.js) rounds upwards to offer a challenge. Keep a manually selected bot and distinguish this behaviour from picking the closest average for an even opponent. A small “Find my level” action under Players and “Balance teams” beside Shuffle teams can reuse the same estimate. Retain manual team moves. Keep handicap rules separate.

### How much history is useful?

**Quick Ranking (PA-02A/B and C.3).** Under Practice, select one to six players. Players with five completed standard 501 legs sit out without losing their place in the lineup. Quick Ranking needs current history for existing provisional profiles. Retry if it cannot be checked.

**Contextual Quick Ranking (PA-02D).** Select Match under Balance game. If every human has a rating, matching happens immediately. Otherwise a prompt lists only the unranked players and estimates two minutes per person. Start runs the drill in lineup order. Cancel leaves setup unchanged. Matching waits for verified history and offers Retry if unavailable. Ordinary games can always proceed without ranking. Continue or Quit returns to the original setup.

Each participant throws three times at bull before anyone starts T20. Continue through T19, T18 and T17. Each player's estimate uses their own measured positions. A manual miss without coordinates uses a 170 mm error approximation. The scoring and finishing models are shared with the simulations. Players initially rated 7 or higher continue at D16, D1 and D20 in their original order. Everyone else sees Done. Levels stay hidden until all participants finish.

The final throw saves the completed estimates and dart counts together in synced settings. A skipped or unmeasured scoring dart invalidates that participant's estimate. Quitting early leaves every estimate unchanged. Results stay in throwing order, without a winner. Continue returns to setup. At five qualifying legs, 501 history takes precedence over all saved estimates. Practice throws never enter the recorded 501 average.

Setup and Quick Bot Match now use the closest published bot average. The upward selection below was the previous baseline and still applies to Career. Count completed straight-in, double-out 501 legs without a dart limit or practice flag. Include losses and weight visits by darts thrown. The player card shows how many legs contributed, so a one-leg estimate is visible as such.

**Balance teams (PA-05).** With four players in local World of Sports doubles, choose Arrange under Balance game. Quick Ranking runs only for missing human ratings. Arrange compares all three pairings by the gap between combined three-dart averages, using the current levels for bots. It keeps the first thrower in place and avoids swaps on ties. This is a one-time estimate of scoring strength. It cannot predict every sport equally well. To keep friends together against bots, use Match bot levels instead.

**Match bot levels (PA-02C.4a).** Adding a bot sets its level once. Choose Match in Balance game to reset all bots to the current recommendations. The requested match runs once all missing ratings have been saved. Manual adjustments survive changes to the lineup and player levels until the next match action.

Groups use the mean three-dart average of rated players. New bots default to level 5 without a rating. In doubles, two bots mirror the opposing pair. With a bot on each side, each matches the opposing human. A lone bot aims to equalise team totals. If any human is unrated, use the group estimate.

Expand Balance game above Warm-up darts & dart sets to see player levels and approximate bot averages. Human levels are read-only in setup. Quick Ranking remains available separately under Practice. Bot adjustments remain available with the section closed.

Run `node sim/history-calibration.mjs BAL-history.csv`. Each of 15 levels has 1,000 independent player histories. Compare the same player's recorded points per three darts after different numbers of standard, unassisted 501 double-out legs. Only turns taken before either player checks out count. Starting order rotates. The primary comparison uses equally rated opponents and the nearest listed bot average.

| Evidence, levels 1–8 equally weighted | Exact | Within one level | Mean distance from a 50% win chance |
| --- | ---: | ---: | ---: |
| Adaptive 15/24 darts | 68.6% | 97.8% | 6.8 percentage points |
| Adaptive plus guided X01 | 77.6% | 99.3% | 4.7 points |
| One leg | 40.1% | 81.4% | 16.4 points |
| Three legs | 57.8% | 95.7% | 9.6 points |
| Five legs | 67.4% | 98.4% | 7.0 points |
| Ten legs | 77.9% | 99.8% | 4.5 points |
| Twenty legs | 88.5% | 100% rounded | 2.2 points |

The win estimate pairs independent distributions from 3,000 fresh solo 501 legs per level, splitting ties in visits equally between starters. The gap averages absolute deviations, so favourable and unfavourable mismatches cannot cancel. Under current upward selection, three legs yielded an average 33.7% player win probability versus 45.4% for the nearest bot. This reflects different goals. Across all 15 levels, three legs picked within one level 89.2% of the time versus 95.8% for adaptive calibration and 95.2% for five legs.

Count legs, not saved matches. Three matches can each contain several legs. Treat a short history cautiously if the player rarely reaches a checkout. Against opponents two steps stronger (capped at 15), three-leg exact identification for levels 1–8 fell to 48.7%. In the CSV, `blend` gives an existing calibration the weight of three legs. With three matched legs it reached 72.1% exact. This illustrative weight has not been tuned. The equipment comparison thresholds in [stats.js](../web/stats.js) do not control bot suggestions.

### Four human players

Run `node sim/team-history.mjs BAL-team-history.csv`. Compare all three 2v2 splits for 500 draws of each of 70 distinct four-level combinations from levels 1–8. Pick the closest combined average, splitting ties equally. History keeps the measured average. Calibration uses the assigned level's listed average. Score the choice against the best achievable split using the true bot averages.

A random split came within five points of the smallest achievable team gap 33.3% of the time. Adaptive calibration achieved 83.7%, three legs 86.6%, five legs 91.6% and ten legs 96.7%. This tests team sorting by 501 pace, not win probability in a specific sport. Real players may share a level, vary by day and have different strengths across sports. Test those cases before generalising.

### Original experiment brief

1. **Compare starting scores.** Keep the stronger player on 501. Estimate the other's start as 501 × lower average ÷ higher average. At 40 against 60 this gives 334. Compare the nearest odd start, a simple 351 and standard 501. Try 50-point steps first, then 25 where coarse rounding matters. A 50-point change represents 1.25 visits at 40 but only 0.625 visits at 80. Test raising the stronger player's start if the shorter leg would leave too little play.
2. **Compare finish rules independently.** Under 25, offer straight-out. From 25 to under 40, try double-out and offer straight-out for repeated stalls or by preference. From 40, favour score-only adjustments. Straight-out still requires exact zero. Master-out adds trebles but does little for someone stuck on 2. Keep straight-in throughout.
3. **Recalculate when changing the finish.** Using a low double-out average to award points and then removing doubles can compensate twice. Compare equal predicted leg lengths under the actual finish rule. A better later model is scoring time to the finishing zone plus expected finishing time. Shortening the race does not shorten the latter proportionally.
4. **Run paired races.** Test equal-skill controls and 18 vs 44, 25 vs 51, 38 vs 57, 44 vs 64 and 64 vs 84. Alternate starters and compare standard, score only, finish only and combined. Measure wins by starter, opportunities to finish, long finishes and leg duration. Validate on fresh seeds and real guests before automating.
5. **Keep one control.** Even Match defaults off. Show a preview such as “Sam · 351 · Double out / Alex · 501 · Double out”. Allow one tap to change a player's finish. Update estimates per visit, lock rules for the leg and suggest adjustments between legs. Keep assisted statistics separate. Recheck scoring, busts, checkout guidance, stats, replay and rematch order before releasing per-player rules.

Keep the [Bowling study](even-match.md) for the next sport. Transfer the method of separating scoring and finishing, without assuming a 501 average predicts ability at every sport.
