/** @file The Host keeps the Turn going when its Performer cannot. */
import { Refusal } from './refusal.js';
import { TURN_PHASES } from './state.js';
import { listPresent } from './teams.js';

/** Phases in which the Performer has not seen a Card yet. */
const BEFORE_CARD = [TURN_PHASES.AWAITING_CATEGORY_ROLL, TURN_PHASES.TURN_DONE];
const WITH_CARD = [TURN_PHASES.CARD_DEALT, TURN_PHASES.TIME_RUNNING];

/**
 * Gives the Performer role to someone else in the Team, who is then the one to spend a turn.
 * A Card already seen is discarded for another of the same Category, which waits for "Iniciar"
 * with the time full. That is not the Performer's own swap: used or not, it stays as it was.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the time is already up or that Player cannot take the role.
 */
function swapPerformer(state, { playerId }, { random, deck }) {
  const { turn } = state;
  if (![...BEFORE_CARD, ...WITH_CARD].includes(turn.phase)) {
    throw new Refusal('Só dá para trocar quem atua até o fim do tempo.');
  }
  if (playerId === turn.performerId) throw new Refusal('Esse Jogador já é quem atua.');
  const team = state.teams.find(({ id }) => id === turn.teamId);
  if (!listPresent(state, team).includes(playerId)) {
    throw new Refusal('Escolha outro Jogador presente da Equipe da vez.');
  }

  const swapped = { ...turn, performerId: playerId };
  if (BEFORE_CARD.includes(turn.phase)) return { ...state, turn: swapped };
  const { card, usedCards } = deck.drawCard(turn.category, state.usedCards, random);
  return {
    ...state,
    turn: { ...swapped, phase: TURN_PHASES.CARD_DEALT, card, endsAt: null },
    usedCards,
  };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const turnControlActions = {
  'swap-performer': { by: 'host', apply: swapPerformer },
};
