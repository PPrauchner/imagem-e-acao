/**
 * @file Builds what each recipient is allowed to see.
 *
 * Fields are picked one by one, never spread from the state, so a new secret stays on the
 * server until someone decides to send it.
 */
import { currentMoment } from '../game/state.js';

/**
 * @typedef {Object} View
 * @property {import('../game/state.js').Moment} moment - To be sent back with every action.
 * @property {string} matchPhase - One of MATCH_PHASES.
 * @property {{id: string, name: string}[]} players
 * @property {{id: string, playerIds: string[]}[]} teams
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
    teams: state.teams.map(({ id, playerIds }) => ({ id, playerIds })),
    me: players.find(({ id }) => id === playerId) ?? null,
  };
}
