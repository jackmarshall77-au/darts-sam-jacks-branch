<!-- Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
SPDX-License-Identifier: AGPL-3.0-only -->

# Even Match · Handicapping for World of Sports

Decision report · 30 December 2026 · Proposed work, starting with local two-player Ten-Pin Bowling

**Recommendation. Give players one simple way to choose who gets bumpers. Learn from each visit in the background and offer a better match at the next start.** Begin by testing the decision in the simulator. Keep Classic unchanged by default.

The test of success is whether an experienced player can play at full strength and a visiting friend enjoys enough meaningful throws to want a rematch. Track both how often the guest scores and how close the contest is. Either measure alone can be misleading.

## What the Bowling trials changed

The earlier experiment suggested that individual bumpers work well across some skill gaps. A larger follow-up also tested the risk of giving too much help. Each cell below is the first player's outright wins in 400 ten-frame matches, with each player starting half. Draws remain in the denominator.

| Bot levels | Standard | Bumpers for both | First player only | Interpretation |
| --- | ---: | ---: | ---: | --- |
| 3 vs 3 | 52.8% | 47.8% | 97.0% | A mistaken assignment can decide the game. |
| 2 vs 3 | 26.3% | 12.5% | 76.8% | Individual bumpers reverse the advantage. |
| 1 vs 3 | 9.3% | 2.0% | 39.0% | A promising first playtest. |
| 2 vs 4 | 3.5% | 0.3% | 38.8% | A good candidate for full bumpers. |
| 3 vs 5 | 3.0% | 0.3% | 48.3% | A close contest. |
| 1 vs 5 | 0.3% | 0.0% | 2.3% | Bumpers alone leave a large gap. |

**Scoring more and competing are different needs.** At 1 vs 5, individual bumpers cut the first player's scoreless games from 115 to 6 out of 400. They still won only 9. In 243 games they went four or more consecutive frames without knocking down a pin. Even an apparently balanced 1 vs 3 pairing had such a drought in 239 games with individual bumpers. Ask about the experience between scores.

**Early misses are weak evidence.** Under standard rules, the first three frames were all blank for 275 of 400 level 1 players facing level 2, 195 of 400 level 2 players facing level 3, and 104 of 400 level 3 players facing level 4. A rule that automatically awards bumpers after three blank frames would regularly help the wrong player or give too much help.

## The smallest useful interface

For local Bowling with two humans, reuse the existing **Adjacent lanes** setting. Show one control once the players are known. If the setup flow picks players after options, put this control with the selected players and suppress the duplicate house-rule control. Keep the existing shared option available for other formats.

```text
Players                     Bumpers up     Sam  ▾
  Alex
  Sam                       5, 20 and 1 count
```

- **One choice.** The menu offers Off, Alex, Sam or Both. Off is the default. Both preserves the existing shared house rule. Use the actual names and distinguish duplicates. Reset defaults clears the choice.
- **One explanation.** With lane 20, show “Sam can score on 5, 20 and 1.” During Sam's turn, highlight those wedges and use the current guidance line. Keep 20 as the primary target. During Alex's turn only 20 counts. Use text as well as colour. Update the numbers when the lane changes.
- **One promise.** The chosen rules last the whole match, including bonus rolls. Play again keeps the choice with the same person when the starting order rotates. Changing the person clears their individual assignment. A result should say who had bumpers and keep assisted records separate from Classic personal bests.
- **Later, one suggestion.** When there is enough evidence, show “Try bumpers for Sam?” alongside Play again. One tap accepts. A normal rematch stays available. Eventually offer Auto in the same control if the recommendations prove reliable. Avoid separate sliders, guest questionnaires, public skill ratings and repeated prompts.

Keep game length and assistance independent. Quick can shorten the match. Bumpers decide whose neighbouring wedges count. Neither should silently change the other.

## Which assistance to use

| Approach | Benefit and cost | Recommendation |
| --- | --- | --- |
| Shared house rule | Easy to understand and can help two novices score. Strong players may gain more. | Retain Both for social play. |
| Individual sport rule | More rewarding throws with familiar language. Can overcompensate. | Prototype full bumpers first. |
| Visible starting allowance | Can close a remaining gap without changing what counts as a hit. Adds a second score to explain. | Test offline for large gaps. Show raw score, allowance and adjusted result separately if adopted. |
| Live rule changes | Could help a first-time visitor quickly. Risks confusing both players and making success feel penalised. | Defer. Test recommendations privately before changing any live rules. |

Two further experiments help narrow the scope.

- **Smaller or wider bumpers.** Giving three pins for a neighbouring hit produced 59.3% wins at 2 vs 3. Widening to five full wedges still produced only 8.8% wins at 1 vs 5. Neither warrants another setup control.
- **A fixed allowance.** In a retrospective 1 vs 5 test, a 33-pin start with individual bumpers yielded 90 wins and 7 draws in 200 held-out matches. This is a worked example for that exact pairing and length. Real players may throw differently when they know the allowance. Never hard-code 33 or apply it to shorter games.

If players are happy to cooperate, a later alternative is to suggest playing together against bots in Baker Bowling. This already offers a way to share success without estimating a handicap.

## How automatic matching should work

