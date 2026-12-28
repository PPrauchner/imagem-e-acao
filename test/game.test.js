import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf } from '../src/game.js';

/** Builds an action drawn on the given state, as a page would. */
function drawn(state, action) {
  return { ...stampOf(state), ...action };
}

test('a Jogador joins with just a name and appears in the setup', () => {
  const state = createState();
  const next = applyAction(state, drawn(state, { type: 'join', playerId: 'p1', name: 'Ana' }));
  assert.equal(next.match.phase, 'setup');
  assert.deepEqual(next.players, [{ id: 'p1', name: 'Ana', teamId: null }]);
  assert.deepEqual(state.players, [], 'the previous state is not changed');
});

test('an action drawn on another Turno or phase has no effect', () => {
  const state = { ...createState(), turn: { number: 2, phase: 'awaitingCategoryRoll' } };
  const late = { type: 'join', playerId: 'p1', name: 'Ana', turn: 1, phase: 'awaitingCategoryRoll' };
  const otherPhase = { ...late, turn: 2, phase: 'cardDealt' };
  assert.equal(applyAction(state, late), state);
  assert.equal(applyAction(state, otherPhase), state);
});

test('joining again with a known identifier changes nothing', () => {
  const state = createState();
  const once = applyAction(state, drawn(state, { type: 'join', playerId: 'p1', name: 'Ana' }));
  const twice = applyAction(once, drawn(once, { type: 'join', playerId: 'p1', name: 'Ana' }));
  assert.equal(twice, once);
});

test('a blank name does not register anybody', () => {
  const state = createState();
  assert.equal(applyAction(state, drawn(state, { type: 'join', playerId: 'p1', name: '   ' })), state);
});

test('the Anfitrião ends the Partida at any moment', () => {
  const playing = { ...createState(), match: { phase: 'playing' }, turn: { number: 4, phase: 'timerRunning' } };
  const ended = applyAction(playing, drawn(playing, { type: 'end' }));
  assert.equal(ended.match.phase, 'finished');
  assert.equal(applyAction(ended, drawn(ended, { type: 'end' })), ended, 'ending twice changes nothing');
});

test('starting from scratch brings back an empty setup, during the game too', () => {
  const setup = applyAction(createState(), drawn(createState(), { type: 'join', playerId: 'p1', name: 'Ana' }));
  const playing = { ...setup, match: { phase: 'playing' }, turn: { number: 4, phase: 'awaitingResult' } };
  assert.deepEqual(applyAction(playing, drawn(playing, { type: 'restart' })), createState());
  const finished = { ...setup, match: { phase: 'finished' } };
  assert.deepEqual(applyAction(finished, drawn(finished, { type: 'restart' })), createState());
});
