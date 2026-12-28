import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadCards, parseCards, drawCard, CATEGORIES } from '../src/deck.js';

const currentPath = fileURLToPath(new URL('../cartas.md', import.meta.url));
const currentFile = readFileSync(currentPath, 'utf8');

test('reads the 210 current Cards, 35 per Category', () => {
  const cards = loadCards(currentPath);
  for (const category of CATEGORIES) {
    assert.equal(cards[category].length, 35, category);
  }
  assert.equal(cards['Objeto'][0], 'Guarda-chuva');
  assert.equal(cards['Ação'].at(-1), 'Tirar selfie');
});

test('a missing Category is an error that names it', () => {
  const withoutAction = currentFile.replace('## A: Ação', '## X: Outra');
  assert.throws(() => parseCards(withoutAction), /Ação/);
});

test('an empty Category is an error that names it', () => {
  const emptyLeisure = currentFile.replace(/(## L: Lazer\s+)[^\n]+/, '$1');
  assert.throws(() => parseCards(emptyLeisure), /Lazer/);
});

const cards = parseCards(currentFile);

test('the external luck picks the Card among those not yet out', () => {
  const first = drawCard(cards, {}, 'Objeto', () => 0);
  assert.equal(first.card, 'Guarda-chuva');
  const second = drawCard(cards, first.used, 'Objeto', () => 0);
  assert.equal(second.card, 'Tesoura');
});

function drawMany(count, used, random = Math.random) {
  const drawn = [];
  for (let index = 0; index < count; index += 1) {
    const result = drawCard(cards, used, 'Mix', random);
    drawn.push(result.card);
    used = result.used;
  }
  return { drawn, used };
}

test('no Card repeats until every Card of the Category is out', () => {
  const { drawn } = drawMany(35, {});
  assert.equal(new Set(drawn).size, 35);
});

test('once the Category runs out, all come back except the one just out', () => {
  const lastOfCycle = drawMany(35, {}, () => 0.999);
  const last = lastOfCycle.drawn.at(-1);
  const nextCycle = drawMany(35, lastOfCycle.used);
  assert.ok(!nextCycle.drawn.slice(0, 34).includes(last));
  assert.equal(new Set(nextCycle.drawn.slice(0, 34)).size, 34);
});

test('used Cards survive being saved as JSON, by Category and text', () => {
  const firstHalf = drawMany(20, { Objeto: ['Tesoura'] });
  const restored = JSON.parse(JSON.stringify(firstHalf.used));
  assert.deepEqual(restored.Objeto, ['Tesoura']);
  assert.deepEqual(restored.Mix, firstHalf.drawn);
  const secondHalf = drawMany(15, restored);
  assert.equal(new Set([...firstHalf.drawn, ...secondHalf.drawn]).size, 35);
});