1. **Start immediately.** An unknown player can choose bumpers immediately or play standard. No compulsory warm-up. Use the existing optional nine warm-up darts only when the player was given a known target.
2. **Learn after each completed visit.** Record whether each eligible scoring dart hit the intended lane, a neighbour or elsewhere, before assistance. Include genuine misses. Exclude lane-selection darts, synthetic skips, unresolved detection errors and throws without a clear target. Recompute after corrections or undo. An assisted strike must never become evidence of an unassisted treble.
3. **Stay provisional.** Estimate both players from comparable attempts. Give new evidence more influence for guests and less for established records. Start with session-only estimates for visitors. A device's shared Guest name cannot reliably identify the person. Bot levels are useful test cases, not human ratings.
4. **Choose the smallest useful change.** Compare projected results under Standard and each supported aid using precomputed simulations. Treat a 35–50% chance of an outright win for the less experienced player as a working target. Check draws, scoring droughts and median absolute margin too. Keep Standard when already close. If plausible skill estimates disagree on who needs help or the rule may reverse a large advantage, abstain.
5. **Make decisions predictable.** Calculate after every visit. For the first release, change assistance only before a match with consent. Never react to the current score or a winning streak. For one-off visitors who rarely rematch, later test a single optional offer at a shared frame boundary, with the change announced before the next dart and recorded for replay.

## Tomorrow's work plan

**First deliverable — BAL-01, developer tools only.** Preserve the existing WOS-02A–C work as its own checkpoint. Extend the [simulation runner and dashboard](sports-simulation.md) before changing any player-facing code.

| Order | Task | Done when |
| --- | --- | --- |
| 1 | Add explicit Standard, Both and individual Bowling policies to the trial configuration. | A seeded run identifies the assisted participant, levels, starting order, policy and frame count. Reversing the order preserves the recipient. |
| 2 | Run levels 1–5 across equal and unequal pairs, both starting orders, 3, 5 and 10 frames. | The ten-frame reference results below reproduce. New seeds check whether conclusions hold. Short formats have their own results. |
| 3 | Add a Competitive balance view to the existing dashboard. | One row per pairing and policy shows recipient wins, draws, scoreless matches, four-frame droughts, median absolute margin and sample size. Mark the drought measure inapplicable for three frames. Split results by opener. |
| 4 | Test the failure cases. | Equal skills receive no automatic help. A 2 vs 3 reversal and a 1 vs 5 shortfall are visible. The original 104-scenario baseline remains unchanged. |

**Stop there for review.** Decide which pairings justify a human trial. Avoid building a universal rating system before establishing that the intervention is enjoyable.

### Subsequent milestones

- **BAL-02 · Manual Bowling prototype.** Use one effective rule for scoring, highlights and prompts in [Bowling](../web/games/bowling.js). Resolve player identity after [throwing order](../web/screens/start.js) is set and store the assignment with match options for deterministic replay. Test bull-off, random starts, rotating rematches, undo, reload, corrections, a changed lane, fouls, strikes, spares and final fill balls. Keep online, tournaments, teams and 501 outside this pilot.
- **BAL-03 · Real-board comparison.** Combine with WOS-02D timing sessions. Try similarly skilled friends, a moderate gap and a first-time visitor against a regular. Play two five-frame games per pair, one standard and one assisted. Vary the order across pairs and alternate starters. Ask each person which wedges counted, whether the match felt fair and which version they would play again. Record setup time, pauses, dry spells and whether the regular felt obliged to ease off.
- **BAL-04 · Test automatic suggestions privately.** Predict a recommendation after each visit without affecting scores. Compare early suggestions with later evidence and player preference. Count wrong-recipient decisions, reversals, time to a stable decision and abstentions. Only expose Auto when it reliably improves on a simple manual choice.
- **BAL-05/06 · Expand selectively.** Test Golf's best dart and Baseball's runner on third next. English Cricket's batting threshold and Sumo's points per step are later candidates. Defer changes to shared targets or contested state in Football, Curling, Snooker and Pétanque. Assess Aussie Rules, doubles and tour standings separately. Keep local traditions intact and label assistance as optional.

## Reference for reproducing the findings

The follow-up used the local WOS-02 runner on game revision `da85faa`. An in-memory experiment applied the neighbouring-lane rule only during the designated player's scoring action. No live rules were changed. These results are separate from the original dashboard. Bots aimed normally throughout.

Ten level pairs (1/1, 3/3, 1/2, 2/3, 3/4, 4/5, 1/3, 2/4, 3/5, 1/5) × five policies × 400 matches gave 20,000 simulated matches. Lane 20 was fixed for ten frames with default scoring and bonuses. The first named player started seeds 20001–20200 and threw second for 20201–20400. The policies were Standard, Both, individual full bumpers, individual neighbours worth three pins, and individual full scoring on 12, 5, 20, 1 and 18. Standard foul rules still applied. All matches completed.

For the allowance example, use the odd seeds to choose the smallest non-negative integer that puts the first player strictly ahead in at least 80 of 200 games. Apply it once to the final score on the even seeds. This checks a fixed allowance on unseen outcomes with the same bot model. It cannot establish human fairness. Around a 50% win rate, sampling uncertainty alone is roughly five percentage points either way for 400 matches. Treat small differences cautiously.
