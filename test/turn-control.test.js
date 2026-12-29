/**
 * @file Test point 1: the Host keeps the Match going when somebody leaves. Absence, change of
 * Performer and skipped Turn, by action sequences with controlled luck and time.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };

/** @typedef {import('../src/game/state.js').GameState} GameState */

/** Applies an action drawn on this state, as a page would, and expects it to be accepted. */
function apply(state, actor, action, context) {
  const outcome = attempt(state, actor, action, context);
  assert.equal(outcome.accepted, true, outcome.message ?? outcome.reason);
  return outcome.state;
}

function attempt(state, actor, action, context) {
  return applyAction(
    state,
    { ...currentMoment(state), ...action, actor },
    { ...CONTEXT, ...context },
  );
}

const host = (state, type, fields) => apply(state, { kind: 'host' }, { type, ...fields });
const tryAsHost = (state, type, fields) => attempt(state, { kind: 'host' }, { type, ...fields });

/** Acts as the Performer of the moment. */
const perform = (state, type, fields, context) =>
  apply(state, { kind: 'player', playerId: state.turn.performerId }, { type, ...fields }, context);

/**
 * A Match just started: Team t1 plays first, then t2 and so on, each with its Players in order.
 *
 * @param {string[][]} lines - Ids of the Players of each Team.
 * @returns {GameState}
 */
function started(lines = [['p1', 'p2'], ['p3', 'p4']]) {
  let state = createInitialState();
  for (const id of lines.flat()) {
    state = apply(state, { kind: 'guest' }, { type: 'join', name: id, token: `key-${id}` });
  }
  state = host(state, 'draw-teams');
  const teams = lines.map((playerIds, index) => ({
    ...state.teams[index],
    id: `t${index + 1}`,
    playerIds,
  }));
  // This luck keeps the order of the Teams.
  return apply({ ...state, teams }, { kind: 'host' }, { type: 'start-match' }, { random: () => 0.99 });
}

const dealt = (state) => perform(state, 'roll-category');
const running = (state) => perform(dealt(state), 'start-time');
const timeUp = (state) => apply(running(state), { kind: 'clock' }, { type: 'end-time' });
const correct = (state) => perform(running(state), 'mark-correct');
const wrong = (state) => perform(timeUp(state), 'mark-wrong');
const TRIOS = [['p1', 'p2'], ['p3', 'p4', 'p5'], ['p6', 'p7']];

/** Who is called to play. */
const called = ({ turn }) => [turn.teamId, turn.performerId];

test('the rotation does not call who is absent, who keeps the place in the order', () => {
  let state = host(started([['p1', 'p2'], ['p3', 'p4', 'p5']]), 'mark-absent', { playerId: 'p4' });
  state = wrong(wrong(wrong(state)));
  assert.deepEqual(called(state), ['t2', 'p5']);

  state = host(state, 'mark-present', { playerId: 'p4' });
  assert.deepEqual(called(state), ['t2', 'p5'], 'who was already called stays');
  state = wrong(wrong(state));
  assert.deepEqual(called(state), ['t2', 'p4'], 'back, and still ahead of who has played');
});

test('a Team with fewer than 2 Players present is skipped', () => {
  let state = host(started(TRIOS), 'mark-absent', { playerId: 'p3' });
  state = host(state, 'mark-absent', { playerId: 'p4' });
  state = wrong(state);
  assert.deepEqual(called(state), ['t3', 'p6']);

  state = host(state, 'mark-present', { playerId: 'p3' });
  state = wrong(wrong(state));
  assert.deepEqual(called(state), ['t2', 'p3']);
});

test('the absence of who was called, before the category roll, calls the next one', () => {
  const start = started(TRIOS);
  const skipped = host(start, 'mark-absent', { playerId: 'p1' });
  assert.deepEqual(called(skipped), ['t2', 'p3'], 'the first Team was left with one');
  const partner = host(start, 'mark-absent', { playerId: 'p2' });
  assert.deepEqual(called(partner), ['t2', 'p3'], 'nobody would guess');

  const next = host(wrong(start), 'mark-absent', { playerId: 'p3' });
  assert.deepEqual(called(next), ['t2', 'p4'], 'the trio still has two');
  assert.deepEqual(next.teams, wrong(start).teams, 'and nobody spent a turn');
});

test('an absence during the Turn does not take it from its Performer', () => {
  for (const state of [dealt(started()), running(started()), timeUp(started())]) {
    assert.deepEqual(host(state, 'mark-absent', { playerId: 'p1' }).turn, state.turn);
  }
});

