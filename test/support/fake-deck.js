/** @file A Deck for the tests: made-up Cards, in a fixed order. */

/** @type {import('../../src/game/game.js').Deck} */
export const fakeDeck = {
  drawCard(category, usedCards) {
    const used = usedCards[category] ?? [];
    const card = `secret-${category}-${used.length + 1}`;
    return { card, usedCards: { ...usedCards, [category]: [...used, card] } };
  },
};
