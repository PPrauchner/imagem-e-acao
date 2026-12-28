/**
 * @file Visão: what each recipient is allowed to see of the state. Secrets
 * (such as the Carta before the result) are left out here, never just hidden
 * on the page.
 */

import { stampOf, startBlocker } from './game.js';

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
 * @property {boolean} resumeChoice - The server opened with a saved Partida and the
 *   Anfitrião has yet to choose "Continuar" or "Começar do zero".
 * @property {string | null} notice - Warning for the Anfitrião, e.g. an unreadable saved file.
 * @property {{ name: string } | null} reclaimed - Jogador who last took the place back
 *   with "Sou eu", to be told on the shared screen.
 * @property {string | null} startBlocker - In setup, why the Partida can't start yet.
 * @property {TurnView | null} turn - Whose Turno it is; `null` in setup.
 */

/**
 * @typedef {Object} TurnView
 * @property {string} teamId - Equipe whose Turno it is.
 * @property {string} performerId - Its Atuante.
 */

/**
 * What the server knows besides the state of the Partida.
 *
 * @typedef {Object} ServerStatus
 * @property {boolean} resumeChoice
 * @property {string | null} notice
 */

/**
 * Builds the view of one recipient.
 *
 * @param {GameState} state - The current state.
 * @param {string | null} playerId - Identifier of the recipient Jogador; `null` for the shared screen.
 * @param {ServerStatus} [status] - Whether a saved Partida awaits the choice, and any notice.
 * @returns {View} What that recipient sees.
 */
export function viewFor(state, playerId, { resumeChoice = false, notice = null } = {}) {
  return {
    stamp: stampOf(state),
    match: state.match,
    players: state.players,
    teams: state.teams,
    me: state.players.find((player) => player.id === playerId) ?? null,
    resumeChoice,
    notice,
    reclaimed: state.reclaimed ?? null,
    startBlocker: state.match.phase === 'setup' ? startBlocker(state) : null,
    turn: state.turn.teamId ? { teamId: state.turn.teamId, performerId: state.turn.performerId } : null,
  };
}
