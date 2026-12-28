/** @file Draws made with the luck received in the context. */

/**
 * @template T
 * @param {T[]} items
 * @param {() => number} random - Like Math.random.
 * @returns {T[]} A new list, with every order equally likely.
 */
export function shuffle(items, random) {
  const shuffled = [...items];
  for (let last = shuffled.length - 1; last > 0; last--) {
    const chosen = Math.floor(random() * (last + 1));
    [shuffled[last], shuffled[chosen]] = [shuffled[chosen], shuffled[last]];
  }
  return shuffled;
}

/**
 * @param {() => number} random - Like Math.random.
 * @returns {number} From 1 to 6, all equally likely.
 */
export function rollDie(random) {
  return Math.floor(random() * 6) + 1;
}
