/**
 * @file Test point 1: the Game, driven by action sequences with controlled luck and time.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState } from '../src/game/state.js';

const CONTEXT = { random: () => 0, now: 0 };
const PREPARATION = { turn: 0, phase: 'preparation' };

/** @param {string} name @param {string} token */
function joinAction(name, token) {
  return { type: 'join', actor: { kind: 'guest' }, ...PREPARATION, name, token };
}

test('a Player who joins is in the game', () => {
  const { accepted, state } = applyAction(createInitialState(), joinAction('Ana', 'key-a'), CONTEXT);

  assert.equal(accepted, true);
  assert.deepEqual(state.players, [{ id: 'p1', name: 'Ana', token: 'key-a' }]);
});

test('an action drawn in another Turn or phase is ignored', () => {
  const state = createInitialState();
  const late = [
    { ...joinAction('Ana', 'key-a'), turn: 1 },
    { ...joinAction('Ana', 'key-a'), phase: 'card-dealt' },
    { ...joinAction('Ana', 'key-a'), turn: undefined, phase: undefined },
  ];

  for (const action of late) {
    assert.deepEqual(applyAction(state, action, CONTEXT), {
      accepted: false,
      reason: 'stale',
      state,
    });
  }
});

test('a name is cleaned up, and an empty or long one is refused', () => {
  const state = createInitialState();
  const joined = applyAction(state, joinAction('  Ana   Lu ', 'key-a'), CONTEXT);
  assert.equal(joined.state.players[0].name, 'Ana Lu');

  for (const name of ['', '   ', 'x'.repeat(21), 42, undefined]) {
    const refused = applyAction(state, joinAction(name, 'key-a'), CONTEXT);
    assert.equal(refused.accepted, false);
    assert.equal(refused.reason, 'invalid');
    assert.equal(refused.state, state);
  }
});

test('an unknown action is refused', () => {
  const state = createInitialState();
  for (const type of ['fly', 'toString', undefined]) {
    const { reason } = applyAction(state, { ...joinAction('Ana', 'key-a'), type }, CONTEXT);
    assert.equal(reason, 'invalid');
  }
});

test('an action is only accepted from who may do it', () => {
  const state = createInitialState();
  const action = { ...joinAction('Ana', 'key-a'), actor: { kind: 'host' } };
  assert.equal(applyAction(state, action, CONTEXT).reason, 'forbidden');
});
