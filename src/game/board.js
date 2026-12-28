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

/**
 * @param {number} size
 * @param {Record<EffectType, number[]>} spacesByType
 * @returns {Board} With the Special Spaces in the order the Pawns meet them.
 */
function createBoard(size, spacesByType) {
  const specialSpaces = Object.entries(spacesByType)
    .flatMap(([type, spaces]) => spaces.map((space) => ({ type, space })))
    .sort((one, other) => one.space - other.space);
  return Object.freeze({ size, specialSpaces: Object.freeze(specialSpaces) });
}

/** The Boards the Host can choose from. */
const BOARDS = [
  createBoard(20, { 'advance-2': [4, 12], 'go-back-2': [8, 17], 'all-play': [6, 14] }),
  createBoard(30, {
    'advance-2': [4, 13, 22],
    'go-back-2': [8, 18, 27],
    'all-play': [6, 15, 24],
  }),
  createBoard(40, {
    'advance-2': [4, 13, 22, 31],
    'go-back-2': [8, 18, 27, 37],
    'all-play': [6, 15, 24, 34],
  }),
];

export const DEFAULT_BOARD_SIZE = 20;

/** @param {unknown} size @returns {Board | null} Null when there is no Board of that size. */
export function findBoard(size) {
  return BOARDS.find((board) => board.size === size) ?? null;
}

/**
 * Moves the Pawn of a Team. It stops at the finish: no exact number is needed. The effect of
 * the Space it stops at is applied once: where the effect takes it, no other one opens. It
 * never goes back past the start.
 *
 * @param {import('./state.js').Team} team
 * @param {number} spaces
 * @param {Board} board
 * @returns {{team: import('./state.js').Team, effect: SpecialSpace | null}} `effect` is the
 *   Special Space the Pawn stopped at before the effect took it to its position.
 */
export function movePawn(team, spaces, board) {
  const limit = (position) => Math.min(Math.max(position, 0), board.size);
  const landing = limit(team.position + spaces);
  const effect = board.specialSpaces.find(({ space }) => space === landing) ?? null;
  const position = effect ? limit(landing + EFFECT_MOVES[effect.type]) : landing;
  return { team: { ...team, position }, effect };
}

/** @param {import('./state.js').Team} team @param {number} boardSize @returns {boolean} */
export function hasFinished({ position }, boardSize) {
  return position >= boardSize;
}
