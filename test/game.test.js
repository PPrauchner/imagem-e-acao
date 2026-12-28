import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf, isNameInUse } from '../src/game.js';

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

/** A setup with Ana (p1) and Bia (p2) registered. */
function withAnaAndBia() {
  let state = createState();
  state = applyAction(state, drawn(state, { type: 'join', playerId: 'p1', name: 'Ana' }));
  return applyAction(state, drawn(state, { type: 'join', playerId: 'p2', name: 'Bia' }));
}

test('a name already in use does not register anybody, whatever the case or spaces', () => {
  const state = withAnaAndBia();
  assert.equal(applyAction(state, drawn(state, { type: 'join', playerId: 'p3', name: ' ana ' })), state);
  assert.equal(isNameInUse(state, 'ANA'), true);
  assert.equal(isNameInUse(state, 'Caio'), false);
});

test('"Sou eu" gives the place to the new identifier and drops the previous one', () => {
  const state = { ...withAnaAndBia(), teams: [{ id: 't1', playerIds: ['p1', 'p2'] }] };
  const claimed = applyAction(state, drawn(state, { type: 'claim', playerId: 'p9', name: 'ana' }));
  assert.deepEqual(claimed.players.map((player) => player.id), ['p9', 'p2']);
  assert.equal(claimed.players[0].name, 'Ana');
  assert.deepEqual(claimed.teams, [{ id: 't1', playerIds: ['p9', 'p2'] }], 'the Equipe keeps the place');
  assert.deepEqual(claimed.reclaimed, { name: 'Ana' }, 'the shared screen is told');
  assert.equal(applyAction(state, drawn(state, { type: 'claim', playerId: 'p9', name: 'Caio' })), state, 'nobody to claim');
});

test('the notice of "Sou eu" goes away with the next change in the list', () => {
  let state = withAnaAndBia();
  state = applyAction(state, drawn(state, { type: 'claim', playerId: 'p9', name: 'Ana' }));
  state = applyAction(state, drawn(state, { type: 'join', playerId: 'p3', name: 'Caio' }));
  assert.equal(state.reclaimed, null);
});

test('a Jogador corrects the own name before the start, without taking another one', () => {
  const state = withAnaAndBia();
  const renamed = applyAction(state, drawn(state, { type: 'rename', playerId: 'p1', name: ' Ana Paula ' }));
  assert.equal(renamed.players[0].name, 'Ana Paula');
  assert.equal(applyAction(state, drawn(state, { type: 'rename', playerId: 'p1', name: 'ana' })).players[0].name, 'ana', 'own name, other case');
  assert.equal(applyAction(state, drawn(state, { type: 'rename', playerId: 'p1', name: 'bia' })), state, 'name of another');
  assert.equal(applyAction(state, drawn(state, { type: 'rename', playerId: 'p1', name: ' ' })), state, 'blank');
  assert.equal(applyAction(state, drawn(state, { type: 'rename', playerId: 'p7', name: 'Caio' })), state, 'unknown');
  const playing = { ...state, match: { phase: 'playing' } };
  assert.equal(applyAction(playing, drawn(playing, { type: 'rename', playerId: 'p1', name: 'Caio' })), playing, 'after the start');
});

test('the Anfitrião removes a registration before the start', () => {
  const state = { ...withAnaAndBia(), teams: [{ id: 't1', playerIds: ['p1', 'p2'] }] };
  const removed = applyAction(state, drawn(state, { type: 'remove', playerId: 'p1' }));
  assert.deepEqual(removed.players.map((player) => player.name), ['Bia']);
  assert.deepEqual(removed.teams, [{ id: 't1', playerIds: ['p2'] }]);
  assert.equal(applyAction(state, drawn(state, { type: 'remove', playerId: 'p7' })), state, 'unknown');
  const playing = { ...state, match: { phase: 'playing' } };
  assert.equal(applyAction(playing, drawn(playing, { type: 'remove', playerId: 'p1' })), playing, 'after the start');
});
