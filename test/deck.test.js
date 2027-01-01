/** @file The Baralho: reading `cartas.md` and drawing its Cards. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createDeck } from '../src/deck.js';
import { CATEGORIES } from '../src/game/categories.js';

const CARDS_FILE = new URL('../cartas.md', import.meta.url);

/** Draws in a row, keeping the used Cards from one draw to the next. */
function drawMany(deck, category, count, usedCards = {}, random = Math.random) {
  const drawn = [];
  for (let index = 0; index < count; index++) {
    const result = deck.drawCard(category, usedCards, random);
    drawn.push(result.card);
    usedCards = result.usedCards;
  }
  return { drawn, usedCards };
}

test('the 210 Cards of cartas.md come out, 35 per Category, none repeated', () => {
  const deck = createDeck(readFileSync(CARDS_FILE, 'utf8'));
  const all = CATEGORIES.flatMap(({ id }) => drawMany(deck, id, 35).drawn.map((card) => `${id}: ${card}`));
  assert.equal(new Set(all).size, 210);
  assert.ok(all.includes('object: Guarda-chuva'));
  assert.ok(all.includes('action: Tirar selfie'));
});

const CURRENT_CARDS = readFileSync(CARDS_FILE, 'utf8');

for (const { name } of CATEGORIES) {
  const title = new RegExp(`## .: ${name}`);

  test(`without the Category ${name}, the error says which one is missing`, () => {
    const markdown = CURRENT_CARDS.replace(title, '## X: Outra');
    assert.throws(() => createDeck(markdown), { message: `Categoria ausente em cartas.md: ${name}` });
  });

  test(`with the Category ${name} empty, the error says which one it is`, () => {
    const markdown = CURRENT_CARDS.replace(new RegExp(`(${title.source}\\s+)[^\\n]+`), '$1 , ');
    assert.throws(() => createDeck(markdown), { message: `Categoria vazia em cartas.md: ${name}` });
  });
}

test('once the Category runs out, all come back except the last one drawn', () => {
  const deck = createDeck(CURRENT_CARDS);
  const first = drawMany(deck, 'mix', 35);
  const next = drawMany(deck, 'mix', 34, first.usedCards);
  const last = first.drawn.at(-1);
  assert.deepEqual(new Set([last, ...next.drawn]), new Set(first.drawn));
});

test('a Category with a single Card repeats it, instead of running out', () => {
  const deck = createDeck(CURRENT_CARDS.replace(/(## O: Objeto\s+)[^\n]+/, '$1Tesoura'));
  assert.deepEqual(drawMany(deck, 'object', 3).drawn, ['Tesoura', 'Tesoura', 'Tesoura']);
});

test('the luck from outside picks among the Cards not used yet', () => {
  const deck = createDeck(CURRENT_CARDS);
  assert.deepEqual(drawMany(deck, 'object', 2, {}, () => 0).drawn, ['Guarda-chuva', 'Tesoura']);
});

test('the used Cards can be saved as JSON, by Category and text, and go on from there', () => {
  const deck = createDeck(CURRENT_CARDS);
  const before = Object.freeze({ object: Object.freeze(['Tesoura']) });
  const firstHalf = drawMany(deck, 'mix', 20, before);
  const restored = JSON.parse(JSON.stringify(firstHalf.usedCards));
  assert.deepEqual(restored, { object: ['Tesoura'], mix: firstHalf.drawn });

  const secondHalf = drawMany(deck, 'mix', 15, restored);
  assert.equal(new Set([...firstHalf.drawn, ...secondHalf.drawn]).size, 35);
});
