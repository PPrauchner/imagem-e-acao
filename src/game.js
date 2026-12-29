/**
 * @file Jogo: every rule of the Partida. Receives a state and an action and
 * returns the new state. Knows nothing of network, disk or clock: luck and time
 * come from outside, in the action or in the context.
 */

import { CATEGORIES, drawCard } from './deck.js';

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
 * @property {boolean} [absent] - Marked by the Anfitrião as gone: the rotation doesn't call
 *   the Jogador, who keeps the place in line for coming back.
 */

/**
 * @typedef {Object} Team
 * @property {string} id
 * @property {string} name - Name of its color, for whoever can't tell colors apart.
 * @property {string} color - CSS color the pages paint it with.
 * @property {string[]} playerIds - In the order they take the Atuante role.
 * @property {number} [position] - Casa of its Peão: 0 is the largada; set at the start.
 */

/**
 * The Turno: whose it is and how far it went. Turno 0 is the setup, with
 * nobody's Turno open.
 *
 * @typedef {Object} Turn
 * @property {number} number
 * @property {TurnPhase | null} phase
 * @property {string | null} [teamId] - Equipe whose Turno it is; once done, already the next one.
 * @property {string | null} [performerId] - Atuante of the Turno; once done, already the next one.
 * @property {string | null} [category] - Categoria rolled; `null` before the roll and once marked.
 * @property {string | null} [card] - Secret Carta: only the Atuante sees it before the result.
 * @property {boolean} [cardSwapped] - The Atuante already swapped the Carta in this Turno.
 * @property {number | null} [durationMs] - Full time of the Carta, fixed by the Categoria at the roll.
 * @property {number | null} [endsAt] - When the time is up, in milliseconds of the server's
 *   clock; set by "Iniciar", `null` unless running.
 */

/**
 * The last Turno marked, with its Carta no longer secret. Shown until the next "Iniciar".
 *
 * @typedef {Object} TurnResult
 * @property {string} teamId
 * @property {string} category
 * @property {string} card
 * @property {boolean} correct
 * @property {number} [roll] - Face of the Dado de movimento, once rolled after a correct result.
 */

/**
 * Full time of a Carta, in milliseconds.
 *
 * @typedef {Object} Durations
 * @property {number} standard
 * @property {number} hard - In the Categoria Difícil.
 */

/**
 * What comes from outside the Jogo.
 *
 * @typedef {Object} Context
 * @property {() => number} [random] - Number in [0, 1), like `Math.random`.
 * @property {number} [now] - The server's clock, in milliseconds.
 * @property {Record<string, string[]> | null} [cards] - The Baralho: Cartas per Categoria.
 * @property {Durations} [durations] - Full time of a Carta; `TURN_DURATIONS` by default.
 */

/** Full time of a Carta: 60 seconds, or 90 in Difícil. */
export const TURN_DURATIONS = Object.freeze({ standard: 60_000, hard: 90_000 });

const HARD_CATEGORY = 'Difícil';

/** Casas of the Tabuleiro: the Peão leaves position 0 and the chegada is this Casa. */
export const BOARD_SPACES = 20;

