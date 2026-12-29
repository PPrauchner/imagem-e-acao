import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf } from '../src/game.js';
import { CATEGORIES } from '../src/deck.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`${category} 1`]]));

/** Applies an action drawn on the given state, as a page would; luck always 0. */
function apply(state, action, context = {}) {
  return applyAction(state, { ...stampOf(state), ...action }, { random: () => 0, cards: CARDS, now: 0, ...context });
}

/** Four Jogadores in two Equipes, t1 (p1, p2) and t2 (p3, p4), still in setup. */
function setup() {
  let state = createState();
  for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Davi'].entries()) {
    state = apply(state, { type: 'join', playerId: `p${index + 1}`, name });
  }
  return apply(state, { type: 'drawTeams' });
}

/** A Partida started with the Dado físico on. */
function startedWithPhysicalDice() {
  return apply(apply(setup(), { type: 'setPhysicalDice', enabled: true }), { type: 'start' });
}

/** Plays the Turno up to a correct result, rolling the Dado de categoria with `face`. */
function correct(state) {
  const performer = state.turn.performerId;
  let next = apply(state, { type: 'rollCategory', playerId: performer, face: 2 });
  next = apply(next, { type: 'startTimer', playerId: performer });
  return apply(next, { type: 'markCorrect', playerId: performer });
}

test('the Dado físico is off by default and turned on or off only in setup', () => {
  assert.equal(createState().match.physicalDice, false);
  const on = apply(setup(), { type: 'setPhysicalDice', enabled: true });
  assert.equal(on.match.physicalDice, true);
  assert.equal(apply(on, { type: 'setPhysicalDice', enabled: false }).match.physicalDice, false);
  const started = apply(on, { type: 'start' });
  assert.equal(started.match.physicalDice, true, 'it stays on during the Partida');
  assert.equal(apply(started, { type: 'setPhysicalDice', enabled: false }), started, 'only in setup');
});

test('with the Dado físico, the Atuante tells the face of the Dado de categoria', () => {
  const state = startedWithPhysicalDice();
  const rolled = apply(state, { type: 'rollCategory', playerId: 'p1', face: 4 });
  assert.equal(rolled.turn.category, 'Difícil');
  assert.equal(apply(state, { type: 'rollCategory', playerId: 'p2', face: 4 }), state, 'only the Atuante, as with the virtual die');
});

test('with the Dado físico, any Jogador of the Equipe that advances tells the Dado de movimento', () => {
  const state = correct(startedWithPhysicalDice());
  const moved = apply(state, { type: 'rollMovement', playerId: 'p2', face: 5 });
  assert.equal(moved.teams.find(({ id }) => id === 't1').position, 5);
  assert.equal(apply(state, { type: 'rollMovement', playerId: 'p3', face: 5 }), state, 'not another Equipe');
});

test('a face outside 1 to 6, or missing, is refused', () => {
  const started = startedWithPhysicalDice();
  const moving = correct(started);
  for (const face of [0, 7, 2.5, '3', -1, undefined, null]) {
    assert.equal(apply(started, { type: 'rollCategory', playerId: 'p1', face }), started, `category ${face}`);
    assert.equal(apply(moving, { type: 'rollMovement', playerId: 'p1', face }), moving, `movement ${face}`);
  }
});

test('with the virtual die, a face sent by a phone is ignored', () => {
  const started = apply(setup(), { type: 'start' });
  const rolled = apply(started, { type: 'rollCategory', playerId: 'p1', face: 4 });
  assert.equal(rolled.turn.category, CATEGORIES[0], 'luck decides, not the phone');
});
