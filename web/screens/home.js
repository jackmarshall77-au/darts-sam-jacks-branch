// Darts S.A.M. Copyright (C) 2026 Sam Cramphorn. Free software under the GNU
// AGPL v3: see LICENSE and NOTICE, or https://github.com/SonicSamShop/darts-sam
// SPDX-License-Identifier: AGPL-3.0-only

// The menu (Play): the game, its options and who is playing, a step each, with
// How to play, the computer's level and everyone's 501 average.

import { sportIcon } from '../games/sportProgress.js';
import { sportRules, scoringGuide } from '../games/sportRules.js';
import { bestPartner, setTeamSlots, teamSlots, teamName, teamSetup, multiBots, supportsTeams, teamModes, teamRule } from '../teams.js';
import { GAMES } from '../games/index.js';
import { canStart, compute, gameById, needsMore, selectSetupGame } from '../engine.js';
import { LEVELS, botTargets, closestBot, establishedLevel, playerAssessment } from '../bot.js';
import { assess501 } from '../stats.js';
import { renderLanding } from './landing.js';
import { newPlayerRow, roster } from './playerspanel.js';
import { pct } from './stats.js';
import { currentTournament, onMatchWon, slotTitle, tourMarked } from './tournament.js';
import { tierByIndex } from '../career.js';
import { WARMUP_STEPS, practiceStreak } from '../routine.js';
import { getLang, localeFor, rulesHtml, t, tp } from '../i18n.js';
import {
  $app, BOT, MAX_PLAYERS, account, api, botAt, botSeatInfo, botSeatName, cleanSetup, connected, countriesFor, dartsFor, esc,
  fit, flagCode, flagHtml, grams, isBotId, isBotSeat, levelOf, loadStats, makeBotSeat, match, nameOf, pageFoot, pageHead, players,
  redraw, refreshStatus, screen, seats, setMatch, setScreen, setTotals, setsOf, settings,
  setup, statsPath, stepBotSeat, store, totals, updater
} from '../app.js';

// Whether "Tournament" is on the menu (a computer's line and a phone's). On since 1.8.
const TOURNAMENT_ON_MENU = true;
// Whether Career Mode is on the menu for everyone. Held off (2026-12-02): Sam heard the opponents'
// recorded voices and wants them redone first; localhost turns it on with ?career=1 or localStorage.
const CAREER_ON_MENU = false; // was true (T11); on again once the voices are redone
const ARCADE_ON_MENU = false; // held behind flag during prototype & playtest
const ONLINE_ON_MENU = false; // held behind flag until ONL-07 launch
const isLocalDev = () => typeof location !== 'undefined'
  && /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
const isArcadeHost = () => isLocalDev()
  || (typeof location !== 'undefined' && location.hostname === 'server-sam');
export const careerEnabled = () => CAREER_ON_MENU
  || !!account.account?.admin
  || (isArcadeHost() && (
    new URLSearchParams(location.search).get('career') === '1'
    || (typeof localStorage !== 'undefined' && localStorage.getItem('dartssam.career') === '1')
  ));
export const arcadeEnabled = () => ARCADE_ON_MENU
  || !!account.account?.admin
  || (isArcadeHost() && (
    new URLSearchParams(location.search).get('arcade') === '1'
    || (typeof localStorage !== 'undefined' && localStorage.getItem('dartssam.arcade') === '1')
  ));
export const onlineEnabled = () => ONLINE_ON_MENU
  || !!account.account?.admin
  || (isArcadeHost() && (
    new URLSearchParams(location.search).get('online') === '1'
    || (typeof localStorage !== 'undefined' && localStorage.getItem('dartssam.online') === '1')
  ));

// What is open on the menu. step: on a phone, the step that is open ('game', 'options' or
// 'players'), or null for none. Not chosen yet (undefined): none when somebody is down to
// play, so the menu opens as three lines and Start, and otherwise the players.
export const menu = {
  teamSlot: null,
  step: undefined,
  stepMoved: false,  // a step has just been opened: bring it into view
  tab: null,  // 'matches' | 'practice' | 'arcade' | 'modes' (null -> follows selected game's kind)
  gameGroup: null,  // collection opened in the game picker
  balanceOpen: false,
  detailsOpen: false,  // whether secondary player/match details (warm-up darts, dart sets) are expanded
  optHelp: null,  // the option whose "?" is open: its line saying what the chosen setting means shows under it
  rulesOpen: false,  // How to play (see loadRules)
  rules: null,  // rules: {gameId: section html} once read, {} if it couldn't be
  rulesMoved: false,  // they have just been opened, or have just arrived: bring them into view
};

const PRACTICE_FAVS = new Set(['clock', 'bobs27', 'c121']);

const visibleOnMenu = g => g.kind !== 'arcade' || arcadeEnabled();
export const tabOfGame = game => game.kind === 'match' ? 'matches' : game.kind === 'arcade' ? 'arcade' : 'practice';
const defaultGameFor = tab => GAMES.find(g => visibleOnMenu(g) && tabOfGame(g) === tab)?.id ?? 'x01';

// Practice hides bots. Keep the people added there when restoring a match,
// retaining as many bots as fit in the original throwing order.
export function limitLineup(ids) {
  if (ids.length <= MAX_PLAYERS) return ids;
  let room = MAX_PLAYERS - ids.filter(id => !isBotId(id)).length;
  return ids.filter(id => !isBotId(id) || room-- > 0).slice(0, MAX_PLAYERS);
}

export const warmupPlayer = () => seats().find(id => !isBotId(id)) ?? players[0]?.id;

// Switch between the Play screen tabs, remembering and restoring the last game for each tab.
export function switchHomeTab(tab) {
  if (tab === 'arcade' && !arcadeEnabled()) return false;
  menu.tab = tab;
  menu.balanceOpen = false;
  menu.rulesOpen = false;
  menu.optHelp = null;
  if (tab !== 'matches' && tab !== 'practice' && tab !== 'arcade') return false;
  const cur = gameById(setup.gameId);
  const curTab = tabOfGame(cur);
  const lastGame = { ...setup.lastGame, [curTab]: cur.id };
  const want = lastGame[tab];
  const next = want && GAMES.some(g => g.id === want && visibleOnMenu(g) && tabOfGame(g) === tab) ? want : defaultGameFor(tab);
  const changed = setup.gameId !== next || setup.lastGame?.[curTab] !== cur.id;
  setup.lastGame = lastGame;
  selectSetupGame(setup, next);
  menu.gameGroup = null;
  return changed;
}

