/**
 * @file Visão: what each recipient is allowed to see of the state. Secrets
 * (such as the Carta before the result) are left out here, never just hidden
 * on the page.
 */

import { stampOf, startBlocker, BOARD_SPACES } from './game.js';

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
 * @property {{ phase: import('./game.js').MatchPhase, winnerId?: string }} match - `winnerId`: Equipe
 *   that reached the chegada.
 * @property {Player[]} players
 * @property {import('./game.js').Team[]} teams - With the Casa of each Peão (`position`).
 * @property {number} boardSpaces - Casas of the Tabuleiro; the chegada is this Casa.
 * @property {boolean} physicalDice - The rolls are made with a real die and their face told.
 * @property {Player | null} me - The recipient Jogador; `null` for the shared screen
 *   or for an identifier the server doesn't know.
 * @property {boolean} resumeChoice - The server opened with a saved Partida and the
 *   Anfitrião has yet to choose "Continuar" or "Começar do zero".
 * @property {string | null} notice - Warning for the Anfitrião, e.g. an unreadable saved file.
 * @property {{ name: string } | null} reclaimed - Jogador who last took the place back
 *   with "Sou eu", to be told on the shared screen.
 * @property {string | null} startBlocker - In setup, why the Partida can't start yet.
 * @property {TurnView | null} turn - Whose Turno it is; `null` in setup.
 * @property {import('./game.js').TurnResult | null} lastResult - Carta revealed after the
 *   result, until the next "Iniciar".
 */

/**
 * @typedef {Object} TurnView
 * @property {string} teamId - Equipe whose Turno it is.
 * @property {string} performerId - Its Atuante.
 * @property {string | null} category - Categoria rolled, for everybody.
 * @property {string | null} [card] - The Carta: present only in the Atuante's own view, before the result.
 * @property {boolean} cardSwapped - The Atuante already used the Turno's one swap of the Carta.
 * @property {number | null} durationMs - Full time of the Carta.
 * @property {number | null} remainingMs - Time left when the view was sent: counting while
 *   running, 0 once up, `null` before "Iniciar". Pages count down from it, never from their clock.
 */

const CARD_PHASES = new Set(['cardDealt', 'timerRunning', 'awaitingResult']);

/**
 * What the server knows besides the state of the Partida.
 *
 * @typedef {Object} ServerStatus
 * @property {boolean} resumeChoice
 * @property {string | null} notice
 * @property {number} [now] - The server's clock, to tell the time left.
 */

/**
 * Builds the view of one recipient.
 *
 * @param {GameState} state - The current state.
 * @param {string | null} playerId - Identifier of the recipient Jogador; `null` for the shared screen.
 * @param {ServerStatus} [status] - Whether a saved Partida awaits the choice, any notice, and the clock.
 * @returns {View} What that recipient sees.
 */
export function viewFor(state, playerId, { resumeChoice = false, notice = null, now = Date.now() } = {}) {
  return {
    stamp: stampOf(state),
    match: state.match,
    players: state.players,
    teams: state.teams,
    boardSpaces: BOARD_SPACES,
    physicalDice: Boolean(state.match.physicalDice),
    me: state.players.find((player) => player.id === playerId) ?? null,
    resumeChoice,
    notice,
    reclaimed: state.reclaimed ?? null,
    startBlocker: state.match.phase === 'setup' ? startBlocker(state) : null,
    turn: state.turn.teamId ? turnView(state.turn, playerId, now) : null,
    lastResult: state.lastResult ?? null,
  };
}

/**
 * @param {import('./game.js').Turn} turn - The Turno in the state.
 * @param {string | null} playerId - The recipient.
 * @param {number} now - The server's clock.
 * @returns {TurnView} What the recipient sees of the Turno; the Carta only if it is the Atuante.
 */
function turnView(turn, playerId, now) {
  const view = {
    teamId: turn.teamId,
    performerId: turn.performerId,
    category: turn.category ?? null,
    cardSwapped: Boolean(turn.cardSwapped),
    durationMs: turn.durationMs ?? null,
    remainingMs: turn.phase === 'timerRunning' ? Math.max(0, turn.endsAt - now)
      : turn.phase === 'awaitingResult' ? 0 : null,
  };
  if (playerId !== null && playerId === turn.performerId && CARD_PHASES.has(turn.phase)) view.card = turn.card;
  return view;
}