test('without any Team with 2 Players present, whoever is present is still called', () => {
  let state = host(started(), 'mark-absent', { playerId: 'p1' });
  state = host(state, 'mark-absent', { playerId: 'p3' });
  assert.deepEqual(called(state), ['t2', 'p4']);
  assert.deepEqual(called(wrong(state)), ['t1', 'p2']);

  // Once a Team is complete again, it takes the place of the incomplete one.
  assert.deepEqual(called(host(state, 'mark-present', { playerId: 'p1' })), ['t1', 'p1']);

  for (const playerId of ['p2', 'p4']) state = host(state, 'mark-absent', { playerId });
  assert.equal(state.match.phase, 'in-progress');
  assert.notEqual(state.turn.performerId, null);
});

test('absence can be repeated without effect, and only the Host marks it, of who is in the game', () => {
  const absent = host(started(), 'mark-absent', { playerId: 'p4' });
  assert.deepEqual(absent.absentPlayerIds, ['p4']);
  assert.deepEqual(host(absent, 'mark-absent', { playerId: 'p4' }), absent);
  const present = host(absent, 'mark-present', { playerId: 'p4' });
  assert.deepEqual(present.absentPlayerIds, []);
  assert.deepEqual(host(present, 'mark-present', { playerId: 'p4' }), present);

  for (const type of ['mark-absent', 'mark-present']) {
    for (const playerId of ['p9', undefined]) {
      assert.equal(tryAsHost(absent, type, { playerId }).reason, 'invalid');
    }
    const actor = { kind: 'player', playerId: 'p1' };
    assert.equal(attempt(absent, actor, { type, playerId: 'p4' }).reason, 'forbidden');
  }
});

/** The first Team has just landed on "Todos jogam". */
function landedOnAllPlay(start = started()) {
  const [first, ...others] = start.teams;
  const placed = correct({ ...start, teams: [{ ...first, position: 5 }, ...others] });
  const landed = perform(placed, 'roll-movement');
  assert.equal(landed.turn.allPlay, true);
  return landed;
}

test('"Todos jogam" calls who is present in the Team that landed, even if only one', () => {
  const trio = started([['p1', 'p2', 'p3'], ['p4', 'p5']]);
  assert.deepEqual(
    called(landedOnAllPlay(host(trio, 'mark-absent', { playerId: 'p2' }))),
    ['t1', 'p3'],
  );
  const landed = landedOnAllPlay();
  assert.deepEqual(called(landed), ['t1', 'p2']);
  const alone = host(landed, 'mark-absent', { playerId: 'p2' });
  assert.deepEqual(called(alone), ['t1', 'p1'], 'every Team can guess');
  assert.equal(alone.turn.allPlay, true);
});

test('a skipped Team can still get "Todos jogam" right, and advances', () => {
  const landed = landedOnAllPlay(host(started(TRIOS), 'mark-absent', { playerId: 'p7' }));
  const marked = perform(running(landed), 'mark-correct', { teamId: 't3' });
  const moved = apply(marked, { kind: 'player', playerId: 'p6' }, { type: 'roll-movement' });
  assert.equal(moved.teams[2].position, 1);
  assert.deepEqual(called(wrong(moved)), ['t1', 'p1']);
});

test('a correction does not undo an absence, and calls who is present', () => {
  const absent = host(wrong(started(TRIOS)), 'mark-absent', { playerId: 'p3' });
  const corrected = host(absent, 'correct-result', { correct: true });
  assert.deepEqual(corrected.absentPlayerIds, ['p3']);
  const moved = perform(corrected, 'roll-movement');
  assert.deepEqual(called(moved), ['t2', 'p4']);
  assert.deepEqual(moved.teams.map(({ playerIds }) => playerIds), [
    ['p2', 'p1'],
    ['p3', 'p4', 'p5'],
    ['p6', 'p7'],
  ]);
});

test('the absence goes on in the rematch, which does not call who left', () => {
  const absent = host(started(TRIOS), 'mark-absent', { playerId: 'p1' });
  const preparation = host(host(absent, 'end-match'), 'start-rematch');
  const again = apply(preparation, { kind: 'host' }, { type: 'start-match' }, { random: () => 0.99 });
  assert.deepEqual(again.teams.map(({ id }) => id), ['t1', 't2', 't3']);
  assert.deepEqual(called(again), ['t2', 'p3']);
});