// ---------- home ----------
export function renderHome() {
  if (account.locked) return renderLanding();
  setScreen('home');
  // A game that is over has been looked at for the last time. (A tournament's match first gives its
  // bracket the result, if the bracket never heard of it: the app closed on the winning dart, say, and once
  // the game has been sent this is the only copy of it here. Otherwise that changes nothing.)
  if (match && compute(match).winner != null) {
    if (match.opts?.tournament) onMatchWon(match);
    setMatch(null);
    store.set('match', null);
  }
  updater.check();  // back on the menu with no game going: the moment to load a new version
  if (!arcadeEnabled() && gameById(setup.gameId)?.kind === 'arcade') selectSetupGame(setup, 'x01');
  const game = gameById(setup.gameId);
  const gameTab = tabOfGame(game);
  if (setup.lastGame?.[gameTab] !== game.id) setup.lastGame = { ...setup.lastGame, [gameTab]: game.id };
  if (game.id === 'sumo' && setup.opts.quickBout && setup.opts.boutRounds == null) setup.opts.boutRounds = -1;
  if (game.id === 'football-soccer' && !setup.opts.goalMode && setup.opts.goalDouble) setup.opts.goalMode = 'fixed';
  game.restorePreset?.(setup.opts);
  for (const o of game.options) {
    const v = setup.opts[o.key];
    if (o.allowed && !o.allowed(v, setup.opts)) setup.opts[o.key] = o.default;
    else if (o.choices ? !o.choices.some(c => c[0] === v) : !(Number.isInteger(v) && v >= o.min && v <= o.max)) setup.opts[o.key] = o.default;
  }
  cleanSetup();
  if (multiBots(setup) && setup.players.includes(BOT)) {
    setup.players = setup.players.map(id => id === BOT ? makeBotSeat(botAt().level) : id);
  }
  store.set('setup', setup);
  const doubles = teamSetup(setup);
  const limit = doubles ? 4 : game.maxPlayers;
  const tooMany = limit != null && seats().length > limit;
  const ranking = game.id === 'levelcheck';
  const rankingReady = !ranking || rankingLineup().length > 0;
  const retryRanking = (ranking || showPlayerLevels()) && seats().some(id => unavailable.has(id));
  const enough = doubles ? seats().length === 4 : !tooMany && canStart(game, seats().length), people = seats().some(id => !isBotId(id));
  // Why Start can't be pressed, said beside it: on a phone the players' step may be shut. (Nobody
  // picked at all needs no saying: that step's own line says it.)
  const why = ranking && seats().length && !rankingReady
    ? retryRanking ? t('501 history unavailable.') : seats().every(alreadyRated) ? t('Already rated') : t('Loading…')
    : doubles && seats().length !== 4 ? t('Choose four players, two per team.')
    : needsMore(game, seats().length) ? t('{game} needs two or more players.', { game: t(game.name) })
    : tooMany ? t('{n} players at most.', { n: game.maxPlayers })
    : seats().length && !people ? t('Choose who plays the bot.') : '';
  const start = `${why ? `<p class="warn small startnote">${esc(why)}</p>` : ''}
    ${ranking && retryRanking ? `<button data-act="ranking-retry">${t('Retry')}</button>` : ''}
    <button class="primary start" data-act="start" ${people && enough && rankingReady ? '' : 'disabled'}>${t('Start {game}', { game: t(game.name) })}</button>`;
  const scrolled = document.querySelector('.home-body')?.scrollTop ?? 0;  // a tap redraws the menu: stay where it was
  const hasModesTab = TOURNAMENT_ON_MENU || players.length > 0 || careerEnabled();
  if (!menu.tab || (menu.tab === 'modes' && !hasModesTab)
      || (menu.tab === 'arcade' && !arcadeEnabled())) menu.tab = gameTab;
  const activeTab = menu.tab;
  // Sports and Midnight have independently scrolling desktop columns.
  const list = activeTab === 'matches' && menu.gameGroup ? menu.gameGroup : activeTab;
  const scrollColumns = settings.theme === 'dark-blue' || list === 'world-of-sports';
  const previous = scrollColumns && document.querySelector('.home-body');
  const sameList = previous?.dataset?.list === list;
  const pickScroll = sameList && previous.querySelector('.pick')?.scrollTop;
  const setupScroll = sameList && previous.dataset.gameId === game.id && previous.querySelector('.setup')?.scrollTop;
  const modesTabLabel = TOURNAMENT_ON_MENU || careerEnabled() ? t('Modes') : t('Daily warm-up');

  const steps = [['game', t('Game'), esc(t(game.name))]];
  if (game.options.length) steps.push(['options', t('Options'), esc(optsBrief(game))]);
  steps.push(['players', t('Players'), playersBrief(), averagesLine()]);
  if (menu.step === undefined) menu.step = seats().length ? null : 'players';
  if (!steps.some(s => s[0] === menu.step)) menu.step = null;
  // One step of the menu. On a phone it is a numbered line saying what is chosen, which opens
  // to change it; on a computer every step is open under its heading (see style.css).
  const step = (id, body, below = '') => {
    const n = steps.findIndex(s => s[0] === id), [, name, brief, note] = steps[n], open = menu.step === id;
    return `<section class="step ${open ? 'open' : ''}" data-is="${id}">
      <button class="step-head" data-step="${id}" aria-expanded="${open}"><i>${n + 1}</i><span><small>${name}</small><b>${brief}</b>${
        note ? `<small>${note}</small>` : ''}</span><u>${open ? t('Done') : t('Change')}</u></button>
      <div class="step-body"><h2>${name}</h2>${body}</div>${below}</section>`;
  };
  const after = id => steps[steps.findIndex(s => s[0] === id) + 1];
  // A tournament going: the way back to it, with the match being played, or else its next one.
  const cup = currentTournament(), cupNext = cup && tourMarked(cup);
  const going = [
    match ? `<button class="start resume" data-act="resume"><span class="resume-main"><span class="resume-top"><span class="resume-dot" aria-hidden="true"></span><b>${t('Resume game in progress')}</b></span><small>${esc(resumeSummary(match))}</small></span><span class="resume-go" aria-hidden="true">›</span></button>` : '',
    cup ? `<button class="start" data-act="tournament">${t('Back to the tournament: {name}', { name: esc(cup.name) })}${cupNext != null ? `, ${esc(slotTitle(cup, cupNext))}` : ''}</button>` : '',
  ].join('');
  const gameCard = g => `<button class="game-card ${g.id === game.id ? 'on' : ''}" data-game="${g.id}">
      ${sportIcon(g.id)}<b>${t(g.name)}</b><span>${t(g.blurb)}</span></button>`;
  const sportsDescription = t('Darts games inspired by sports from around the world.');
  const matchGames = GAMES.filter(g => g.kind === 'match');
  const sportGames = matchGames.filter(g => g.collection === 'world-of-sports')
    .sort((a, b) => t(a.name).localeCompare(t(b.name), localeFor()));
  const matchesBody = menu.gameGroup === 'world-of-sports'
    ? `<div class="game-group-heading"><button class="link" data-groupback="true">${t('‹ Back')}</button><h3 class="group">${t('World of Sports')}</h3></div>
      <div class="games">${sportGames.map(gameCard).join('')}</div>`
    : `<h3 class="group">${t('Matches')}</h3>
      <div class="games">${matchGames.filter(g => !g.collection).map(gameCard).join('')}
        <button class="game-card world-sports-card ${game.collection === 'world-of-sports' ? 'on' : ''}" data-gamegroup="world-of-sports">
        ${sportIcon('world-of-sports')}<b>${t('World of Sports')}</b><span>${sportsDescription}</span></button>
      </div>`;
  const trainingGames = GAMES.filter(g => g.kind === 'training');
  const favGames = trainingGames.filter(g => PRACTICE_FAVS.has(g.id));
  const otherGames = trainingGames.filter(g => !PRACTICE_FAVS.has(g.id));
  const arcadeGames = arcadeEnabled() ? GAMES.filter(g => g.kind === 'arcade') : [];
  const arcadeSection = arcadeGames.length
    ? `<h3 class="group">${t('Arcade')}</h3><div class="games">${arcadeGames.map(gameCard).join('')}</div>` : '';
  const practiceBody = `<h3 class="group">${t('Favourites')}</h3>
    <div class="games">${favGames.map(gameCard).join('')}</div>
    <h3 class="group">${t('All drills')}</h3>
    <div class="games">${otherGames.map(gameCard).join('')}</div>`;
  const showGameDetails = menu.gameGroup !== 'world-of-sports' || game.collection === 'world-of-sports';
  const gameDescription = activeTab === 'matches' && menu.gameGroup !== 'world-of-sports' && game.collection === 'world-of-sports'
    ? sportsDescription : t(game.blurb);
  // Keep the introduction with the selected game when the phone closes the grid.
  const intro = activeTab === 'matches' && menu.gameGroup === 'world-of-sports' && game.intro;
  const details = !showGameDetails ? '' : (intro
    ? `<div class="sport-intro" aria-live="polite"><h3>${esc(t(game.name))}</h3><p>${esc(t(intro[0]))}</p><p>${esc(t(intro[1], game.introValues?.(setup.opts)))}</p></div>`
    : `<p class="blurb muted small">${gameDescription}</p>`) + howToPlay(game);
  const pickBody = activeTab === 'modes'
    ? `<div class="modes-panel">
        <h3 class="group">${t('Structured modes')}</h3>
        <div class="modes-list">${tourLine()}${warmupHtml()}${careerLine()}</div>
      </div>`
    : step('game', activeTab === 'matches' ? matchesBody : activeTab === 'arcade' ? arcadeSection : practiceBody, details);
  $app.innerHTML = `<div class="page">
    ${pageHead('home')}
    ${account.guest ? `<p class="guestnote muted small">${t('Your games are kept on this device only. {signin} to keep them and see your stats.',
      { signin: `<button class="link" data-act="guest-signin">${t('Sign in')}</button>` })}</p>` : ''}
    <div class="home-body ${activeTab === 'modes' ? 'modes-active' : ''}" data-list="${esc(list)}" data-game-id="${game.id}"${scrollColumns ? ' data-scroll-columns' : ''}>
    ${going ? `<div class="inprogress-bar"><h2>${t('In progress')}</h2><div class="inprogress">${going}</div></div>` : ''}
    <div class="home-tabs" role="tablist" aria-label="${esc(t('Play modes'))}">
      <button role="tab" aria-selected="${activeTab === 'matches'}" class="${activeTab === 'matches' ? 'on' : ''}" data-hometab="matches">${t('Matches')}</button>
      <button role="tab" aria-selected="${activeTab === 'practice'}" class="${activeTab === 'practice' ? 'on' : ''}" data-hometab="practice">${t('Practice')}</button>
      ${arcadeGames.length ? `<button role="tab" aria-selected="${activeTab === 'arcade'}" class="${activeTab === 'arcade' ? 'on' : ''}" data-hometab="arcade">${t('Arcade')}</button>` : ''}
      ${hasModesTab ? `<button role="tab" aria-selected="${activeTab === 'modes'}" class="${activeTab === 'modes' ? 'on' : ''}" data-hometab="modes">${modesTabLabel}</button>` : ''}
    </div>
    <div class="pick ${menu.rulesOpen ? 'rules-on' : ''}">
      ${pickBody}
    </div>
    ${activeTab !== 'modes' && showGameDetails ? `<div class="setup">
    ${game.options.length ? step('options', `${setupOptions(game)}
    <button class="step-next" data-step="${after('options')[0]}">${t('Next: {step}', { step: getLang() === 'en' ? after('options')[1].toLowerCase() : after('options')[1] })}</button>`) : ''}
    ${step('players', `${supportsTeams(game.id) ? `<div class="choices team-format">
      <button data-format="individual" aria-pressed="${!doubles}" class="${doubles ? '' : 'on'}">${t('Individual')}</button>
      <button data-format="teams" aria-pressed="${doubles}" class="${doubles ? 'on' : ''}">${t('Teams · 2 v 2')}</button></div>` : ''}
    <div class="row player-add-row" ${doubles && seats().length === 4 ? 'hidden' : ''}>${players.filter(p => !seats().includes(p.id)).map(p =>
      `<button class="chip" data-pick="${p.id}" ${doubles && seats().length >= 4 ? 'disabled' : ''}>${flagHtml(p.id)}${esc(p.name)}</button>`).join('')}${
      multiBots(setup) ? multiBotChip() : game.bot && !seats().includes(BOT) ? botChip() : ''
    }${players.length && !roster.adding ? `<button class="chip ghost" data-act="newplayer">${t('+ Local')}</button>` : ''}</div>
    ${doubles ? teamPicker() : seats().length ? `<div class="picked-players">${seats().map((id, i) => pickedPlayer(id, i)).join('')}</div>`
      : `<p class="muted">${t('Add a player to get started.')}</p>`}
    ${!doubles && seats().length ? `<p class="muted small">${ranking
      ? t('Take turns in the order shown. Levels save when everyone finishes.')
      : t('Tap who is playing, in throwing order. With two or more, Start asks who throws first.')}</p>` : ''}
    ${game.bot && seats().length ? `<button class="details-toggle" data-act="balance-game" aria-expanded="${menu.balanceOpen}">
      ${menu.balanceOpen ? '▾' : '▸'} ${t('Balance game')}
    </button>` : ''}
    ${showPlayerLevels() ? balancePanel() : ''}
    ${!ranking && retryRanking ? `<p class="muted small">${t('501 history unavailable.')} <button class="link" data-act="ranking-retry">${t('Retry')}</button></p>` : ''}
    ${ranking ? '' : `<button class="details-toggle" data-act="homedetails" aria-expanded="${menu.detailsOpen}">
      ${menu.detailsOpen ? '▾' : '▸'} ${t('Warm-up darts &amp; dart sets')}
    </button>`}
    ${!ranking && menu.detailsOpen ? `<div class="details-panel">
      <button class="switchtick warmup-opt" role="switch" aria-checked="${!!settings.warmupDarts}" data-act="warmup-toggle"><span>${t('Throw 9 warm-up darts before the match')}</span><i class="switch"></i></button>
      ${dartsRows()}
    </div>` : ''}
    ${roster.adding || !players.length ? newPlayerRow() : ''}`)}
    ${howToPlay(game, 'how-phone')}
    <span class="spacer"></span>
    ${start}
    </div>` : ''}
    </div>
    ${activeTab !== 'modes' && showGameDetails ? `<div class="startbar">${start}</div>` : ''}
    ${pageFoot('home')}
  </div>`;
  document.querySelector('.home-body').scrollTop = scrolled;
  if (pickScroll) document.querySelector('.home-body > .pick').scrollTop = pickScroll;
  if (setupScroll && showGameDetails) document.querySelector('.home-body > .setup').scrollTop = setupScroll;
  if (menu.sportPicked && intro) {
    const story = document.querySelector('.sport-intro');
    if (document.querySelector('.pick .step-head')?.offsetParent) {
      const body = document.querySelector('.home-body');
      const selection = document.querySelector('.pick');
      (selection.offsetHeight <= body.clientHeight ? selection : story)?.scrollIntoView({ block: 'start' });
    }
  }
  else if (menu.stepMoved) document.querySelector('.step.open')?.scrollIntoView({ block: 'nearest' });
  menu.sportPicked = false;
  // The rules open at the foot of a phone's menu, which may be off the screen: up to their heading.
  const how = menu.rulesMoved && menu.rulesOpen && document.querySelector('.how-phone');
  if (how?.offsetParent) how.scrollIntoView({ block: 'start' });
  menu.stepMoved = menu.rulesMoved = false;
  refreshStatus();
  showTotals();
  loadTotals();
  loadAverages();
  fit();
  if (roster.adding) document.getElementById('newplayer')?.focus();
}
// "How to play" the chosen game, opened on the menu like an option's "?". The rules are
// web/rules.html's section for the game (its id), read once and kept, so the page and the
// menu say the same thing and it works offline (sw.js keeps the page).
export function loadRules() {
  if (menu.rules) return;
  menu.rules = fetch('rules.html').then(r => (r.ok ? r.text() : Promise.reject())).then(html => {
    const doc = new DOMParser().parseFromString(html, 'text/html'), got = {};
    for (const sec of doc.querySelectorAll('main section[id]')) {
      sec.querySelector('h2')?.remove();  // the menu already names the game
      for (const a of sec.querySelectorAll('a')) a.replaceWith(...a.childNodes);  // nothing that leads off the menu
      got[sec.id] = sec.innerHTML;
    }
    return got;
  }, () => ({})).then(got => { menu.rules = got; if (screen === 'home' && menu.rulesOpen) { menu.rulesMoved = true; renderHome(); } });
}
// On a computer it is under the game's blurb, and open it takes the place of the games (the menu
// there doesn't scroll, so they would squeeze it all smaller): the way back to them is beside its
// heading. On a phone, where the menu scrolls and the blurb is hidden, it is above Start.
function howToPlay(game, where = '') {
  const title = t('How to play {game}', { game: esc(t(game.name)) });
  if (!menu.rulesOpen) return `<div class="how ${where}"><button class="link" data-act="rules" aria-expanded="false">${title}</button></div>`;
  const reference = rulesHtml(game.id)
    ?? (menu.rules instanceof Promise ? `<p class="muted">${t('Loading the rules…')}</p>`
    : menu.rules?.[game.id] ?? `<p class="muted">${t('The rules couldn\'t be loaded. Try again when you are back online.')}</p>`);
  const opts = teamSetup(setup) ? { ...startOpts(), teams: true, teamMode: setup.teamModes?.[game.id],
    balancedAmbrose: setup.balancedAmbrose } : setup.opts;
  const body = game.collection === 'world-of-sports' ? sportRules(game, opts, null, reference) : reference;
  return `<div class="how open ${where}"><div class="how-head"><h3>${title}</h3>
      <button class="link" data-act="rules" aria-expanded="true">${where ? t('Hide the rules') : t('Back to the games')}</button></div>
    <div class="rules-box">${body}</div></div>`;
}
// Tournament, which is not one of the games. On a computer it is at the end of the "Matches" line, in the room
// beside that heading: the menu there is laid out to fit one screen, and a line of its own would squeeze it all
// smaller (style.css, .pick .tourline). On a phone (where: 'tour-phone'), where the menu scrolls, it is a line
// of its own under the steps. Neither is drawn while TOURNAMENT_ON_MENU is off.
const tourLine = (where = '') => (TOURNAMENT_ON_MENU ? `<button class="tourline ${where}" data-act="tournament" title="${esc(t('A knockout for 3 to 16 players, people and bots'))}"><b>${t('Tournament')}</b>
  <span>${t('A knockout for 3 to 16 players, people and bots')}</span>${modeGo(t('Open'))}</button>` : '');
