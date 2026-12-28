/** @file The Board: a track of Spaces from the start, at position 0, to the finish. */

/**
 * How many Spaces each effect moves the Pawn. "Todos jogam" (`all-play`) leaves it there: what
 * it opens is up to the rules of the Turn.
 */
const EFFECT_MOVES = Object.freeze({ 'advance-2': 2, 'go-back-2': -2, 'all-play': 0 });

/** @typedef {keyof typeof EFFECT_MOVES} EffectType */

/**
 * A Space with an effect on the Team whose Pawn stops there (Casa especial).
 *
 * @typedef {Object} SpecialSpace
 * @property {EffectType} type
 * @property {number} space - Its position on the Board.
 */

/**
 * @typedef {Object} Board
 * @property {number} size - How many Spaces it has. The last one is the finish.
 * @property {readonly SpecialSpace[]} specialSpaces
 */

/** @type {Board} */
export const BOARD = Object.freeze({
  size: 20,
  specialSpaces: Object.freeze([
    { type: 'advance-2', space: 4 },
    { type: 'all-play', space: 6 },
    { type: 'go-back-2', space: 8 },
    { type: 'advance-2', space: 12 },
    { type: 'all-play', space: 14 },
    { type: 'go-back-2', space: 17 },
  ]),
});

/**
 * Moves the Pawn of a Team. It stops at the finish: no exact number is needed. The effect of
 * the Space it stops at is applied once: where the effect takes it, no other one opens. It
 * never goes back past the start.
 *
 * @param {import('./state.js').Team} team
 * @param {number} spaces
 * @param {Board} [board]
 * @returns {{team: import('./state.js').Team, effect: SpecialSpace | null}} `effect` is the
 *   Special Space the Pawn stopped at before the effect took it to its position.
 */
export function movePawn(team, spaces, board = BOARD) {
  const limit = (position) => Math.min(Math.max(position, 0), board.size);
  const landing = limit(team.position + spaces);
  const effect = board.specialSpaces.find(({ space }) => space === landing) ?? null;
  const position = effect ? limit(landing + EFFECT_MOVES[effect.type]) : landing;
  return { team: { ...team, position }, effect };
}

/** @param {import('./state.js').Team} team @returns {boolean} */
export function hasFinished({ position }) {
  return position >= BOARD.size;
}
