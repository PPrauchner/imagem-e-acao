/** @file Rules of the Turn. */
import { hasFinished, movePawn } from './board.js';
import { CATEGORIES } from './categories.js';
import { rollDie } from './luck.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES, TURN_PHASES, createIdleTurn } from './state.js';

/**
 * @typedef {Object} TurnDurations - In milliseconds.
 * @property {number} standard
 * @property {number} hard - For the Category Difícil.
 */

/** @type {TurnDurations} */
export const TURN_DURATIONS = Object.freeze({ standard: 60_000, hard: 90_000 });

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {string[]} phases - The TURN_PHASES the action makes sense in.
 * @throws {Refusal} If someone else is acting or the Turn is in another phase.
 */
function requirePerformer({ turn }, { actor }, phases) {
  if (!phases.includes(turn.phase)) throw new Refusal('Isso não pode ser feito agora.');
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
 * @throws {Refusal} If it is not the Performer's time to roll, or there is no Deck.
 */
function rollCategory(state, action, { random, deck }) {
  requirePerformer(state, action, [TURN_PHASES.AWAITING_CATEGORY_ROLL, TURN_PHASES.TURN_DONE]);
  if (deck === null) {
    throw new Refusal('O Baralho ainda não está ligado ao jogo, então não há Cartas.');
  }

  const category = CATEGORIES[rollDie(random) - 1].id;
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
 * Starts the time. The previous result leaves the screen.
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
 * The Turn goes on until the Team rolls the movement die.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with the time running or up.
 */
function markCorrect(state, action) {
  requirePerformer(state, action, [TURN_PHASES.TIME_RUNNING, TURN_PHASES.AWAITING_RESULT]);
  const marked = revealCard(state, true);
  return { ...marked, turn: { ...marked.turn, phase: TURN_PHASES.AWAITING_MOVEMENT_ROLL } };
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer with the time up.
 */
function markWrong(state, action) {
  requirePerformer(state, action, [TURN_PHASES.AWAITING_RESULT]);
  return finishTurn(revealCard(state, false));
}

/** Marks the result, after which the Card is no longer secret. */
function revealCard(state, correct) {
  const { teamId, category, card } = state.turn;
  return {
    ...state,
    turn: { ...state.turn, category: null, card: null, endsAt: null },
    lastResult: { teamId, category, card, correct, movementRoll: null, effect: null },
  };
}

/**
 * Moves the Pawn, with the effect of the Space it stops at, and ends the Match at once if it
 * reaches the finish. The first roll counts: by the next one, the phase is already another.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not time to roll or the Player is not in the Team that advances.
 */
function rollMovement(state, action, { random }) {
  const { teamId, phase } = state.turn;
  if (phase !== TURN_PHASES.AWAITING_MOVEMENT_ROLL) {
    throw new Refusal('O Dado de movimento só é lançado depois de um acerto.');
  }
  const mover = state.teams.find(({ id }) => id === teamId);
  if (!mover.playerIds.includes(action.actor.playerId)) {
    throw new Refusal('Só a Equipe que acertou lança o Dado de movimento.');
  }

  const movementRoll = rollDie(random);
  const { team: moved, effect } = movePawn(mover, movementRoll);
  return finishTurn({
    ...state,
    teams: state.teams.map((team) => (team.id === teamId ? moved : team)),
    lastResult: { ...state.lastResult, movementRoll, effect },
  });
}

/** Either the Match is over or it already shows who is next. */
function finishTurn(state) {
  const { teamId, number } = state.turn;
  const teams = state.teams.map((team) => (team.id === teamId ? rotatePerformer(team) : team));
  const winner = teams.find(hasFinished);
  if (winner) {
    return {
      ...state,
      teams,
      match: { ...state.match, phase: MATCH_PHASES.FINISHED, winnerId: winner.id },
      turn: createIdleTurn(number),
    };
  }

  const next = teams[(teams.findIndex(({ id }) => id === teamId) + 1) % teams.length];
  return {
    ...state,
    teams,
    turn: {
      ...state.turn,
      phase: TURN_PHASES.TURN_DONE,
      teamId: next.id,
      performerId: next.playerIds[0],
    },
  };
}

function rotatePerformer(team) {
  const [performerId, ...others] = team.playerIds;
  return { ...team, playerIds: [...others, performerId] };
}

/** An "Acertaram!" tapped as the time ran out: the guess was made in time. */
function wasTappedAsTimeRanOut(drawnPhase, currentPhase) {
  return drawnPhase === TURN_PHASES.TIME_RUNNING && currentPhase === TURN_PHASES.AWAITING_RESULT;
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const turnActions = {
  'roll-category': { by: 'player', apply: rollCategory },
  'start-time': { by: 'player', apply: startTime },
  'end-time': { by: 'clock', apply: endTime },
  'mark-correct': { by: 'player', apply: markCorrect, acceptsLate: wasTappedAsTimeRanOut },
  'mark-wrong': { by: 'player', apply: markWrong },
  'roll-movement': { by: 'player', apply: rollMovement },
};
