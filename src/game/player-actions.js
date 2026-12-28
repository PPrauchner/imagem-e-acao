/** @file Rules about who is in the game. */
import { Refusal } from './refusal.js';

/** Fits the shared screen in large type. The join form repeats it as `maxlength`. */
const MAX_NAME_LENGTH = 20;

/**
 * @param {unknown} name - Whatever the phone sent.
 * @returns {string} The name without extra spaces.
 * @throws {Refusal} If it is empty or too long.
 */
function cleanName(name) {
  const clean = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
  if (clean === '') throw new Refusal('Digite seu nome.');
  if (clean.length > MAX_NAME_LENGTH) {
    throw new Refusal(`Use um nome de até ${MAX_NAME_LENGTH} letras.`);
  }
  return clean;
}

/**
 * A guest becomes a Player.
 *
 * @param {import('./state.js').GameState} state
 * @param {{name: unknown, token: string}} action - The token is issued by the server.
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the name is not valid.
 */
function join(state, { name, token }) {
  const player = { id: `p${state.nextPlayerNumber}`, name: cleanName(name), token };
  return {
    ...state,
    players: [...state.players, player],
    nextPlayerNumber: state.nextPlayerNumber + 1,
  };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const playerActions = {
  join: { by: 'guest', apply: join },
};