// What tapping a row of the Modes tab does, said at its end.
const modeGo = label => `<em class="mode-go">${label} <i aria-hidden="true">›</i></em>`;
const careerLine = (where = '') => {
  if (!careerEnabled()) return '';
  const pid = setup.players?.[0] ?? players[0]?.id;
  const c = pid != null ? settings.careers?.[pid] : null;
  const sub = c ? t('{tier} · Season {season}', { tier: t(tierByIndex(c.tier).name), season: c.season }) : t('Climb 5 tiers against 30 AI pros');
  return `<button class="tourline careerlink ${where}" data-act="career" title="${esc(sub)}"><b>${t('Career')}</b><span>${esc(sub)}</span>${modeGo(t('Open'))}</button>`;
};
function warmupHtml() {
  if (!players.length) return '';
  const { days, doneToday } = practiceStreak(store);
  const badge = days ? `${t('{days}-day streak', { days })}${doneToday ? ' ✓' : ''}` : t('Start your streak');
  const chain = WARMUP_STEPS.map(s => t(s.short)).join(' → ');
  return `<button class="warmup" data-act="warmup">
    <span><b>${t('Daily warm-up')}</b><small>${chain}</small></span>
    <span class="streak ${days ? 'lit' : ''}">${badge}</span>
    ${modeGo(t('Start'))}
  </button>`;
}
function visibleOption(o) {
  return !o.visible || o.visible(teamSetup(setup) && setup.gameId === 'golf'
    ? { ...setup.opts, teams: true, teamMode: setup.teamModes?.golf } : setup.opts);
}