/**
 * The whole state of the Partida. Plain JSON, so it can be saved and restored.
 *
 * @typedef {Object} GameState
 * @property {{ phase: MatchPhase, physicalDice?: boolean, winnerId?: string }} match - `physicalDice`:
 *   the rolls are made with a real die on the table and their face told in the game; off by
 *   default. `winnerId` is the Equipe that reached the chegada, once the Partida ends that way.
 * @property {Turn} turn
 * @property {Player[]} players
 * @property {Team[]} teams - In playing order, drawn at the start.
 * @property {TurnResult | null} [lastResult] - Revealed on the shared screen until the next "Iniciar".
 * @property {import('./deck.js').UsedCards} [usedCards] - Cartas already out.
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
 * - `{ type: 'setPhysicalDice', enabled }` — the Anfitrião turns the Dado físico on or off, in setup.
 * - `{ type: 'drawTeams' }` — the Anfitrião draws the Equipes, in setup, as often as wanted.
 * - `{ type: 'start' }` — the Anfitrião starts the Partida, unless `startBlocker` tells why not.
 * - `{ type: 'rollCategory', playerId, face? }` — the Atuante rolls the Dado de categoria and gets
 *   a Carta; after a done Turno, it opens the next one.
 * - `{ type: 'swapCard', playerId }` — the Atuante swaps the Carta for another of the same
 *   Categoria, before "Iniciar" and once per Turno; the one swapped counts as used.
 * - `{ type: 'startTimer', playerId }` — "Iniciar": the time starts running.
 * - `{ type: 'timeUp' }` — the server says the time is up; never accepted from a page.
 * - `{ type: 'markCorrect', playerId }` — "Acertaram!" while running, or "Acertou" once up.
 *   One drawn while running that arrives just after the time is up still counts.
 * - `{ type: 'markWrong', playerId }` — "Errou", once the time is up.
 * - `{ type: 'rollMovement', playerId, face? }` — after a correct result, any Jogador of the Equipe
 *   that advances rolls the Dado de movimento; the first roll counts. Reaching the chegada
 *   ends the Partida at once.
 * - `{ type: 'hostMarkCorrect' }` — the Anfitrião marks "Acertaram!" / "Acertou" from the
 *   notebook, under the same rules as the Atuante.
 * - `{ type: 'hostMarkWrong' }` — the Anfitrião marks "Errou"; also while the time runs,
 *   to end the Turno as wrong after an infração.
 * - `{ type: 'markAbsent', playerId }` — the Anfitrião marks a Jogador as absent, during the
 *   Partida. If the Turno called is not open yet, its Atuante or Equipe is called again.
 * - `{ type: 'markPresent', playerId }` — the Anfitrião undoes the absence.
 * - `{ type: 'swapPerformer', playerId }` — the Anfitrião passes the Atuante role to another
 *   Jogador present of the Equipe, until the time is up. A Carta already seen is discarded
 *   for another of the same Categoria, with full time, waiting for "Iniciar".
 * - `{ type: 'skipTurn' }` — the Anfitrião skips the Turno, in any phase: nothing is marked
 *   and the Atuante spends the vez. A Turno called but not opened yet is skipped too.
 * With the Dado físico on, both rolls carry the `face` that came out on the table, an
 * integer from 1 to 6; any other value, or none, has no effect. With it off, luck decides
 * and a `face` is ignored.
 * Whoever marks first wins: the mark ends the Turno, so the other one arrives with a
 * stale stamp and has no effect.
 *
 * @typedef {Stamp & ({ type: 'join' | 'claim' | 'rename', playerId: string, name: string }
 *   | { type: 'remove' | 'markAbsent' | 'markPresent' | 'swapPerformer' | 'rollCategory' | 'rollMovement' | 'swapCard' | 'startTimer' | 'markCorrect' | 'markWrong', playerId: string }
 *   | { type: 'setPhysicalDice', enabled: boolean }
 *   | { type: 'end' | 'restart' | 'drawTeams' | 'start' | 'timeUp' | 'hostMarkCorrect' | 'hostMarkWrong'
 *   | 'skipTurn' })} Action
 */

/** Colors of the Equipes, each with its name, in the order they are given. */
const TEAM_COLORS = [
  { name: 'Vermelha', color: '#d62828' }, { name: 'Azul', color: '#1d4ed8' },
  { name: 'Verde', color: '#2a9d4b' }, { name: 'Amarela', color: '#e9b200' },
  { name: 'Roxa', color: '#7b2cbf' }, { name: 'Laranja', color: '#f77f00' },
  { name: 'Rosa', color: '#e5679c' }, { name: 'Marrom', color: '#8d5524' },
];

/**
 * Creates the state of a new Partida, in setup, with nobody registered.
 *
 * @returns {GameState} The initial state.
 */
