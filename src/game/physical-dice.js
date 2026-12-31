/** @file The Dado físico: rolls made with a real die on the table and told to the game. */
import { rollDie } from './luck.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES } from './state.js';

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started or the choice makes no sense.
 */
function setPhysicalDice(state, { enabled }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('O Dado físico só pode ser ligado ou desligado antes do início.');
  }
  if (typeof enabled !== 'boolean') throw new Refusal('Diga se o Dado físico fica ligado.');
  return { ...state, physicalDice: enabled };
}

/**
 * Rolls either die of the game. With the Dado físico off, a number sent by the phone is
 * ignored: only luck decides.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action - With the `side` that came out on the table.
 * @param {() => number} random - Like Math.random.
 * @returns {number} From 1 to 6.
 * @throws {Refusal} If the Dado físico is on and the number is not one of its sides.
 */
export function findRolledSide({ physicalDice }, { side }, random) {
  if (!physicalDice) return rollDie(random);
  if (![1, 2, 3, 4, 5, 6].includes(side)) {
    throw new Refusal('Diga o número que saiu no dado, de 1 a 6.');
  }
  return side;
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const physicalDiceActions = {
  'set-physical-dice': { by: 'host', apply: setPhysicalDice },
};
