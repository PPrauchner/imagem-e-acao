/**
 * @file Builds what each recipient is allowed to see.
 *
 * Fields are picked one by one, never spread from the state, so a new secret stays on the
 * server until someone decides to send it.
 */
import { findStartObstacle } from '../game/match-actions.js';
import { MATCH_PHASES, currentMoment } from '../game/state.js';

/**
 * @typedef {Object} View
 * @property {import('../game/state.js').Moment} moment - To be sent back with every action.
 * @property {string} matchPhase - One of MATCH_PHASES.
 * @property {{id: string, name: string}[]} players
 * @property {{id: string, name: string, color: string, playerIds: string[]}[]} teams - In
 *   playing order once the Match starts.
 * @property {string | null} startObstacle - What is missing for the Match to start, as text;
 *   null when it can start or already has.
 * @property {{teamId: string, performerId: string} | null} turn - Whose turn it is; null when
 *   no Match is in progress.
 * @property {{id: string, name: string} | null} me - The recipient; null on the shared
 *   screen and on a phone that has not joined.
 */

/**
 * @param {import('../game/state.js').GameState} state
 * @param {string | null} playerId - The recipient, or null for anyone who is not a Player.
 * @returns {View}
 */
export function buildView(state, playerId) {
  const players = state.players.map(({ id, name }) => ({ id, name }));
  return {
    moment: currentMoment(state),
    matchPhase: state.match.phase,
    players,
    teams: state.teams.map(({ id, name, color, playerIds }) => ({ id, name, color, playerIds })),
    startObstacle: state.match.phase === MATCH_PHASES.PREPARATION ? findStartObstacle(state) : null,
    turn: state.turn.phase && { teamId: state.turn.teamId, performerId: state.turn.performerId },
    me: players.find(({ id }) => id === playerId) ?? null,
  };
}
