/** @file The Host marks who left, so that the rotation does not call them, and who came back. */
import { Refusal } from './refusal.js';
import { TURN_PHASES } from './state.js';
import { MIN_TEAM_SIZE, findNextCalled, findPerformer, listPresent } from './teams.js';

/**
 * @param {import('./state.js').GameState} state
 * @param {{playerId: unknown}} action
 * @returns {import('./state.js').GameState} The same one when the Player was already absent.
 * @throws {Refusal} If there is no such Player.
 */
function markAbsent(state, { playerId }) {
  requirePlayer(state, playerId);
  if (state.absentPlayerIds.includes(playerId)) return state;
  return callAgain({ ...state, absentPlayerIds: [...state.absentPlayerIds, playerId] });
}

/**
 * @param {import('./state.js').GameState} state
 * @param {{playerId: unknown}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If there is no such Player.
 */
function markPresent(state, { playerId }) {
  requirePlayer(state, playerId);
  const absentPlayerIds = state.absentPlayerIds.filter((id) => id !== playerId);
  return callAgain({ ...state, absentPlayerIds });
}

function requirePlayer({ players }, playerId) {
  if (!players.some(({ id }) => id === playerId)) {
    throw new Refusal('Esse Jogador não está no jogo.');
  }
}

/**
 * Calls someone else when who was called can no longer play, as long as the category die was
 * not rolled. Later than that, it is up to the Host to change the Performer or skip the Turn.
 *
 * @param {import('./state.js').GameState} state - After someone became absent or changed Teams.
 * @returns {import('./state.js').GameState}
 */
export function callAgain(state) {
  const { turn, teams } = state;
  if (![TURN_PHASES.AWAITING_CATEGORY_ROLL, TURN_PHASES.TURN_DONE].includes(turn.phase)) {
    return state;
  }
  const index = teams.findIndex(({ id }) => id === turn.teamId);
  const present = listPresent(state, teams[index]);
  const isPresent = present.includes(turn.performerId);
  // In "Todos jogam" every Team guesses, and the challenge stays with the Team that landed.
  if (turn.allPlay) {
    const performerId = isPresent ? turn.performerId : findPerformer(state, teams[index]);
    return { ...state, turn: { ...turn, performerId } };
  }
  if (isPresent && present.length >= MIN_TEAM_SIZE) return state;
  return { ...state, turn: { ...turn, ...findNextCalled(state, index) } };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const absenceActions = {
  'mark-absent': { by: 'host', apply: markAbsent },
  'mark-present': { by: 'host', apply: markPresent },
};
