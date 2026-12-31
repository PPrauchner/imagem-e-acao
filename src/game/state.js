/**
 * @file The state format: single source of truth of the whole game.
 *
 * The state is plain JSON, so it can be saved as is, and rules never mutate it: they
 * return a new one. It holds secrets (tokens and the Card), so it never leaves the
 * server; clients get a view of it (see `src/server/view.js`).
 */

import { DEFAULT_BOARD_SIZE } from './board.js';

/** Phases of the Match (Partida): preparação, em andamento e encerrada. */
export const MATCH_PHASES = Object.freeze({
  PREPARATION: 'preparation',
  IN_PROGRESS: 'in-progress',
  FINISHED: 'finished',
});

/** Phases of the Turn (Turno), in the order they happen. They only exist in progress. */
export const TURN_PHASES = Object.freeze({
  AWAITING_CATEGORY_ROLL: 'awaiting-category-roll',
  CARD_DEALT: 'card-dealt',
  TIME_RUNNING: 'time-running',
  AWAITING_RESULT: 'awaiting-result',
  AWAITING_MOVEMENT_ROLL: 'awaiting-movement-roll',
  TURN_DONE: 'turn-done',
});

/**
 * @typedef {Object} Player
 * @property {string} id - Public identifier, sent to everyone.
 * @property {string} name
 * @property {string} token - Secret identifier kept by the phone; proves who is acting.
 */

/**
 * @typedef {Object} Team
 * @property {string} id
 * @property {string} name - Unique; also the name of its color, for who cannot tell colors apart.
 * @property {string} color - Key the pages use to paint it.
 * @property {string} icon - Unique; marks its Pawn, where the name does not fit.
 * @property {string[]} playerIds - In the order they take the Performer role: who acts goes
 *   to the end when the Turn is done. Who is absent keeps the place, but is not called.
 * @property {number} position - Of its Pawn on the Board: 0 is the start, `boardSize` the finish.
 */

/**
 * @typedef {Object} Turn
 * @property {number} number - 0 before the first Turn. Only grows, even across Matches, so
 *   a late action never matches a newer Turn. A correction raises it too, so that buttons
 *   drawn before it no longer count.
 * @property {string | null} phase - One of TURN_PHASES; null when no Match is in progress.
 * @property {boolean} allPlay - Whether "Todos jogam" is being played: it goes through the same
 *   phases again, inside the Turn of the Team that landed on its Space.
 * @property {string | null} teamId - The Team whose Turn it is; null like `phase`. Once
 *   the Turn is done, this and `performerId` already say who is next.
 * @property {string | null} performerId - The Player who acts now; null like `phase`.
 * @property {string | null} category - Id of the Category rolled; null before the roll
 *   and once the result is marked.
 * @property {string | null} card - Secret: only the Performer may see it. Null like `category`.
 * @property {boolean} cardSwapped - Whether the Performer already swapped this Card, which can
 *   be done only once, even if the Host changes the Performer. False again once the
 *   result is marked, so "Todos jogam" has its own swap.
 * @property {number | null} endsAt - When the time is up, in milliseconds; null unless running.
 */

/**
 * The Cards already drawn: their texts by Category id, from the oldest draw to the latest.
 * A Category nothing was drawn from may be missing.
 *
 * @typedef {Record<string, string[]>} UsedCards
 */

/**
 * A Turn already marked, with its Card no longer secret.
 *
 * @typedef {Object} TurnResult
 * @property {string | null} teamId - Who got it right or wrong; in "Todos jogam", the Team that
 *   got it right first, or null when nobody did.
 * @property {string} category
 * @property {string} card
 * @property {boolean} correct
 * @property {number | null} movementRoll - Side of the movement die, from 1 to 6; null
 *   before the roll and when nobody got it right.
 * @property {import('./board.js').SpecialSpace | null} effect - The Special Space the Pawn
 *   stopped at with that roll, already applied; null when there was none.
 */

/**
 * How the game was right before the last result was marked, to mark it again with the right
 * value. The Cards used since then stay used, so they are not here.
 *
 * @typedef {Pick<GameState, 'match' | 'turn' | 'teams'> & {spentPerformerId?: string}} Correction
 *   `spentPerformerId` is only there after a Player changed Teams since the marking: `teams` then
 *   has who is in each Team now, and this Performer has already gone to the end of the order.
 */

/**
 * @typedef {Object} GameState
 * @property {{phase: string, winnerId: string | null}} match - `phase` is one of
 *   MATCH_PHASES; `winnerId` is the Team that won, null until then and after a
 *   Match that the Host ended.
 * @property {number} boardSize - How many Spaces the Board has: 20, 30 or 40. Does not change
 *   once the Match starts.
 * @property {boolean} physicalDice - Whether the dice are rolled on the table and their numbers
 *   told by the phones. Does not change once the Match starts.
 * @property {boolean} freeChoice - Whether each Player chooses their Team, instead of the
 *   draw. There is then one Team for every 2 Players, even if nobody is in it yet.
 * @property {Turn} turn
 * @property {TurnResult | null} lastResult - Shown until the time of the next Turn, or the
 *   rematch, starts.
 * @property {Correction | null} correction - Null when there is no result to correct: like
 *   `lastResult`, it goes away when the time of the next Turn or challenge, or the
 *   rematch, starts. A skipped Turn also ends it.
 * @property {Player[]} players - In order of arrival.
 * @property {Team[]} teams - In playing order. A Player in no Team only watches.
 * @property {string[]} absentPlayerIds - Who the Host marked as absent (ausente). Kept across
 *   Matches, until the Host undoes it.
 * @property {UsedCards} usedCards - Kept across Matches.
 * @property {number} nextPlayerNumber - Keeps Player ids unique after a removal.
 * @property {{number: number, name: string} | null} lastClaim - The last "Sou eu", to tell
 *   everyone; the number grows, so that a new one by the same Player is noticed.
 */

/**
 * The point of the game a button was drawn at. Every view carries it and every action sends
 * it back.
 *
 * @typedef {Object} Moment
 * @property {number} turn - The Turn number.
 * @property {string} phase - The Turn phase in progress; otherwise the Match phase.
 * @property {boolean} allPlay - Whether it is in "Todos jogam", which repeats phases of the Turn.
 */

/** @param {number} number @returns {Turn} What `turn` holds while no Match is in progress. */
export function createIdleTurn(number) {
  return {
    number,
    phase: null,
    allPlay: false,
    teamId: null,
    performerId: null,
    category: null,
    card: null,
    cardSwapped: false,
    endsAt: null,
  };
}

/** @returns {GameState} The state of a game nobody has joined yet. */
export function createInitialState() {
  return {
    match: { phase: MATCH_PHASES.PREPARATION, winnerId: null },
    boardSize: DEFAULT_BOARD_SIZE,
    physicalDice: false,
    freeChoice: false,
    turn: createIdleTurn(0),
    lastResult: null,
    correction: null,
    players: [],
    teams: [],
    absentPlayerIds: [],
    usedCards: {},
    nextPlayerNumber: 1,
    lastClaim: null,
  };
}

/** @param {GameState} state @returns {Moment} */
export function currentMoment(state) {
  const { number, phase, allPlay } = state.turn;
  return { turn: number, phase: phase ?? state.match.phase, allPlay };
}