function setupOptions(game) {
  const rows = options => options.map(o => `<div class="opt"><span>${o.help ? optLabelHelp(o) : t(o.label)}</span>${o.choices ? `<div class="choices">${o.choices.filter(([v]) => !o.allowed || o.allowed(v, setup.opts)).map(([v, l]) =>
      `<button class="${setup.opts[o.key] === v ? 'on' : ''}" data-opt="${o.key}" data-val="${esc(JSON.stringify(v))}"${
        o.help ? ` title="${esc(o.help(v, { ...setup.opts, [o.key]: v }))}"` : ''}>${t(l)}</button>`).join('')}</div>`
      : stepper(o)}</div>`).join('');
  if (!game.options.some(o => o.house)) return rows(game.options);
  const options = game.options.filter(visibleOption);
  const house = options.filter(o => o.house);
  const preset = game.houseDefaults?.(setup.opts);
  const changed = house.filter(o => setup.opts[o.key] !== (preset?.[o.key] ?? o.default)).length;
  const open = menu.houseGame === game.id;
  const mode = teamSetup(setup) && setup.teamModes?.[game.id];
  const standard = (!mode || mode === teamModes(game.id)[0]?.[0]) && options.every(o => setup.opts[o.key] === o.default);
  const guide = game.setupGuide?.(setup.opts) ?? scoringGuide(game.id, { ...startOpts(), teamMode: mode });
  return `<div class="sports-options">
    <div class="sports-reset"><span role="status">${standard ? t('Default rules') : t('Custom rules')}</span>
      <button class="chip" data-act="reset-sport">${t('Reset defaults')}</button></div>
    <p class="muted">${esc(guide)}</p>
    ${rows(options.filter(o => !o.house))}
    ${house.length ? `<button class="chip" data-act="house-rules" aria-expanded="${open}">${open ? '▾' : '▸'} ${t('House rules')}${changed ? ' (' + changed + ')' : ''}</button>` : ''}
    ${house.length && open ? '<div class="house-options">' + rows(house) + '</div>' : ''}
  </div>`;
}

