/** @file Rules of the Turn. */
import { findBoard, hasFinished, movePawn } from './board.js';
import { CATEGORIES } from './categories.js';
import { findRolledSide } from './physical-dice.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES, TURN_PHASES, createIdleTurn } from './state.js';
import { findNextCalled, findPerformer } from './teams.js';

/**
 * @typedef {Object} TurnDurations - In milliseconds.
 * @property {number} standard
 * @property {number} hard - For the Category Difícil.
 */

/** @type {TurnDurations} */
export const TURN_DURATIONS = Object.freeze({ standard: 60_000, hard: 90_000 });

/** When there is a result to mark. */
const MARKING_PHASES = [TURN_PHASES.TIME_RUNNING, TURN_PHASES.AWAITING_RESULT];

/**
 * @param {import('./state.js').GameState} state
 * @param {string[]} phases - The TURN_PHASES the action makes sense in.
 * @throws {Refusal} If the Turn is in another phase.
 */
function requirePhase({ turn }, phases) {
  if (!phases.includes(turn.phase)) throw new Refusal('Isso não pode ser feito agora.');
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {string[]} phases - The TURN_PHASES the action makes sense in.
 * @throws {Refusal} If someone else is acting or the Turn is in another phase.
 */
function requirePerformer(state, { actor }, phases) {
  const { turn } = state;
  requirePhase(state, phases);
  if (actor.playerId !== turn.performerId) {
    throw new Refusal('Só quem atua nesta vez pode fazer isso.');
  }
}

/**
 * Rolls for the Category and deals a Card of it to the Performer. After a finished Turn, it
 * opens the next one.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer's time to roll, there is no Deck, or the number
 *   of the Dado físico is missing.
 */
function rollCategory(state, action, { random, deck }) {
  requirePerformer(state, action, [TURN_PHASES.AWAITING_CATEGORY_ROLL, TURN_PHASES.TURN_DONE]);
  if (deck === null) {
    throw new Refusal('O Baralho ainda não está ligado ao jogo, então não há Cartas.');
  }

  const category = CATEGORIES[findRolledSide(state, action, random) - 1].id;
  const { turn } = state;
  const number = turn.phase === TURN_PHASES.TURN_DONE ? turn.number + 1 : turn.number;
  const { card, usedCards } = deck.drawCard(category, state.usedCards, random);
  return {
    ...state,
    turn: { ...turn, number, phase: TURN_PHASES.CARD_DEALT, category, card },
    usedCards,
  };
}

/**
 * Swaps a Card the Performer cannot mime for another of the same Category. The one given back
 * stays used and is never revealed.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with a Card in hand, or it was already swapped.
 */
function swapCard(state, action, { random, deck }) {
  requirePerformer(state, action, [TURN_PHASES.CARD_DEALT]);
  const { turn } = state;
  if (turn.cardSwapped) throw new Refusal('A Carta já foi trocada nesta vez.');
  const { card, usedCards } = deck.drawCard(turn.category, state.usedCards, random);
  return { ...state, turn: { ...turn, card, cardSwapped: true }, usedCards };
}

/**
 * Starts the time. The previous result leaves the screen and can no longer be corrected.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with a Card in hand.
 */
function startTime(state, action, { now, turnDurations }) {
  requirePerformer(state, action, [TURN_PHASES.CARD_DEALT]);
  const duration = state.turn.category === 'hard' ? turnDurations.hard : turnDurations.standard;
  return {
    ...state,
    turn: { ...state.turn, phase: TURN_PHASES.TIME_RUNNING, endsAt: now + duration },
    lastResult: null,
    correction: null,
  };
}

/**
 * The time is up, but nothing is marked yet: a guess made at the last instant still counts.
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 */
function endTime(state) {
  return { ...state, turn: { ...state.turn, phase: TURN_PHASES.AWAITING_RESULT, endsAt: null } };
}

/**
 * The Turn goes on until the Team that got it right rolls the movement die. In "Todos jogam"
 * the action says which Team was the first one.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with the time running or up, or if the Team is
 *   missing in "Todos jogam".
 */
function markCorrect(state, action) {
  requirePerformer(state, action, MARKING_PHASES);
  return markFirstTime(state, findCorrectTeamId(state, action));
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with the time up.
 */
function markWrong(state, action) {
  requirePerformer(state, action, [TURN_PHASES.AWAITING_RESULT]);
  return markFirstTime(state, null);
}

/**
 * The same mark as the Performer's, from the notebook. Whichever comes first counts: it
 * changes the phase, so the other one arrives stale.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the time has not started, or if the Team is missing in "Todos jogam".
 */
function markCorrectAsHost(state, action) {
  requirePhase(state, MARKING_PHASES);
  return markFirstTime(state, findCorrectTeamId(state, action));
}

/**
 * Unlike the Performer, the Host may also do it with the time running, after a foul.
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the time has not started.
 */
function markWrongAsHost(state) {
  requirePhase(state, MARKING_PHASES);
  return markFirstTime(state, null);
}

/** Only in "Todos jogam" does the action say which Team it was. */
function findCorrectTeamId(state, action) {
  const { allPlay, teamId } = state.turn;
  return allPlay ? findTeamId(state, action.teamId) : teamId;
}

/** Marks the result and keeps what a correction needs to mark it again. */
function markFirstTime(state, correctTeamId) {
  const { match, turn, teams } = state;
  return { ...markResult(state, correctTeamId), correction: { match, turn, teams } };
}

/**
 * Checks the Team someone sent as the first to get it right in "Todos jogam".
 *
 * @param {import('./state.js').GameState} state
 * @param {unknown} sentId
 * @returns {string}
 * @throws {Refusal} If there is no such Team.
 */
export function findTeamId({ teams }, sentId) {
  const team = teams.find(({ id }) => id === sentId);
  if (!team) throw new Refusal('Diga qual Equipe acertou primeiro.');
  return team.id;
}

/**
 * Marks the result, after which the Card is no longer secret. Who got it right has the
 * movement die to roll; otherwise the Turn is done.
 *
 * @param {import('./state.js').GameState} state
 * @param {string | null} correctTeamId - Null when nobody got it right.
 * @returns {import('./state.js').GameState}
 */
export function markResult(state, correctTeamId) {
  const { allPlay, category, card } = state.turn;
  const correct = correctTeamId !== null;
  // In "Todos jogam" nobody got it wrong: every Team was guessing.
  const teamId = correct || allPlay ? correctTeamId : state.turn.teamId;
  const marked = {
    ...state,
    turn: {
      ...clearCard(state.turn),
      phase: TURN_PHASES.AWAITING_MOVEMENT_ROLL,
    },
    lastResult: { teamId, category, card, correct, movementRoll: null, effect: null },
  };
  return correct ? marked : finishTurn(marked);
}

/** @param {import('./state.js').Turn} turn @returns {import('./state.js').Turn} Without a Card. */
export function clearCard(turn) {
  return { ...turn, category: null, card: null, cardSwapped: false, endsAt: null };
}

/**
 * The first roll counts: by the next one, the phase is already another.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not time to roll, the Player is not in the Team that advances, or
 *   the number of the Dado físico is missing.
 */
function rollMovement(state, action, { random }) {
  if (state.turn.phase !== TURN_PHASES.AWAITING_MOVEMENT_ROLL) {
    throw new Refusal('O Dado de movimento só é lançado depois de um acerto.');
  }
  const { teamId } = state.lastResult;
  const mover = state.teams.find(({ id }) => id === teamId);
  if (!mover.playerIds.includes(action.actor.playerId)) {
    throw new Refusal('Só a Equipe que acertou lança o Dado de movimento.');
  }

  return moveWinner(state, findRolledSide(state, action, random));
}

/**
 * Moves the Pawn of the Team that got it right, with the effect of the Space it stops at, and
 * ends the Match at once if it reaches the finish.
 *
 * @param {import('./state.js').GameState} state - Waiting for the movement roll.
 * @param {number} movementRoll
 * @returns {import('./state.js').GameState}
 */
export function moveWinner(state, movementRoll) {
  const { allPlay } = state.turn;
  const { teamId } = state.lastResult;
  const mover = state.teams.find(({ id }) => id === teamId);
  const { team: moved, effect: landedOn } = movePawn(
    mover,
    movementRoll,
    findBoard(state.boardSize),
  );
  // In "Todos jogam", its own kind of Space does nothing: one challenge never opens another.
  const effect = allPlay && landedOn?.type === 'all-play' ? null : landedOn;
  const advanced = {
    ...state,
    teams: state.teams.map((team) => (team.id === teamId ? moved : team)),
    lastResult: { ...state.lastResult, movementRoll, effect },
  };
  return effect?.type === 'all-play' ? openAllPlay(advanced) : finishTurn(advanced);
}

/**
 * Starts "Todos jogam" at once, with the next Performer of the Team that landed on it. One
 * Player present is enough, since every Team can guess.
 */
function openAllPlay(state) {
  const { teamId } = state.turn;
  const teams = rotatePerformer(state);
  return {
    ...state,
    teams,
    turn: {
      ...state.turn,
      phase: TURN_PHASES.AWAITING_CATEGORY_ROLL,
      allPlay: true,
      performerId: findPerformer(state, teams.find(({ id }) => id === teamId)),
    },
  };
}

/**
 * Either the Match is over or it already shows who is next.
 *
 * @param {import('./state.js').GameState} state - With no Card in the Turn.
 * @returns {import('./state.js').GameState}
 */
export function finishTurn(state) {
  const { teamId, number } = state.turn;
  const teams = rotatePerformer(state);
  const winner = teams.find((team) => hasFinished(team, state.boardSize));
  if (winner) {
    return {
      ...state,
      teams,
      match: { ...state.match, phase: MATCH_PHASES.FINISHED, winnerId: winner.id },
      turn: createIdleTurn(number),
    };
  }

  const nextIndex = teams.findIndex(({ id }) => id === teamId) + 1;
  return {
    ...state,
    teams,
    turn: {
      ...state.turn,
      phase: TURN_PHASES.TURN_DONE,
      allPlay: false,
      ...findNextCalled({ ...state, teams }, nextIndex),
    },
  };
}

/**
 * Who acted goes to the end of the order of their Team. They may not be the first in it: those
 * ahead of them, absent or replaced, keep their place. Nothing changes when a correction
 * started from an order in which they had already gone to the end.
 */
function rotatePerformer({ teams, turn: { teamId, performerId }, correction }) {
  if (correction?.spentPerformerId === performerId) return teams;
  return teams.map((team) => {
    if (team.id !== teamId) return team;
    const others = team.playerIds.filter((id) => id !== performerId);
    return { ...team, playerIds: [...others, performerId] };
  });
}

/** An "Acertaram!" tapped as the time ran out: the guess was made in time. */
function wasTappedAsTimeRanOut(drawnPhase, currentPhase) {
  return drawnPhase === TURN_PHASES.TIME_RUNNING && currentPhase === TURN_PHASES.AWAITING_RESULT;
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const turnActions = {
  'roll-category': { by: 'player', apply: rollCategory },
  'swap-card': { by: 'player', apply: swapCard },
  'start-time': { by: 'player', apply: startTime },
  'end-time': { by: 'clock', apply: endTime },
  'mark-correct': { by: 'player', apply: markCorrect, acceptsLate: wasTappedAsTimeRanOut },
  'mark-wrong': { by: 'player', apply: markWrong },
  'host-mark-correct': {
    by: 'host',
    apply: markCorrectAsHost,
    acceptsLate: wasTappedAsTimeRanOut,
  },
  'host-mark-wrong': { by: 'host', apply: markWrongAsHost },
  'roll-movement': { by: 'player', apply: rollMovement },
};
