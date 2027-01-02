/**
 * @file Builds what each recipient is allowed to see.
 *
 * Fields are picked one by one, never spread from the state, so a new secret stays on the
 * server until someone decides to send it.
 */
import { findBoard } from '../game/board.js';
import { CATEGORIES } from '../game/categories.js';
import { findStartObstacle } from '../game/match-actions.js';
import { MATCH_PHASES, currentMoment } from '../game/state.js';

/**
 * @typedef {Object} View
 * @property {import('../game/state.js').Moment} moment - To be sent back with every action.
 * @property {string} matchPhase - One of MATCH_PHASES.
 * @property {string | null} winnerId - The Team that won the Match; null until then.
 * @property {number} boardSize - How many Spaces the Board has; the last one is the finish.
 * @property {boolean} freeChoice - Whether each Player chooses their Team, instead of the draw.
 * @property {boolean} physicalDice - Whether each roll takes the number of a die on the table.
 * @property {readonly import('../game/board.js').SpecialSpace[]} specialSpaces
 * @property {{id: string, name: string}[]} players
 * @property {{number: number, name: string} | null} lastClaim - Who last took their place
 *   back with "Sou eu"; the number grows at each one.
 * @property {import('../game/state.js').Team[]} teams - In playing order once the Match
 *   starts.
 * @property {string[]} absentPlayerIds - Who the Host marked as absent.
 * @property {string | null} startObstacle - What is missing for the Match to start, as text;
 *   null when it can start or already has.
 * @property {TurnView | null} turn - Whose turn it is; null when no Match is in progress.
 * @property {ResultView | null} lastResult - The last finished Turn, with its Card revealed;
 *   null before the first one and since the time of a new Turn starts.
 * @property {{allPlay: boolean} | null} correction - Filled in while the Host can correct
 *   `lastResult`; `allPlay` says whether it was marked in "Todos jogam".
 * @property {boolean} resumeChoice - Whether the server opened with a saved game and the Host
 *   has yet to choose between "Continuar" and "Começar do zero".
 * @property {string | null} notice - Warning for the Host about the saved file, as text.
 * @property {number | null} expiresIn - Milliseconds left, when the view was sent, for the Room
 *   to be erased if nobody uses it; null on the server of the local network.
 * @property {{id: string, name: string} | null} me - The recipient; null on the shared
 *   screen and on a phone that has not joined.
 */

/** @typedef {import('../game/categories.js').Category} Category */

/**
 * @typedef {Object} TurnView
 * @property {string} teamId - Once the Turn is done, this and `performerId` are the next ones.
 * @property {string} performerId
 * @property {Category | null} category - Null before the roll.
 * @property {string | null} card - Only ever filled in for the Performer.
 * @property {boolean} cardSwapped - Whether the Performer already used the swap of this Card.
 * @property {number | null} remaining - Milliseconds left when the view was sent; null
 *   unless the time is running.
 */

/**
 * @typedef {Object} ResultView
 * @property {string | null} teamId - Null when it was "Todos jogam" and nobody got it right.
 * @property {Category} category
 * @property {string} card
 * @property {boolean} correct
 * @property {number | null} movementRoll - Null before the roll and after a wrong result.
 * @property {import('../game/board.js').SpecialSpace | null} effect - The Special Space the Pawn
 *   stopped at, already applied to its position; null when there was none.
 */

/**
 * @param {import('../game/state.js').GameState} state
 * @param {string | null} playerId - The recipient, or null for anyone who is not a Player.
 * @param {number} now - Current time in milliseconds.
 * @param {Pick<View, 'resumeChoice' | 'notice' | 'expiresIn'>} server - What is not in the game:
 *   how the server opened and until when it keeps the Room.
 * @returns {View}
 */
export function buildView(state, playerId, now, { resumeChoice, notice, expiresIn }) {
  const players = state.players.map(({ id, name }) => ({ id, name }));
  return {
    moment: currentMoment(state),
    matchPhase: state.match.phase,
    winnerId: state.match.winnerId,
    boardSize: state.boardSize,
    freeChoice: state.freeChoice,
    physicalDice: state.physicalDice,
    specialSpaces: findBoard(state.boardSize).specialSpaces,
    players,
    lastClaim: state.lastClaim && { number: state.lastClaim.number, name: state.lastClaim.name },
    teams: state.teams.map(viewTeam),
    absentPlayerIds: state.absentPlayerIds,
    startObstacle: state.match.phase === MATCH_PHASES.PREPARATION ? findStartObstacle(state) : null,
    turn: state.turn.phase && viewTurn(state.turn, playerId, now),
    lastResult: state.lastResult && viewResult(state.lastResult),
    correction: state.correction && { allPlay: state.correction.turn.allPlay },
    resumeChoice,
    notice,
    expiresIn,
    me: players.find(({ id }) => id === playerId) ?? null,
  };
}

function viewTeam({ id, name, color, icon, playerIds, position }) {
  return { id, name, color, icon, playerIds, position };
}

function viewTurn({ teamId, performerId, category, card, cardSwapped, endsAt }, playerId, now) {
  return {
    teamId,
    performerId,
    category: findCategory(category),
    card: playerId === performerId ? card : null,
    cardSwapped,
    remaining: endsAt && Math.max(0, endsAt - now),
  };
}

function viewResult({ teamId, category, card, correct, movementRoll, effect }) {
  return { teamId, category: findCategory(category), card, correct, movementRoll, effect };
}

function findCategory(categoryId) {
  return CATEGORIES.find(({ id }) => id === categoryId) ?? null;
}
