/** @file The Deck (Baralho): reads `cartas.md` and draws Cards without repeating them. */
import { readFileSync } from 'node:fs';

import { CATEGORIES } from './game/categories.js';

/** `## X: Name`, where X is the letter printed on the Card. */
const CATEGORY_TITLE = /^##\s*[^:]+:\s*(.+?)\s*$/;

/**
 * @param {string} markdown - Contents of `cartas.md`: titles followed by Cards separated by commas.
 * @returns {Map<string, string[]>} The Cards of each title, by the name in it.
 */
function parseCards(markdown) {
  const cardsByName = new Map();
  let cards = null;
  for (const line of markdown.split(/\r?\n/)) {
    const title = line.match(CATEGORY_TITLE);
    if (title) {
      cards = [];
      cardsByName.set(title[1], cards);
    } else if (cards) {
      cards.push(...line.split(',').map((text) => text.trim()).filter(Boolean));
    }
  }
  return cardsByName;
}

/**
 * @param {string} markdown - Contents of `cartas.md`.
 * @returns {import('./game/game.js').Deck}
 * @throws {Error} If one of the six Categories is missing or empty, saying which.
 */
export function createDeck(markdown) {
  const cardsByName = parseCards(markdown);
  const cardsById = new Map();
  for (const { id, name } of CATEGORIES) {
    const cards = cardsByName.get(name);
    if (!cards) throw new Error(`Categoria ausente em cartas.md: ${name}`);
    if (cards.length === 0) throw new Error(`Categoria vazia em cartas.md: ${name}`);
    cardsById.set(id, cards);
  }

  return {
    drawCard(category, usedCards, random) {
      const cards = cardsById.get(category);
      let used = usedCards[category] ?? [];
      let available = cards.filter((card) => !used.includes(card));
      if (available.length === 0) {
        used = used.slice(-1);
        available = cards.filter((card) => !used.includes(card));
        // The file is edited by hand: a Category with a single Card can only repeat it.
        if (available.length === 0) [used, available] = [[], cards];
      }
      const card = available[Math.floor(random() * available.length)];
      return { card, usedCards: { ...usedCards, [category]: [...used, card] } };
    },
  };
}

/**
 * @param {string | URL} file - Where `cartas.md` is.
 * @returns {import('./game/game.js').Deck}
 * @throws {Error} If it cannot be read, or as in `createDeck`.
 */
export function loadDeck(file) {
  return createDeck(readFileSync(file, 'utf8'));
}