// An option's name with its "?" after it, kept on a line with the name's last word. Open, the "?" has
// a small popover under the name saying what the chosen setting means.
function optLabelHelp(o) {
  const lbl = t(o.label);
  const cut = lbl.lastIndexOf(' ') + 1;
  return `${lbl.slice(0, cut)}<span class="nowrap">${lbl.slice(cut)}${helpButton(o.key, lbl)}</span>${
    menu.optHelp === o.key ? `<span class="opt-help opt-pop" role="tooltip" id="opt-pop">${esc(o.help(setup.opts[o.key], setup.opts))}</span>` : ''}`;
}
function helpButton(key, label) {
  const open = menu.optHelp === key;
  return `<button class="opt-q" data-opthelp="${esc(key)}" aria-label="${esc(t('What does {label} mean?', { label }))}"
    aria-expanded="${open}" ${open ? 'aria-describedby="opt-pop"' : ''}>?</button>`;
}
// The popover goes on Escape or a tap anywhere else (a second tap on its "?" is app.js's). Taken off the
// page where it is, not by drawing the menu again, so that whatever was tapped is left to act. Returns its "?".
function closeHelp() {
  menu.optHelp = null;
  const q = document.querySelector('.opt-q[aria-expanded="true"]');
  document.querySelector('.opt-pop')?.remove();
  q?.setAttribute('aria-expanded', 'false');
  q?.removeAttribute('aria-describedby');
  return q;
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.optHelp && screen === 'home') { e.preventDefault(); closeHelp()?.focus(); }
});
document.addEventListener('click', e => {
  if (menu.optHelp && !e.target.closest?.('.opt-pop, [data-opthelp]')) closeHelp();
});
// A step's line on a phone: what is chosen in it, in a few words.
// An option says its own with `brief` (nothing at all, to be left out); one that doesn't is
// its name and what is chosen.
function optsBrief(game) {
  return game.options.map(o => {
    const v = setup.opts[o.key];
    if (!visibleOption(o) || (o.house && v === o.default)) return null;
    if (o.brief) return o.brief(v, setup.opts);
    return `${t(o.label)}: ${o.choices ? t(o.choices.find(c => c[0] === v)[1]) : v}`;
  }).filter(Boolean).join(' · ');
}
// Who is playing, in the order they will throw.
function playersBrief() {
  if (!seats().length) return players.length ? t('Choose who is playing') : t('Add a player');
  const names = seats().map(id => botSeatName(id) ?? nameOf(id));
  if (teamSetup(setup) && names.length === 4) return esc(names.slice(0, 2).join(' & ') + ' v ' + names.slice(2).join(' & '));
  return esc(names.join(', '));
}
function teamPicker() {
  const ids = seats();
  const slots = teamSlots(setup);
  const sides = [0, 1].map(side => {
    const start = side * 2;
    const members = slots.slice(start, start + 2).map((id, i) => {
      const pos = start + i;
      return `<div class="team-slot" data-position="${pos}">${id == null
        ? `<button class="empty-seat" data-team-slot="${pos}" aria-pressed="${menu.teamSlot === pos}">+ ${t('Empty slot')}</button>`
        : pickedPlayer(id, pos, true)}</div>`;
    });
    return `<section class="team-box side-${side}" aria-label="${esc(teamName(side, setup))}"><input class="team-title" data-team-name="${side}" maxlength="16" aria-label="${esc(teamName(side))}"
        value="${esc(setup.teamNames?.[side] ?? '')}" placeholder="${esc(teamName(side))}">
      <div class="picked-players">${members.join('')}</div></section>`;
  }).join('');
  const shuffle = ids.length === 4 ? `<button class="chip ghost" data-act="shuffle-teams">${t('Shuffle teams')}</button>` : '';
  const hint = menu.teamSlot != null && slots[menu.teamSlot] == null
    ? t('Choose a player or add a bot for this spot.')
    : t('Drag a player or tap two positions to move or swap.');
  const fill = ids.length && ids.length < 4 ? `<button class="chip" data-act="fill-team">${t('Fill empty places with bots')}</button>` : '';
  const modes = teamModes(setup.gameId);
  const mode = setup.teamModes?.[setup.gameId] ?? modes[0]?.[0];
  const choices = modes.length ? `<div class="choices team-modes">${modes.map(([value, label]) =>
    `<button data-team-mode="${value}" class="${mode === value ? 'on' : ''}" aria-pressed="${mode === value}">${label}</button>`).join('')}</div>` : '';
  const balance = mode === 'ambrose' ? `<div class="small">${t('Minimum contributions')}</div>
    <div class="choices team-modes">${[false, true].map(value =>
      `<button data-ambrose-balance="${value}" class="${!!setup.balancedAmbrose === value ? 'on' : ''}" aria-pressed="${!!setup.balancedAmbrose === value}">${value ? t('Balanced') : t('Off')}</button>`).join('')}</div>` : '';
  const reset = setup.gameId === 'aussie-rules' && mode !== 'alternate'
    ? `<button class="chip" data-act="reset-sport">${t('Reset defaults')}</button>` : '';
  return `${choices}${reset}${balance}<p class="muted small">${esc(teamRule(setup.gameId, mode, setup.balancedAmbrose))}</p>
    <p class="small muted" role="status">${hint}</p><div class="team-pairs">${sides}</div>${fill}${shuffle}${ids.slice(4).map((id, i) => pickedPlayer(id, i)).join('')}`;
}
function multiBotChip() {
  return `<button class="chip ghost" data-act="addbot" ${seats().length >= (teamSetup(setup) ? 4 : MAX_PLAYERS) ? 'disabled' : ''}>${t('+ Bot')}</button>`;
}
// The computer, among the players to tap (in a game it can play), and once it is playing, how good it is.
function botChip() {
  return `<button class="chip ghost" data-pick="${BOT}" title="${esc(t('Play against the computer'))}">${t('+ Bot')}</button>`;
}
const showPlayerLevels = () => menu.balanceOpen && !!gameById(setup.gameId)?.bot;
function pickedPlayer(id, i, team = false) {
  const bot = isBotId(id), seat = botSeatInfo(id);
  const name = seat ? `${t('Bot')} ${seat.number}` : id === BOT ? t('Bot') : nameOf(id);
  const country = !bot && countriesFor().find(([code]) => code === flagCode(id));
  const rated = !bot && showPlayerLevels();
  const assessment = rated && assessmentFor(id);
  const level = seat?.level ?? (id === BOT ? botAt().level : assessment ? closestBot(assessment.average).level : null);
  const known = id < 0 || assessments.has(id);
  let detail = '';
  if (bot && level && showPlayerLevels()) {
    detail = t('Approx. {avg} per three darts', { avg: LEVELS[level - 1].average });
  } else if (assessment?.manual) {
    detail = t('Manual') + ' &middot; ' + t('Approx. {avg} per three darts', { avg: LEVELS[level - 1].average });
  } else if (assessment?.level) {
    detail = t('Quick Ranking') + ' &middot; ' + t('{n} darts', { n: assessment.darts });
  } else if (assessment) {
    detail = t('501 average') + ' ' + assessment.average.toFixed(1) + ' &middot; ' +
      tp(assessment.legs, '{n} leg', '{n} legs');
  } else if (rated) detail = known ? t('Unranked') : '';
  else if (!bot && onX01() && assessments.get(id)) detail = t('501 average') + ' ' + assessments.get(id).average.toFixed(1);
  if (setup.gameId === 'levelcheck' && alreadyRated(id)) detail = t('Already rated') + ' &middot; ' + t('Sitting out');
  const meta = [country ? esc(country[2]) : '', detail].filter(Boolean);
  const details = meta.length ? `<small class="picked-player-meta">${meta.join('<span aria-hidden="true"> &middot; </span>')}</small>` : '';
  const controls = rated || seat || id === BOT ? levelControls(id, level, seat) : '';
  const content = `<span><b>${bot ? '' : flagHtml(id)}${esc(name)}</b>${details}</span>`;
  return `<div class="picked-player">
    ${team
      ? `<button class="picked-player-main team-grip" data-team-slot="${i}" aria-pressed="${menu.teamSlot === i}"><span aria-hidden="true">⠿</span>${content}</button>`
      : `<div class="picked-player-main"><i class="picked-order">${i + 1}</i>${content}</div>`}
    <div class="picked-player-actions">${controls}<button class="picked-remove ghost" data-pick="${esc(id)}"
      aria-label="${esc(t('Remove {name}', { name }))}" title="${esc(t('Remove {name}', { name }))}">×</button></div>
  </div>`;
}
function levelControls(id, level, seat) {
  const bot = seat || id === BOT;
  const step = delta => {
    if (!bot) return '';
    const data = seat ? `data-botseatlevel="${esc(id)}" data-step="${delta}"`
      : `data-botlevel="${delta}"`;
    const disabled = delta < 0 ? !level || level <= 1 : level >= LEVELS.length;
    const label = delta < 0 ? t('Easier') : t('Harder');
    return `<button ${data} aria-label="${esc(label)}" ${disabled ? 'disabled' : ''}>${delta < 0 ? '&minus;' : '+'}</button>`;
  };
  return `<div class="choices stepper picked-level ${bot ? 'bot-level' : 'human-level'}"
    role="group" aria-label="${esc(t('Level'))}">${step(-1)}<b>${level ?? '?'}</b>${step(1)}</div>`;
}

