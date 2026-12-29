import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf } from '../src/game.js';
import { CATEGORIES } from '../src/deck.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`${category} 1`, `${category} 2`, `${category} 3`]]));

/** Luck that makes the Dado de categoria show "Objeto" and then always picks the first Carta left. */
const objeto = () => {
  const values = [1 / 6 + 0.01];
  return () => values.shift() ?? 0;
};

/** A started Partida whose Atuante p1 has just been dealt "Objeto 1". */
function dealt() {
  let state = createState();
  for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Davi'].entries()) {
    state = applyAction(state, { ...stampOf(state), type: 'join', playerId: `p${index + 1}`, name });
  }
  state = applyAction(state, { ...stampOf(state), type: 'drawTeams' }, { random: () => 0 });
  state = applyAction(state, { ...stampOf(state), type: 'start' }, { random: () => 0 });
  return act(state, 'rollCategory', { random: objeto() });
}

function act(state, type, context = {}, playerId = state.turn.performerId) {
  return applyAction(state, { ...stampOf(state), type, playerId }, { cards: CARDS, now: 0, random: () => 0, ...context });
}

test('the Atuante swaps the Carta for another of the same Categoria; both count as used', () => {
  const swapped = act(dealt(), 'swapCard');
  assert.equal(swapped.turn.phase, 'cardDealt', 'still waiting for "Iniciar"');
  assert.equal(swapped.turn.category, 'Objeto');
  assert.equal(swapped.turn.card, 'Objeto 2');
  assert.equal(swapped.turn.cardSwapped, true);
  assert.deepEqual(swapped.usedCards, { Objeto: ['Objeto 1', 'Objeto 2'] });
});

test('the swap exists only once per Turno, only before "Iniciar" and only for the Atuante', () => {
  const swapped = act(dealt(), 'swapCard');
  assert.equal(act(swapped, 'swapCard'), swapped, 'a second swap has no effect');
  const running = act(dealt(), 'startTimer');
  assert.equal(act(running, 'swapCard'), running, 'no swap once the time runs');
  const state = dealt();
  assert.equal(act(state, 'swapCard', {}, 'p2'), state, 'only the Atuante swaps');
});

test('the next Turno has its own swap', () => {
  const done = act(act(act(act(dealt(), 'swapCard'), 'startTimer'), 'markCorrect'), 'rollMovement');
  const next = act(done, 'rollCategory', { random: objeto() });
  assert.equal(next.turn.phase, 'cardDealt');
  assert.equal(act(next, 'swapCard').turn.cardSwapped, true);
  assert.notEqual(act(next, 'swapCard'), next);
});

test('the Carta swapped is never revealed: the result shows the one mimed', () => {
  const done = act(act(act(dealt(), 'swapCard'), 'startTimer'), 'markCorrect');
  assert.equal(done.lastResult.card, 'Objeto 2');
});
