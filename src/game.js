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
 * @property {{ name: string } | null} [reclaimed] - Jogador who last took the place
 *   back with "Sou eu", for the shared screen; cleared by the next change in the list.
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
 *   issued by the server. Joining again with a known `playerId`, or with a name
 *   already in use, changes nothing.
 * - `{ type: 'claim', playerId, name }` — "Sou eu": the phone that lost its
 *   identifier takes back the place of the Jogador with that name, under the new
 *   `playerId` issued by the server; the previous phone's identifier stops working.
 * - `{ type: 'rename', playerId, name }` — a Jogador corrects the own name, in setup.
 * - `{ type: 'remove', playerId }` — the Anfitrião removes a registration, in setup.
 * - `{ type: 'end' }` — the Anfitrião ends the Partida, in any phase.
 * - `{ type: 'restart' }` — the Anfitrião starts from scratch: a new Partida in
 *   setup, with nobody registered.
 *
 * @typedef {Stamp & ({ type: 'join' | 'claim' | 'rename', playerId: string, name: string }
 *   | { type: 'remove', playerId: string } | { type: 'end' } | { type: 'restart' })} Action
 */

/**
 * Creates the state of a new Partida, in setup, with nobody registered.
 *
 * @returns {GameState} The initial state.
 */
export function createState() {
  return { match: { phase: 'setup' }, turn: { number: 0, phase: null }, players: [], teams: [], reclaimed: null };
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
  if (action.type === 'claim') return claim(state, action);
  if (action.type === 'rename') return rename(state, action);
  if (action.type === 'remove') return remove(state, action);
  if (action.type === 'end') return end(state);
  if (action.type === 'restart') return createState();
  return state;
}

/**
 * Tells whether a Jogador other than `exceptId` already uses the name, ignoring
 * case and surrounding spaces.
 *
 * @param {GameState} state - The current state.
 * @param {unknown} name - The name typed.
 * @param {string | null} [exceptId] - Jogador whose own name doesn't count.
 * @returns {boolean} Whether the name is taken.
 */
export function isNameInUse(state, name, exceptId = null) {
  return Boolean(playerNamed(state, name, exceptId));
}

/**
 * @param {GameState} state - The current state.
 * @param {unknown} name - The name typed.
 * @param {string | null} [exceptId] - Jogador left out of the search.
 * @returns {Player | undefined} The Jogador with that name, if any.
 */
function playerNamed(state, name, exceptId = null) {
  const key = normalized(name).toLowerCase();
  return state.players.find((player) => player.id !== exceptId && player.name.toLowerCase() === key);
}

/**
 * @param {unknown} name - The name typed.
 * @returns {string} The name without surrounding spaces; empty when missing.
 */
function normalized(name) {
  return String(name ?? '').trim();
}

/**
 * Registers a Jogador, unless the identifier is already known, the name is
 * blank or the name is in use.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The `join` action.
 * @returns {GameState} The new state.
 */
function join(state, { playerId, name }) {
  const trimmed = normalized(name);
  if (!trimmed || state.players.some((player) => player.id === playerId) || isNameInUse(state, trimmed)) return state;
  return { ...state, players: [...state.players, { id: playerId, name: trimmed, teamId: null }], reclaimed: null };
}

/**
 * "Sou eu": moves the Jogador with that name to the new identifier, in the
 * list and in the Equipe, so the previous identifier is no longer anybody.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The `claim` action.
 * @returns {GameState} The new state.
 */
function claim(state, { playerId, name }) {
  const owner = playerNamed(state, name);
  if (!owner || state.players.some((player) => player.id === playerId)) return state;
  const swap = (id) => (id === owner.id ? playerId : id);
  return {
    ...state,
    players: state.players.map((player) => (player === owner ? { ...player, id: playerId } : player)),
    teams: state.teams.map((team) => ({ ...team, playerIds: team.playerIds.map(swap) })),
    reclaimed: { name: owner.name },
  };
}

/**
 * Corrects the name of a Jogador, in setup only, to one nobody else uses.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The `rename` action.
 * @returns {GameState} The new state.
 */
function rename(state, { playerId, name }) {
  const trimmed = normalized(name);
  const player = state.players.find(({ id }) => id === playerId);
  if (state.match.phase !== 'setup' || !player || !trimmed || isNameInUse(state, trimmed, playerId)) return state;
  return {
    ...state,
    players: state.players.map((other) => (other === player ? { ...other, name: trimmed } : other)),
    reclaimed: null,
  };
}

/**
 * Removes a registration, in setup only, from the list and from its Equipe.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The `remove` action.
 * @returns {GameState} The new state.
 */
function remove(state, { playerId }) {
  if (state.match.phase !== 'setup' || !state.players.some(({ id }) => id === playerId)) return state;
  return {
    ...state,
    players: state.players.filter(({ id }) => id !== playerId),
    teams: state.teams.map((team) => ({ ...team, playerIds: team.playerIds.filter((id) => id !== playerId) })),
    reclaimed: null,
  };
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
