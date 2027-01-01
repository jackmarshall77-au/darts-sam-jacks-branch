<!-- Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
SPDX-License-Identifier: AGPL-3.0-only -->

# World of Sports and Midnight

Reviewed 30 December 2026. See the [master roadmap](../ROADMAP.md#world-of-sports-and-midnight) for current priorities.

**Goal.** Someone who knows neither darts nor the sport should be able to choose a game, understand their first throw, see what changed and know who goes next. Keep local scoring conventions. Distinguish documented darts traditions from house rules and our own adaptations. Keep the [research register](regional-darts-roadmap.md) separate.

## Live playtesting follow-up

| Item | Implemented | Check on the board |
| --- | --- | --- |
| LP-01A | Individual dart editing during recaps | Correct an early dart during a recap and finish the visit. |
| LP-01B | Selected-dart highlights and correction instructions | Check the selected score and marker point to the same dart. |
| LP-01C | Sumo correction and progression regression tests | Correct a Sumo visit and check that play resumes. |
| LP-02A | Snooker target choice | Check that all legal reds remain available without a suggested number. |
| LP-02B | Baseball outer bull explanations | Compare a 25 under three-out and three-dart rules. |
| LP-02C | Capped Bowling pinfall by default | Try a spare with one pin left and compare with Cap pinfall off. |
| LP-03 | Halfway, closing and final stage cues in the progress row | Check ends 4, 6 and 8 on a large display. Race formats must not promise a fixed duration. |
| LP-04 | Football celebration trial | Check tackles, consecutive goals, speech clarity, winning darts and muted play. |
| LP-05 | Curling stones slide into the house in 690 ms | Check takeouts and the last stone before a change of end. |
| LP-06 | Crowd responses across the collection | Try Aussie Rules goals, Baseball home runs, Bowling strikes and spares, Golf aces, Curling takeouts and three-point ends, English Cricket wickets and 100-run visits, Snooker blacks and breaks of 50 or 100, Sumo ring-outs and perfect Pétanque visits. Check that a win gets just one cheer. |

## Next decisions

| Order | Work | How to decide | Relative effort |
| --- | --- | --- | --- |
| Before adding visual effects | Check the current build on the Linux camera rig and large display. | Establish a clear-board baseline. Record the build, screen, game, options and first confusing throw. | Small playtest |
| WOS-01 | Check existing ghost markers on a real board. | Does comparison help without suggesting the board is occupied? | Small playtest |
| WOS-02 | A–C implemented. Extend playability trials with BAL-01, then calibrate times on a real board. | Can a beginner pick a game that fits the time available? | Medium |
| BAL-01 | [Even Match · 501 handicap trials](even-match-501.md). | When is a different start enough, and who needs checkout help? | Small experiment |
| WOS-03 | Give bots stable names, countries and an unmistakable bot indicator. | Can players identify their teammate and opponents without relying on colour or flags? | Medium |
| WOS-04 | Shuffle Play for one game. | Can a group start a suitable game and explain its settings before anyone throws? | Medium |
| WOS-05 | World Tour using the same entry point. | Can the same group play several sports and understand the standings? | Large |

M9 stays deferred. The physical checks and remaining visual decisions below are independent of M9. A failed check becomes a specific issue with steps to reproduce, not a reason to repeat an entire phase.

## What still needs a decision or evidence

### Shared World of Sports presentation

The sport determines the information and its order. Each theme supplies the colours, fonts and decoration. Keep changes to original games such as 501 separate.

| Phase | Status and evidence |
| --- | --- |
| U1 · Sporting identity | Implemented locally. All six desktop themes showed ten icons in two columns and the selected sport heading. The trophy identifies the collection. Match headers reuse the same icons, with wrapping on phones. |
| U2 · Setup clarity | Implemented locally. Full-width House Rules, roomier choices, mixed-case explanations and wrapping player controls. Checked expanded English Cricket at 1366 × 768 in all six themes and Golf team setup in Chalk & Oche. The 501 layout dimensions matched the baseline in Midnight and Stage Night. |
| U3 · Gameplay readability | Implemented locally. The next dart has a solid outline, waiting darts have dashed outlines and editing has a double outline. Guidance and recaps share a quieter divider. Bowling scales with the score column. Compact TV and cast layouts preserve more space for guidance. Check readability at the physical throwing line. |
| U4 · Theme review | Browser simulation across ten sports and six themes. Checked opening layouts at 1366 × 768 and 390 × 844, plus TV at 720p and 1080p. Checked German text with long names after a dart, including the cast receiver at both TV sizes. Verified 501 board, side and dart-slot dimensions against the desktop baseline in all six themes. Physical casting, camera input and exhaustive translation checks remain unverified. |
| U4.5 · Consolidation | Shared sport icons live in `web/games/sportProgress.js`. The picker and match header use the same renderer. Setup layout lives in `web/style.css`, with a single scroll flag shared by the renderer and stylesheet. Midnight retains its visual styling and phone spacing. Before and after measurements matched for English Cricket, Golf teams and 501 across six themes and four viewport sizes. |
| U5 · Decorative artwork | Deferred. Explore theme-specific watermarks only if they add value. |

### Midnight after M8.5

M8 and M10 introduced the controls, icons and consistent styling. M8.5 restored much of the reference composition. The player liked the result. Preserve it while reviewing these differences.

| Reference detail | Current state and follow-up |
| --- | --- |
| English Cricket reference at 1672 × 941 | Use Midnight, Balanced, Matches, World of Sports, Twenty20, two local players, house rules closed, no match to resume. Compare once with the install prompt dismissed and once with it visible. Check the title, both columns, How to play and Start. On short screens keep Start accessible and both columns scrollable. |
| Two columns of five, angled tabs, dark lettering on solid selections, full-width House Rules, title, accent line and board watermark | Present in the desktop picker. Preserve the larger headings and smaller icons, upright text and mixed-case explanations. Check three tabs at 360 px, long translated names, four-player teams and keyboard focus. Keep the phone's step-by-step layout. |
| Angled player rows and add-player buttons below the roster | Current rows have a gradient and rounded corners. Add controls precede the roster. Decide whether the visual change is worth moving controls during selection. Preserve drag, tap to move or swap, bot level controls and empty slots. |
| Selected sport and playing instructions | Keep the introduction useful when options change. English Cricket describes the classic 40-point threshold even in Quick, which banks all runs by default. Test Quick, custom scoring and Reset. Distinguish history from the active rule. Check the other nine introductions against their options. |
| Sporting typography outside Play | Compare the home hero, practice and settings with the approved picker. Decide how far to carry the condensed headings. Retain mixed-case body text and calmer gameplay. Check visible focus and contrast at 0, 50 and 100 with light and dark accent choices. |
| M9 desktop sidebar and branding | Deferred by choice. If reopened, compare the larger wordmark, solid active item and compact icon rail. Remember expanded or collapsed state, show individual tooltips on hover and keyboard focus, keep accessible names and avoid shifting content on hover. Keep phone navigation unchanged. |

Midnight may style 501 and other original games. Keep gameplay behaviour and other themes unchanged. Preserve the saved `dark-blue` ID, independent hue and vibrance, shared cyan/50% reset, casting and first paint. No automatic dimming in play. Compare a desktop monitor with the 42-inch display beside the physical board before changing the range.

### Real-board and game-flow checks

The full automated suite passed at `920d118`. Browser previews covered selected screens. Physical camera play on that revision remains unconfirmed. Check the artifact's source commit first, given the earlier stale Linux build. Record whether each check used manual input, simulation or real cameras.

1. In 501 and a sport, compare a human visit with a bot visit. Watch the final marker land before the recap, allow roughly a second after a human's last dart, and check that the score side never briefly shrinks. Confirm focus holds through the winning dart and the board clears exactly as play resumes. Keep the timing fixed unless playtesting shows a problem.
2. Open Rules during a bot turn. Basic play should be visible immediately. Preserve scroll position and expanded sections. Check the scorecard stays visible through recaps, scores and guidance stay separate, and routine changes of side need no tap. Preserve deliberate choices such as keeping a Golf shot or setting a dead jack.
3. Try correction, undo, a miss outside the board, End turn and Play again. Verify the next starter across successive rematches, including teams. Check normal, simple, TV and cast views separately. Record which view was active, especially after pressing T.
4. Play two friends against two bots. Swap occupied seats and move into a blank slot by drag and by tap. Confirm team names, next thrower, score attribution and rematch order. Local team support does not establish online support. Decide online scope separately.

### Guidance and accessibility

- Use 501 checkout suggestions as the reference. Lead with a board target when one is required, then explain its purpose. Distinguish an instruction such as “Bull to tackle” from a completed tackle. For free scoring, avoid inventing a compulsory target. Check the suggested-shots setting, highlighted beds and bot choices against the active rules.
- Keep the scorecard, darts thrown and guidance in that order. Use the guidance area for mid-visit events, recaps and results. Check the current quarter, end, inning or hole remains obvious without a duplicate progress bar. Keep the number of darts left visible and the scorecard readable through the handoff.
- Test a newcomer using only the picker, Reset and How to play. Explain the solo objective before team rules, exceptions and local terminology. Check translations, long names, keyboard and touch input, reduced motion and the distinction between Miss and End turn.

### Ten-game checklist

These are regression checks and open questions. Existing features should not be rebuilt just because they appear here.

| Sport | Most revealing check |
| --- | --- |
| Aussie Rules | In 2v2, partners alternate quarters without doubling match length. Verify goals.behinds (total) against quarter sums. The scorecard has the breakdown while some spoken or written summaries use points only. Decide where repetition helps. |
| Baseball / Dartball | First out and runs home are distinct. Verify the current half-inning, runners, third out, automatic side change and visit cap. |
| Curling | Read the closest stones, points, blank ends and hammer from the house and end-by-end card. Pause long enough to inspect a takeout before advancing automatically. |
| English Cricket | Switch Quick, Twenty20, Traditional and Test with house rules open. Check 5/10/20/50/unlimited overs, wickets, run threshold, chase and winning margin. Reset to Twenty20. Leave standard Cricket alone. |
| Football / Soccer | Test both bull beds, inner only and the pair rule. Watch first-dart possession, tackles and early goals. Distinguish one random scoring double from changing it after each goal. |
| Golf | Show the current result before asking whether to keep it. Check inner and outer singles, order and hole-by-hole totals. Contrast Ambrose's best dart with Best Ball's better completed hole. |
| Pétanque / Bocce | Check the jack, neighbouring wedges, leader's two scoring darts, dead-jack choice and optional 13–0 badge. Verify ties at the limit. |
| Snooker | After a red and a missed colour the next player starts on red while reds remain. Check the last red, final colour sequence, greyed balls and frame limit. |
| Sumo | With evenly matched bots, verify the limit, tie resolution and best-of series. Check the edge and points per step in instructions after customisation. |
| Ten-Pin Bowling | Front pin first, stable spacing, second roll visible before recap. Verify strike/spare marks, pending bonuses, tenth-frame rolls and cumulative totals from playing distance. |

## Feature notes to carry forward

**Player assessment.** PA-01 and PA-04 use [completed 501 legs](even-match-501.md#how-much-history-is-useful) to suggest bot levels in setup and Quick Bot Match. PA-02A/B add Quick Ranking under Practice. Test both lengths on a real board with guests and regulars. PA-02D shows read-only human levels under Balance game. Match prompts only for missing rankings and resumes once they are saved. PA-05 uses the same ranking prompt for Balance teams in local doubles. Arrange compares all three pairings while preserving bot levels. Test mixed groups across precision and scoring sports before deciding whether sport-specific estimates are useful. Future work includes PA-03 guided X01 refinement and separate handicap rules.

**WOS-01 — Ghost markers.** The View toggle defaults on for Golf and Curling. Check the clear handoff and prior hits after the first throw. Compare human and bot turns, undo and TV.

**WOS-02A–C — Simulation and analysis.** [Run the developer trials and dashboard](sports-simulation.md) to compare match lengths, participation and scoring across bot levels. D measures real-board pacing. E introduces player-facing ranges after calibration.

**BAL-01–06 — Even Match.** [Read the 501 research and findings](even-match-501.md). Keep the [Bowling study](even-match.md) for the next sport. BAL-01A and B tested bot calibration and the handicap matrix. BAL-01C will test rating stability and one-level errors across repeated sessions. Test with real players before automating recommendations. Keep assistance independent of game length and preserve traditional defaults.

**WOS-02 — Playing time.** Start with Aussie Rules, Golf and English Cricket. Measure beginner and experienced visits, bot delays and recaps. Recalculate when players, teams, length, format or consequential house rules change. Distinguish shared and individual turns. Show a range, flag open-ended games and avoid promising a maximum. The suggested 5–10 minutes for Aussie Rules is an example to test. Extend to all ten once calibrated.

**WOS-03 — Named bots.** Keep identity independent of difficulty and seat. Preserve names and a visible, accessible Bot label through moves, summaries, rematches and TV. Test duplicate names, narrow cards, human names ending in numbers and mixed human/bot teams. Decide what persists across matches.

**WOS-04 — Shuffle Play.** First selectable position within the collection. Offer One game or Tour from the same setup when Tour is ready. Default uses each sport's normal settings. Quick and Challenge choose compatible presets, with optional variation in house rules. Filter by actual player count, team format and bot support before drawing. Show the aim, scoring, first target, length and changed rules before Start. Keep Reset predictable and preserve each sport's manual settings. Team shuffling is a separate action.

**WOS-05 — World Tour.** Reuse eligibility and setup from Shuffle Play. Decide tour length, repeats, fair standings across high- and low-score sports, ties, starting order, substitutions, interruption and resume. Test a two-person match and two friends against bots before expanding. Review the shared game definitions, seeded draws, options and match history before introducing another rules layer.

## Parked ideas and boundaries

- **Aussie Rules club season:** explore 8, 16 or 24 rounds, 6–20 teams and finals. Keep separate from a multi-sport Tour. Check the existing tournament tools first.
- **English Cricket alternatives:** Quick already covers a short match. The proposed no-ball bonus and fixed-length Indoor penalty-wicket variant are ideas only. Revisit if a playtest exposes a distinct need.
- **Regional games:** keep the long list and evidence in the [regional roadmap](regional-darts-roadmap.md). Its first investigations are Shove Ha'penny, American Baseball and London Fives.
- **Online multiplayer:** verify supported games, seat ownership, reconnects and shared random choices before promising team play online. Respect the existing online feature flag.

## How to close a phase

Record the original request, accepted reference, what shipped, evidence, deliberate differences and outstanding decisions in the same update. For a visual change, compare the same game, settings, viewport and theme side by side. Store an approved, shareable reference or a text description here if the original image is local. Include a phone check and a non-Midnight comparison. Distinguish a passing test from a visual or physical playtest.

Use a short entry for each follow-up. For example, **M8.5 · player rows** — the reference showed angled rows with add controls underneath. The current picker uses rounded rows with add controls above. **Decision pending** — compare both arrangements with two humans and two bots before changing the order. Link the resulting decision or commit here.

| Evidence | What it establishes |
| --- | --- |
| `90b7ae8`, `acdb5d8` | English Cricket presets, play limits, option isolation and handoff fixes |
| `01a2285`, `17a156e`, `1bfc8d8` | Chases, guidance, recaps, results and clearing darts at handoff |
| `e86f39a`, `ed05ab4` | Sport-specific scorecards and results, regional research register |
| `920d118` | Midnight through M8.5 and M10, including accent, vibrance, casting and sport icons. M9 remains open. |
