/**
 * @file Visão: what each recipient is allowed to see of the state. Secrets
 * (such as the Carta before the result) are left out here, never just hidden
 * on the page.
 */

import { stampOf } from './game.js';

/**
 * @typedef {import('./game.js').GameState} GameState
 * @typedef {import('./game.js').Player} Player
 * @typedef {import('./game.js').Stamp} Stamp
 */

/**
 * The view sent to a recipient.
 *
 * @typedef {Object} View
 * @property {Stamp} stamp - Stamp every action drawn on this view must carry.
 * @property {{ phase: import('./game.js').MatchPhase }} match
 * @property {Player[]} players
 * @property {import('./game.js').Team[]} teams
 * @property {Player | null} me - The recipient Jogador; `null` for the shared screen
 *   or for an identifier the server doesn't know.
 */

/**
 * Builds the view of one recipient.
 *
 * @param {GameState} state - The current state.
 * @param {string | null} playerId - Identifier of the recipient Jogador; `null` for the shared screen.
 * @returns {View} What that recipient sees.
 */
export function viewFor(state, playerId) {
  return {
    stamp: stampOf(state),
    match: state.match,
    players: state.players,
    teams: state.teams,
    me: state.players.find((player) => player.id === playerId) ?? null,
  };
}
