/** @file The code people type to enter a Room. */

/**
 * Without the letters taken for others (I and L, O and Q, U and V) and without the remaining
 * vowels, so that no code spells a word.
 */
const LETTERS = 'BCDFGHJKMNPRSTWXYZ';

const CODE_LENGTH = 4;

const CODE = new RegExp(`^[${LETTERS}]{${CODE_LENGTH}}$`);

/** @returns {string} A new code, which may already be in use. */
export function drawRoomCode() {
  // The remainder favors some letters a little, which does not matter here: the code is no secret.
  const numbers = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(numbers, (number) => LETTERS[number % LETTERS.length]).join('');
}

/** @param {string} text @returns {boolean} Whether a Room could have this code. */
export function isRoomCode(text) {
  return CODE.test(text);
}