// The statistics page and setup use the same recorded visits. Keep the
// assessment in memory and refresh when a new result arrives.
const assessments = new Map();
const unavailable = new Set();
const verified = new Map();
const alreadyRated = id => !!establishedLevel(assessments.get(id));

// Keep established players in the original lineup, but leave them out of
// the drill. Check every selected profile before starting the group.
export function rankingLineup() {
  const ids = seats().filter(id => !isBotId(id));
  if (ids.some(id => id > 0 && (!avgAsked.has(id) || verified.get(id) !== avgAsked.get(id) || unavailable.has(id)))) return [];
  return ids.filter(id => !alreadyRated(id));
}

// Only an explicit matching request can launch a setup drill. A missing
// history response must not be mistaken for a new player.
function matchingPlan(action) {
  const lineup = seats();
  if (!showPlayerLevels()) return null;
  if (action === 'balance-teams') {
    if (!teamSetup(setup) || lineup.length !== 4 || setup.players.length !== 4) return null;
  } else if (!lineup.some(isBotId)) return null;
  const humans = lineup.filter(id => !isBotId(id));
  if (!humans.length) return null;
  const missing = humans.filter(id => !assessmentFor(id));
  const eligible = rankingLineup();
  const ready = humans.every(id => alreadyRated(id) || eligible.includes(id));
  return { missing, ready };
}

