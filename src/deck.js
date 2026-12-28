/**
 * @file Baralho: reads the Cards file and draws Cards without repeating them.
 */

import { readFileSync } from 'node:fs';

/** The six Categories, in Category die order (face 1 to 6). */
export const CATEGORIES = ['Pessoa ou animal', 'Objeto', 'Ação', 'Difícil', 'Lazer', 'Mix'];

const HEADING = /^##\s*[^:]+:\s*(.+?)\s*$/;

/**
 * Cards already out, per Category name, in the order they came out.
 * Plain JSON, so it can be saved to disk and restored.
 *
 * @typedef {Record<string, string[]>} UsedCards
 */

/**
 * Luck coming from outside: returns a number in [0, 1), like `Math.random`.
 *
 * @typedef {() => number} Random
 */

/**
 * Parses the Cards file: `## X: Name` headings followed by comma-separated Cards.
 *
 * @param {string} markdown - Contents of `cartas.md`.
 * @returns {Record<string, string[]>} Cards per Category name.
 * @throws {Error} If one of the six Categories is missing or empty, naming it.
 */
export function parseCards(markdown) {
  const cards = {};
  let current = null;
  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(HEADING);
    if (heading) {
      current = heading[1];
      cards[current] = [];
    } else if (current) {
      const texts = line.split(',').map((text) => text.trim()).filter(Boolean);
      cards[current].push(...texts);
    }
  }
  for (const category of CATEGORIES) {
    if (!cards[category]) throw new Error(`Categoria ausente em cartas.md: ${category}`);
    if (cards[category].length === 0) throw new Error(`Categoria vazia em cartas.md: ${category}`);
  }
  return cards;
}

/**
 * Reads and validates the Cards file.
 *
 * @param {string} filePath - Path to `cartas.md`.
 * @returns {Record<string, string[]>} Cards per Category name.
 * @throws {Error} If one of the six Categories is missing or empty, naming it.
 */
export function loadCards(filePath) {
  return parseCards(readFileSync(filePath, 'utf8'));
}

/**
 * Draws a Card of the Category among those not yet out. Every Card drawn counts as
 * used, even if later swapped or discarded. Once the Category runs out, all its Cards
 * come back except the one just out.
 *
 * @param {Record<string, string[]>} cards - Cards per Category name.
 * @param {UsedCards} used - Cards already out.
 * @param {string} category - Category name.
 * @param {Random} random - Luck coming from outside.
 * @returns {{ card: string, used: UsedCards }} The Card and the new used Cards.
 */
export function drawCard(cards, used, category, random) {
  let out = used[category] ?? [];
  let available = cards[category].filter((card) => !out.includes(card));
  if (available.length === 0) {
    // Category ran out: all come back, except the one just out, so it never repeats twice in a row.
    out = out.slice(-1);
    available = cards[category].filter((card) => !out.includes(card));
  }
  const card = available[Math.floor(random() * available.length)];
  return { card, used: { ...used, [category]: [...out, card] } };
}
