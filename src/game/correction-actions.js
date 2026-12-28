/** @file The Host's correction of the last result. */
import { Refusal } from './refusal.js';
import { findTeamId, markResult, moveWinner } from './turn-actions.js';

/**
 * Goes back to right before the result was marked and marks the right one. What happened since
 * then is undone, except that a Card already dealt stays used and a movement die already
 * rolled keeps its number, unless it is what the Host corrects.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If there is no result to correct or the right one makes no sense.
 */
function correctResult(state, action) {
  const { correction, lastResult } = state;
  if (correction === null) throw new Refusal('Não há resultado para corrigir agora.');
  if (typeof action.correct !== 'boolean') throw new Refusal('Diga se foi acerto ou erro.');

  const before = {
    ...state,
    ...correction,
    turn: { ...correction.turn, number: state.turn.number + 1 },
  };
  if (!action.correct) return markResult(before, null);

  const { allPlay, teamId } = before.turn;
  const marked = markResult(before, allPlay ? findTeamId(before, action.teamId) : teamId);
  const movementRoll = findMovementRoll(lastResult.movementRoll, action.movementRoll);
  return movementRoll === null ? marked : moveWinner(marked, movementRoll);
}

/**
 * @param {number | null} rolled - Null when the die was not rolled yet.
 * @param {unknown} sent - What the shared screen sent as the right number, if anything.
 * @returns {number | null}
 * @throws {Refusal}
 */
function findMovementRoll(rolled, sent) {
  if (sent === undefined) return rolled;
  if (rolled === null) throw new Refusal('O Dado de movimento ainda não foi lançado.');
  if (![1, 2, 3, 4, 5, 6].includes(sent)) throw new Refusal('O dado vai de 1 a 6.');
  return sent;
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const correctionActions = {
  'correct-result': { by: 'host', apply: correctResult },
};