export function requestBalance(action, start, apply) {
  const plan = matchingPlan(action);
  if (!plan?.ready) return;
  const ids = plan.missing;
  if (!ids.length) return apply();
  const dialog = document.createElement('dialog');
  dialog.className = 'modal ranking-picker';
  dialog.setAttribute('aria-labelledby', 'ranking-title');
  const reason = action === 'balance-teams'
    ? tp(ids.length, '{n} player needs a ranking to balance teams.', '{n} players need rankings to balance teams.')
    : tp(ids.length, '{n} player needs a ranking to match bot levels.',
    '{n} players need rankings to match bot levels.');
  dialog.innerHTML = `<form class="modal-card" method="dialog">
    <h1 id="ranking-title">${t('Quick Ranking')}</h1>
    <p>${reason}</p>
    <ul>${ids.map(id => `<li>${flagHtml(id)}${esc(nameOf(id))}</li>`).join('')}</ul>
    <p class="muted">${t('Throw 15 to 24 darts each. Allow about {minutes} minutes in total.', { minutes: ids.length * 2 })}</p>
    <div class="modal-actions"><button type="button">${t('Cancel')}</button>
      <button class="primary" type="submit">${t('Start')}</button></div></form>`;
  dialog.querySelector('[type="button"]').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.onsubmit = event => {
    event.preventDefault();
    dialog.close();
    const current = matchingPlan(action);
    if (screen === 'home' && current?.ready && current.missing.length === ids.length &&
        ids.every((id, i) => current.missing[i] === id)) start(ids);
  };
  document.body.appendChild(dialog);
  dialog.showModal();
}

export function returnToBalance() {
  menu.tab = tabOfGame(gameById(setup.gameId));
  menu.gameGroup = gameById(setup.gameId).collection ?? null;
  menu.balanceOpen = true;
  menu.step = 'players';
  menu.stepMoved = true;
  menu.optHelp = null;
  renderHome();
}
export const avgAsked = new Map();
const AVG_FRESH = 60000;
const onX01 = () => setup.gameId === 'x01';
export function loadAverages() {
  for (const id of seats()) {
    if (typeof id !== 'number' || id <= 0 || isBotId(id) || Date.now() - (avgAsked.get(id) ?? 0) < AVG_FRESH) continue;
    const asked = Date.now();
    avgAsked.set(id, asked);
    loadStats(statsPath(id, 'x01'), connected ? 10000 : 2500).then(st => {
      if (avgAsked.get(id) !== asked) return;
      const assessment = assess501(st.matches ?? []);
      verified.set(id, asked);
      if (st.saved && !establishedLevel(assessment)) unavailable.add(id);
      else unavailable.delete(id);
      const previous = assessments.get(id);
      if (!showPlayerLevels() && setup.gameId !== 'levelcheck' && assessments.has(id) && previous?.average === assessment?.average && previous?.legs === assessment?.legs) return;
      assessments.set(id, assessment);
      if (screen === 'home') redraw(renderHome);
    }, () => {
      if (avgAsked.get(id) !== asked) return;
      unavailable.add(id);
      if (screen === 'home' && (setup.gameId === 'levelcheck' || showPlayerLevels())) redraw(renderHome);
      else avgAsked.delete(id);
    });
  }
}
const people = () => seats().filter(id => !isBotId(id) && assessments.get(id));
const assessmentFor = id => playerAssessment(assessments.get(id), settings.levelChecks?.[id]);

