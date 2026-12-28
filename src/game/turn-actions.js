/** @file Rules of the Turn. */
import { CATEGORIES } from './categories.js';
import { rollDie } from './luck.js';
import { Refusal } from './refusal.js';
import { TURN_PHASES } from './state.js';

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {string[]} phases - The TURN_PHASES the action makes sense in.
 * @throws {Refusal} If someone else is acting or the Turn is in another phase.
 */
function requirePerformer({ turn }, { actor }, phases) {
  if (!phases.includes(turn.phase)) throw new Refusal('Isso não pode ser feito agora.');
  if (actor.playerId !== turn.performerId) {
    throw new Refusal('Só quem atua nesta vez pode fazer isso.');
  }
}

/**
 * Rolls for the Category and deals a Card of it to the Performer. After a finished Turn, it
 * opens the next one.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the Performer's time to roll, or there is no Deck.
 */
function rollCategory(state, action, { random, deck }) {
  requirePerformer(state, action, [TURN_PHASES.AWAITING_CATEGORY_ROLL]);
  if (deck === null) {
    throw new Refusal('O Baralho ainda não está ligado ao jogo, então não há Cartas.');
  }

  const category = CATEGORIES[rollDie(random) - 1].id;
  const { card, usedCards } = deck.drawCard(category, state.usedCards, random);
  return {
    ...state,
    turn: { ...state.turn, phase: TURN_PHASES.CARD_DEALT, category, card },
    usedCards,
  };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const turnActions = {
  'roll-category': { by: 'player', apply: rollCategory },
};
