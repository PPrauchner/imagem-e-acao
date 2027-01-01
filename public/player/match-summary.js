/** @file Puts into words what the shared screen shows of the Match. */

/**
 * @param {number} position - 0 is the start and `boardSize` the finish.
 * @param {number} boardSize
 * @returns {string}
 */
export function describePosition(position, boardSize) {
  if (position === boardSize) return 'Chegada';
  const place = position === 0 ? 'Largada' : `Casa ${position}`;
  const left = boardSize - position;
  return `${place}, ${left === 1 ? 'falta 1 Casa' : `faltam ${left} Casas`}`;
}

/**
 * @param {import('../../src/server/view.js').View} view - Of a Match in progress.
 * @returns {import('../../src/game/categories.js').Category | null} Null before the roll.
 */
export function findTurnCategory({ moment, turn, lastResult }) {
  // Marking the result clears the Turn, which only ends after the movement die.
  return moment.phase === 'awaiting-movement-roll' ? lastResult.category : turn.category;
}