function averagesLine() {
  if (!onX01()) return '';
  const got = people().map(id => [nameOf(id), assessments.get(id).average]);
  if (!got.length) return '';
  return got.length === 1 ? t("{name}'s 501 average: {avg}", { name: esc(got[0][0]), avg: got[0][1].toFixed(1) })
    : t('501 averages: {list}', { list: got.map(([name, a]) => `${esc(name)} ${a.toFixed(1)}`).join(' · ') });
}

function teamPartner() {
  if (!teamSetup(setup) || setup.players.length !== 4 || seats().length !== 4) return null;
  return bestPartner(setup.players.map(id => isBotId(id)
    ? LEVELS[levelOf(id) - 1]?.average : assessmentFor(id)?.average));
}

export function applyBalance(action) {
  if (action !== 'balance-teams') return matchBotLevels();
  const partner = teamPartner();
  if (partner == null) return;
  menu.teamSlot = null;
  const slots = teamSlots(setup);
  [slots[1], slots[partner]] = [slots[partner], slots[1]];
  setTeamSlots(setup, slots);
}

function balancePanel() {
  const row = (action, title, detail, label) => {
    const plan = matchingPlan(action);
    if (!plan) return '';
    const balanced = action === 'balance-teams' && plan.ready && teamPartner() === 1;
    return `<div class="balance-action">
      <div><b>${title}</b><small class="muted" aria-live="polite">${balanced ? t('These teams are already the closest match.') : detail}</small></div>
      <button data-act="${action}" ${plan.ready && !balanced ? '' : 'disabled'}>${label}</button>
    </div>`;
  };
  const rows = row('balance-teams', t('Balance teams'), t('Swap players to make the teams as even as possible.'), t('Arrange')) +
    row('match-bots', t('Match bot levels'), t('Set bot levels once, then adjust them with + or -.'), t('Match'));
  return rows ? `<div class="details-panel balance-panel">${rows}</div>` : '';
}

// Only addition, explicit matching and a finished setup drill set levels.
// Ordinary redraws, player edits and team changes never overwrite them.
export function matchBotLevels(added = null) {
  const doubles = teamSetup(setup);
  const ids = doubles ? teamSlots(setup) : seats();
  // Project vacant doubles slots as future bots so adding opponents one at
  // a time mirrors the same pair as filling the team in one go.
  const targets = botTargets(ids.map(id => id == null || isBotId(id) ? { bot: true } : assessmentFor(id)), doubles);
  ids.forEach((id, i) => {
    if (id == null || (added && !added.includes(id))) return;
    const level = targets[i] ?? (added ? 5 : null);
    if (level == null) return;
    if (id === BOT) setup.bot = level;
    else if (isBotSeat(id)) stepBotSeat(id, level - botSeatInfo(id).level);
  });
}

// Which darts each player is throwing: a line for each one playing who has more than one set
// (with one set, or none, there is nothing to choose). Then the way to the players' cards in
// the settings, where names and darts are changed.
function dartsRows() {
  return `${setup.players.filter(id => setsOf(id).length > 1).map(id => `<div class="opt"><span>${t("{name}'s darts", { name: esc(nameOf(id)) })}</span>
    <div class="row">${setsOf(id).map(d => `<button class="chip ${dartsFor(id) === d.id ? 'on' : ''}" data-usedarts="${id}" data-set="${esc(d.id)}">${
      esc(d.name)}${d.grams != null ? ` <span class="muted">${grams(d.grams)}</span>` : ''}</button>`).join('')}</div></div>`).join('')}
    <p class="muted small"><button class="link" data-act="manageplayers">${t('Edit players and darts')}</button></p>`;
}
// An option that is a number rather than one of a few choices: − and + either side of it.
// When `zero` is set (e.g. 'Unlimited'), the middle is an editable number field so any figure can be typed.
function stepper(o) {
  const v = setup.opts[o.key], by = o.step ?? 1;
  const zeroLbl = o.zero ? t(o.zero) : '';
  const mid = o.zero
    ? `<input class="opt-num" type="number" inputmode="numeric" min="${o.min}" max="${o.max}" placeholder="${esc(zeroLbl)}" value="${v || ''}" data-optnum="${o.key}" aria-label="${esc(t(o.label))}">`
    : `<b>${v}</b>`;
  return `<div class="choices stepper"><button data-opt="${o.key}" data-step="${-by}" aria-label="${esc(t('Fewer'))}" ${v <= o.min ? 'disabled' : ''}>−</button>
    ${mid}<button data-opt="${o.key}" data-step="${by}" aria-label="${esc(t('More'))}" ${v >= o.max ? 'disabled' : ''}>+</button></div>`;
}
// Only the chosen game's own options go into a match, not ones left over from another game.
export const startOpts = () => Object.fromEntries(gameById(setup.gameId).options.map(o => [o.key, !visibleOption(o) ? o.default : setup.opts[o.key]]));
function resumeSummary(m) {
  const g = gameById(m.gameId);
  const title = m.gameId === 'x01' ? `${m.opts?.start ?? 501}` : (g ? t(g.name) : m.gameId);
  const sep = m.players.length === 2 ? ' v ' : ', ';
  return `${title} · ${m.players.join(sep)}`;
}
// The corner of the menu, the way an app shows its version number: every dart on record, and how many
// problem reports have been saved (with what share of the darts that is).
function showTotals() {
  const box = document.getElementById('totals');
  if (!box || screen !== 'home') return;
  const n = v => v.toLocaleString(localeFor());
  const { darts, reports } = totals ?? {};
  box.textContent = totals ? `${tp(darts, '{n} dart thrown', '{n} darts thrown', { n: n(darts) })} · ${tp(reports, '{n} report', '{n} reports', { n: n(reports) })}${
    darts ? ` (${pct(reports, darts)})` : ''}` : '';
}
let totalsAsked = 0;
export async function loadTotals() {
  const asked = ++totalsAsked;
  try {
    const t = await api('/totals', 'GET', undefined, 4000);
    if (asked !== totalsAsked) return;
    setTotals(t);
    store.set('totals', totals);
    showTotals();
  } catch { /* no server: the last figures stay */ }
}