export function createState() {
  return {
    match: { phase: 'setup', physicalDice: false }, turn: { number: 0, phase: null }, players: [], teams: [], reclaimed: null,
    lastResult: null, usedCards: {},
  };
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
 * @param {Context} [context] - Luck and anything else that comes from outside.
 * @returns {GameState} The new state, or the same state when the action has no effect.
 */
export function applyAction(state, action, context = {}) {
  const current = stampOf(state);
  const tappedJustBeforeTimeUp = ['markCorrect', 'hostMarkCorrect'].includes(action.type) && action.turn === current.turn
    && action.phase === 'timerRunning' && current.phase === 'awaitingResult';
  if (!tappedJustBeforeTimeUp && (action.turn !== current.turn || action.phase !== current.phase)) return state;
  if (action.type === 'join') return join(state, action);
  if (action.type === 'claim') return claim(state, action);
  if (action.type === 'rename') return rename(state, action);
  if (action.type === 'remove') return remove(state, action);
  if (action.type === 'end') return end(state);
  if (action.type === 'restart') return createState();
  if (action.type === 'drawTeams') return drawTeams(state, context);
  if (action.type === 'setPhysicalDice') return setPhysicalDice(state, action.enabled);
  if (action.type === 'start') return start(state, context);
  if (action.type === 'timeUp') return timeUp(state);
  if (state.match.phase !== 'playing') return state;
  if (action.type === 'hostMarkCorrect') return mark(state, true);
  if (action.type === 'hostMarkWrong') return endAsWrong(state);
  if (action.type === 'markAbsent') return setAbsent(state, action.playerId, true);
  if (action.type === 'markPresent') return setAbsent(state, action.playerId, false);
  if (action.type === 'swapPerformer') return swapPerformer(state, action.playerId, context);
  if (action.type === 'skipTurn') return skipTurn(state);
  if (action.type === 'rollMovement') return rollMovement(state, action, context);
  if (action.playerId !== state.turn.performerId) return state;
  if (action.type === 'rollCategory') return rollCategory(state, action, context);
  if (action.type === 'swapCard') return swapCard(state, context);
  if (action.type === 'startTimer') return startTimer(state, context);
  if (action.type === 'markCorrect') return mark(state, true);
  if (action.type === 'markWrong') return mark(state, false);
  return state;
}

/**
 * The face of a die: told by the phone with the Dado físico on, drawn by luck otherwise.
 *
 * @param {GameState} state - The current state.
 * @param {{ face?: unknown }} action - The roll, with the face told, if any.
 * @param {() => number} random - Luck.
 * @returns {number | null} The face, 1 to 6; `null` when the face told is not one.
 */
function dieFace(state, { face }, random) {
  if (!state.match.physicalDice) return Math.floor(random() * 6) + 1;
  return Number.isInteger(face) && face >= 1 && face <= 6 ? face : null;
}

/**
 * Rolls the Dado de categoria (face 1 to 6, in `CATEGORIES` order) and deals
 * the Atuante a Carta of it. After a done Turno, opens the next one.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The roll, with the face told when the Dado físico is on.
 * @param {Context} context - Luck, the Baralho and the durations.
 * @returns {GameState} The new state.
 */
function rollCategory(state, action, { random, cards, durations = TURN_DURATIONS }) {
  const { turn } = state;
  if (!cards || !['awaitingCategoryRoll', 'turnDone'].includes(turn.phase)) return state;
  const face = dieFace(state, action, random);
  if (face === null) return state;
  const category = CATEGORIES[face - 1];
  const { card, used } = drawCard(cards, state.usedCards ?? {}, category, random);
  return {
    ...state,
    usedCards: used,
    turn: {
      ...turn,
      number: turn.phase === 'turnDone' ? turn.number + 1 : turn.number,
      phase: 'cardDealt',
      category,
      card,
      durationMs: category === HARD_CATEGORY ? durations.hard : durations.standard,
      endsAt: null,
    },
  };
}

/**
 * The Atuante swaps a Carta that can't be mimed for another of the same
 * Categoria, before "Iniciar" and once per Turno. The Carta swapped counts as used.
 *
 * @param {GameState} state - The current state.
 * @param {Context} context - Luck and the Baralho.
 * @returns {GameState} The new state.
 */
function swapCard(state, { random, cards }) {
  const { turn } = state;
  if (!cards || turn.phase !== 'cardDealt' || turn.cardSwapped) return state;
  const { card, used } = drawCard(cards, state.usedCards ?? {}, turn.category, random);
  return { ...state, usedCards: used, turn: { ...turn, card, cardSwapped: true } };
}

/**
 * "Iniciar": the time runs from now. The previous Carta leaves the shared screen.
 *
 * @param {GameState} state - The current state.
 * @param {Context} context - The clock.
 * @returns {GameState} The new state.
 */
function startTimer(state, { now }) {
  if (state.turn.phase !== 'cardDealt') return state;
  return { ...state, lastResult: null, turn: { ...state.turn, phase: 'timerRunning', endsAt: now + state.turn.durationMs } };
}

/**
 * The time is up; nothing is marked yet, so a guess of the last instant still counts.
 *
 * @param {GameState} state - The current state.
 * @returns {GameState} The new state.
 */
function timeUp(state) {
  if (state.turn.phase !== 'timerRunning') return state;
  return { ...state, turn: { ...state.turn, phase: 'awaitingResult', endsAt: null } };
}

/**
 * Marks the result and reveals the Carta. Right, the Equipe waits for its Dado de
 * movimento; wrong, the Peão stays and the Turno is done, already showing the next
 * Equipe and Atuante.
 *
 * @param {GameState} state - The current state.
 * @param {boolean} correct - Whether the Equipe got it right.
 * @returns {GameState} The new state.
 */
function mark(state, correct) {
  const { turn } = state;
  if (turn.phase !== 'awaitingResult' && !(correct && turn.phase === 'timerRunning')) return state;
  const revealed = { ...state, lastResult: { teamId: turn.teamId, category: turn.category, card: turn.card, correct } };
  if (!correct) return passTurn(revealed);
  return { ...revealed, turn: { ...turn, phase: 'awaitingMovementRoll', card: null, endsAt: null } };
}

/**
 * Rolls the Dado de movimento for the Equipe that got it right: its Peão
 * advances the face shown. Reaching or passing the chegada ends the Partida at
 * once, without completing the round; otherwise the Turno is done.
 *
 * @param {GameState} state - The current state.
 * @param {Action} action - The roll: who rolls, any Jogador of the Equipe that advances, and
 *   the face told when the Dado físico is on.
 * @param {Context} context - Luck.
 * @returns {GameState} The new state.
 */
function rollMovement(state, action, { random }) {
  const { turn } = state;
  const team = state.teams.find(({ id }) => id === turn.teamId);
  if (turn.phase !== 'awaitingMovementRoll' || !team.playerIds.includes(action.playerId)) return state;
  const roll = dieFace(state, action, random);
  if (roll === null) return state;
  const position = (team.position ?? 0) + roll;
  const moved = {
    ...state,
    teams: state.teams.map((other) => (other === team ? { ...other, position } : other)),
    lastResult: { ...state.lastResult, roll },
  };
  if (position >= BOARD_SPACES) return { ...moved, match: { ...state.match, phase: 'finished', winnerId: team.id } };
  return passTurn(moved);
}

/**
 * The Anfitrião skips the Turno: nothing is marked, nobody scores and the
 * Atuante spends the vez. Skipping a Turno called but not opened yet gives a
 * new Turno number, so a repeated tap arrives stale.
 *
 * @param {GameState} state - The current state.
 * @returns {GameState} The new state.
 */
function skipTurn(state) {
  const done = state.turn.phase === 'turnDone';
  const skipped = passTurn(state);
  return done ? { ...skipped, turn: { ...skipped.turn, number: skipped.turn.number + 1 } } : skipped;
}

/**
 * Ends the Turno: the Atuante goes to the end of the Equipe's line and the
 * rotation already calls the next Equipe and Atuante.
 *
 * @param {GameState} state - The current state.
 * @returns {GameState} The state with the Turno done.
 */
function passTurn(state) {
  const { turn } = state;
  const teams = state.teams.map((team) => (team.id === turn.teamId
    ? { ...team, playerIds: [...team.playerIds.filter((id) => id !== turn.performerId), turn.performerId] }
    : team));
  const next = calledFrom({ ...state, teams }, teams.findIndex((team) => team.id === turn.teamId) + 1);
  return {
    ...state,
    teams,
    turn: {
      number: turn.number, phase: 'turnDone', ...next, category: null, card: null, durationMs: null, endsAt: null,
    },
  };
}

/**
 * Who the rotation calls, starting at the Equipe in position `index`: the first
 * Equipe with at least 2 Jogadores present, and its first Jogador present in line.
 * With no such Equipe, just the Equipe at `index` and its first in line.
 *
 * @param {GameState} state - The state, with the lines already updated.
 * @param {number} index - Position of the first Equipe to try; wraps around.
 * @returns {{ teamId: string, performerId: string }} The Equipe and Atuante called.
 */
function calledFrom(state, index) {
  const { teams } = state;
  const absent = new Set(state.players.filter((player) => player.absent).map((player) => player.id));
  for (let step = 0; step < teams.length; step += 1) {
    const team = teams[(index + step) % teams.length];
    const present = team.playerIds.filter((id) => !absent.has(id));
    if (present.length >= 2) return { teamId: team.id, performerId: present[0] };
  }
  const fallback = teams[index % teams.length];
  return { teamId: fallback.id, performerId: fallback.playerIds[0] };
}

/**
 * Passes the Atuante role to another Jogador present of the Equipe. The
 * substitute is the one who spends the vez when the Turno is marked. A Carta
 * already seen is discarded: another of the same Categoria comes, with full time.
 *
 * @param {GameState} state - The current state.
 * @param {string} playerId - The new Atuante.
 * @param {Context} context - Luck and the Baralho, for the new Carta.
 * @returns {GameState} The new state.
 */
function swapPerformer(state, playerId, { random, cards }) {
  const { turn } = state;
  const team = state.teams.find(({ id }) => id === turn.teamId);
  const player = state.players.find(({ id }) => id === playerId);
  if (['awaitingResult', 'awaitingMovementRoll'].includes(turn.phase) || playerId === turn.performerId || !team.playerIds.includes(playerId)
    || !player || player.absent) return state;
  if (!['cardDealt', 'timerRunning'].includes(turn.phase)) return { ...state, turn: { ...turn, performerId: playerId } };
  const { card, used } = drawCard(cards, state.usedCards ?? {}, turn.category, random);
  return { ...state, usedCards: used, turn: { ...turn, performerId: playerId, phase: 'cardDealt', card, endsAt: null } };
}

/**
 * Marks a Jogador as absent or present again. Before the Turno called opens, an
 * absence that leaves its Atuante or Equipe out calls the next one present.
 *
 * @param {GameState} state - The current state.
 * @param {string} playerId - The Jogador.
 * @param {boolean} absent - Absent, or present again.
 * @returns {GameState} The new state.
 */
function setAbsent(state, playerId, absent) {
  const player = state.players.find(({ id }) => id === playerId);
  if (!player || Boolean(player.absent) === absent) return state;
  const marked = { ...state, players: state.players.map((other) => (other === player ? { ...other, absent } : other)) };
  if (!absent || !['awaitingCategoryRoll', 'turnDone'].includes(state.turn.phase)) return marked;
  const called = calledFrom(marked, state.teams.findIndex((team) => team.id === state.turn.teamId));
  return { ...marked, turn: { ...marked.turn, ...called } };
}

/**
 * The Anfitrião's "Errou": once the time is up, or before it, after an infração.
 *
 * @param {GameState} state - The current state.
 * @returns {GameState} The new state.
 */
function endAsWrong(state) {
  if (state.turn.phase !== 'timerRunning') return mark(state, false);
  return mark({ ...state, turn: { ...state.turn, phase: 'awaitingResult' } }, false);
}

/**
 * Brings a Partida saved by a server that stopped back to a state that can go
 * on. With the time running, nobody knows how the mime went on meanwhile, so
 * the Turno goes back to the Carta dealt: same Carta, full time, waiting for "Iniciar".
 *
 * @param {GameState} state - The saved state.
 * @returns {GameState} The state to continue from.
 */
export function recoverAfterRestart(state) {
  if (state.turn.phase !== 'timerRunning') return state;
  return { ...state, turn: { ...state.turn, phase: 'cardDealt', endsAt: null } };
}

/**
 * Tells why the Partida can't start yet.
 *
 * @param {GameState} state - The state in setup.
 * @returns {string | null} The reason to show, or `null` when it can start.
 */
export function startBlocker(state) {
  if (state.teams.length < 2) return 'São precisas pelo menos 2 Equipes: sorteie as Equipes.';
  if (state.players.some((player) => player.teamId === null)) return 'Há Jogador em "Sem Equipe": sorteie de novo.';
  if (state.teams.some((team) => team.playerIds.length < 2)) return 'Há Equipe com um só Jogador: sorteie de novo.';
  return null;
}

/**
 * Turns the Dado físico on or off, in setup only.
 *
 * @param {GameState} state - The current state.
 * @param {unknown} enabled - Whether the rolls are made with a real die.
 * @returns {GameState} The new state.
 */
function setPhysicalDice(state, enabled) {
  if (state.match.phase !== 'setup' || typeof enabled !== 'boolean' || Boolean(state.match.physicalDice) === enabled) return state;
  return { ...state, match: { ...state.match, physicalDice: enabled } };
}

/**
 * Draws the Equipes among everybody registered: pairs, and a trio when the
 * number is odd. Replaces any previous draw.
 *
 * @param {GameState} state - The current state.
 * @param {Context} context - Luck.
 * @returns {GameState} The new state.
 */
function drawTeams(state, { random }) {
  if (state.match.phase !== 'setup' || state.players.length < 2) return state;
  const ids = shuffled(state.players.map((player) => player.id), random);
  const teams = [];
  for (let index = 0; index + 1 < ids.length; index += 2) {
    const { name, color } = TEAM_COLORS[teams.length % TEAM_COLORS.length];
    teams.push({ id: `t${teams.length + 1}`, name, color, playerIds: ids.slice(index, index + 2) });
  }
  if (ids.length % 2 === 1) teams.at(-1).playerIds.push(ids.at(-1));
  const teamOf = (playerId) => teams.find((team) => team.playerIds.includes(playerId)).id;
  return {
    ...state,
    teams,
    players: state.players.map((player) => ({ ...player, teamId: teamOf(player.id) })),
    reclaimed: null,
  };
}

/**
 * Starts the Partida in an order of Equipes drawn now, with the first Turno
 * waiting for the Dado de categoria of its Atuante.
 *
 * @param {GameState} state - The current state.
 * @param {Context} context - Luck.
 * @returns {GameState} The new state.
 */
function start(state, { random }) {
  if (state.match.phase !== 'setup' || startBlocker(state)) return state;
  const teams = shuffled(state.teams, random).map((team) => ({ ...team, position: 0 }));
  return {
    ...state,
    match: { ...state.match, phase: 'playing' },
    teams,
    turn: { number: 1, phase: 'awaitingCategoryRoll', teamId: teams[0].id, performerId: teams[0].playerIds[0] },
    reclaimed: null,
  };
}

/**
 * @template T
 * @param {T[]} items - What to shuffle; not changed.
 * @param {() => number} random - Luck; always 0 keeps the order.
 * @returns {T[]} The items in a drawn order.
 */
function shuffled(items, random) {
  const left = [...items];
  const result = [];
  while (left.length) result.push(left.splice(Math.floor(random() * left.length), 1)[0]);
  return result;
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
