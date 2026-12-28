/** @file The six Categories of the Cards. */

/**
 * @typedef {Object} Category
 * @property {string} id - Used by the state, by the views and to ask the Deck for a Card.
 * @property {string} name - Shown to people; the same as in the titles of `cartas.md`.
 */

/** @type {readonly Category[]} In the order of the die: the first is side 1. */
export const CATEGORIES = Object.freeze([
  { id: 'person-or-animal', name: 'Pessoa ou animal' },
  { id: 'object', name: 'Objeto' },
  { id: 'action', name: 'Ação' },
  { id: 'hard', name: 'Difícil' },
  { id: 'leisure', name: 'Lazer' },
  { id: 'mix', name: 'Mix' },
]);
