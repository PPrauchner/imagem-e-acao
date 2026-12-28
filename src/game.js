/**
 * @file Jogo: every rule of the Partida. Receives a state and an action and
 * returns the new state. Knows nothing of network, disk or clock: luck and time
 * come from outside, in the action or in the context.
 */

/**
 * Phases of the Partida.
 *
 * @typedef {'setup' | 'playing' | 'finished'} MatchPhase
 */

/**
 * Phases of the Turno, in order. `null` while no Turno is open (setup).
 *
 * @typedef {'awaitingCategoryRoll' | 'cardDealt' | 'timerRunning' | 'awaitingResult'
 *   | 'awaitingMovementRoll' | 'turnDone'} TurnPhase
 */

/**
 * @typedef {Object} Player
 * @property {string} id - Identifier issued by the server at registration.
 * @property {string} name
 * @property {string | null} teamId - Equipe of the Jogador; `null` while watching only.
 */

/**
 * @typedef {Object} Team
 * @property {string} id
 * @property {string[]} playerIds
 */

/**
 * The whole state of the Partida. Plain JSON, so it can be saved and restored.
 *
 * @typedef {Object} GameState
 * @property {{ phase: MatchPhase }} match
 * @property {{ number: number, phase: TurnPhase | null }} turn - Turno 0 is the setup.
 * @property {Player[]} players
 * @property {Team[]} teams
 */

/**
 * Where a button was drawn: the Turno number and the Turno phase of the state
 * the page had on screen. Every action carries it; one that doesn't match the
 * current state is late or repeated and has no effect.
 *
 * @typedef {Object} Stamp
 * @property {number} turn
 * @property {TurnPhase | null} phase
 */

/**
 * Actions accepted by the Jogo. Every one is a `Stamp` plus:
 * - `{ type: 'join', playerId, name }` — a Jogador registers; `playerId` is
 *   issued by the server. Joining again with a known `playerId` changes nothing.
 * - `{ type: 'end' }` — the Anfitrião ends the Partida, in any phase.
 * - `{ type: 'restart' }` — the Anfitrião starts from scratch: a new Partida in
 *   setup, with nobody registered.
 *
 * @typedef {Stamp & ({ type: 'join', playerId: string, name: string }
 *   | { type: 'end' } | { type: 'restart' })} Action
 */

/**
 * Creates the state of a new Partida, in setup, with nobody registered.
 *
 * @returns {GameState} The initial state.
 */
export function createState() {
  return { match: { phase: 'setup' }, turn: { number: 0, phase: null }, players: [], teams: [] };
}

/**
 * Tells where a button drawn on this state was drawn.
 *
 * @param {GameState} state - The state on screen.
 * @returns {Stamp} The stamp an action drawn on it must carry.
 */
export function stampOf(state) {
  return { turn: state.turn.number, phase: state.turn.phase };
}

/**
 * Applies an action to the state.
 *
 * @param {GameState} state - The current state; not changed.
 * @param {Action} action - The action, with the stamp it was drawn with.
 * @returns {GameState} The new state, or the same state when the action has no effect.
 */
export function applyAction(state, action) {
  const current = stampOf(state);
  if (action.turn !== current.turn || action.phase !== current.phase) return state;
  if (action.type === 'join') return join(state, action);
  if (action.type === 'end') return end(state);
  if (action.type === 'restart') return createState();
  return state;
}

/**
 * Registers a Jogador, unless the identifier is already known or the name is blank.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The `join` action.
 * @returns {GameState} The new state.
 */
function join(state, { playerId, name }) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed || state.players.some((player) => player.id === playerId)) return state;
  return { ...state, players: [...state.players, { id: playerId, name: trimmed, teamId: null }] };
}

/**
 * Ends the Partida where it stands, unless it has already ended.
 *
 * @param {GameState} state - The current state.
 * @returns {GameState} The new state.
 */
function end(state) {
  if (state.match.phase === 'finished') return state;
  return { ...state, match: { ...state.match, phase: 'finished' } };
}
