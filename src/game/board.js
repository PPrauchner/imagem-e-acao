/** @file The Board: a track of Spaces from the start, at position 0, to the finish. */

/** How many Spaces the Board has. The last one is the finish. */
export const BOARD_SIZE = 20;

/**
 * Moves the Pawn of a Team. It stops at the finish: no exact number is needed.
 *
 * @param {import('./state.js').Team} team
 * @param {number} spaces
 * @returns {import('./state.js').Team}
 */
export function movePawn(team, spaces) {
  return { ...team, position: Math.min(team.position + spaces, BOARD_SIZE) };
}

/** @param {import('./state.js').Team} team @returns {boolean} */
export function hasFinished({ position }) {
  return position >= BOARD_SIZE;
}
