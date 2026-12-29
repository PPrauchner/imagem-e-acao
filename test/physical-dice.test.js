/** @file The Dado físico: rolls made with a real die, whose number the phone tells. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };
const HOST = { kind: 'host' };

/** Acts on what the game shows now, as a page does. */
function act(state, actor, type, fields) {
  return applyAction(state, { type, actor, ...currentMoment(state), ...fields }, CONTEXT);
}

/** Four Players in two Teams, still in preparation. */
function preparation() {
  let state = createInitialState();
  for (const name of ['Ana', 'Bia', 'Caio', 'Davi']) {
    ({ state } = act(state, { kind: 'guest' }, 'join', { name, token: `key-${name}` }));
  }
  return act(state, HOST, 'draw-teams').state;
}

function setPhysicalDice(state, enabled) {
  return act(state, HOST, 'set-physical-dice', { enabled });
}

test('the Dado físico is off by default, and the Host turns it on and off', () => {
  const before = preparation();
  assert.equal(before.physicalDice, false);

  const { state: on } = setPhysicalDice(before, true);
  assert.equal(on.physicalDice, true);
  assert.equal(setPhysicalDice(on, false).state.physicalDice, false);

  for (const enabled of [undefined, null, 1, 'true']) {
    assert.equal(setPhysicalDice(before, enabled).reason, 'invalid');
  }
  const fromPhone = act(before, { kind: 'player', playerId: 'p1' }, 'set-physical-dice', {
    enabled: true,
  });
  assert.equal(fromPhone.reason, 'forbidden');
});

/** The Match just started, with the Dado físico on unless told otherwise. */
function startedMatch(enabled = true) {
  return act(setPhysicalDice(preparation(), enabled).state, HOST, 'start-match').state;
}

/** Acts for a Player: the Performer, unless told otherwise. */
function play(state, type, fields, playerId = state.turn.performerId) {
  return act(state, { kind: 'player', playerId }, type, fields);
}

/** @param {object} right - What `mark-correct` takes in "Todos jogam". */
function playUntilCorrect(state, right) {
  const dealt = play(state, 'roll-category', { side: 1 }).state;
  return play(play(dealt, 'start-time').state, 'mark-correct', right).state;
}

function playersOf(state, teamId) {
  return state.teams.find(({ id }) => id === teamId).playerIds;
}

function positionOf(state, teamId) {
  return state.teams.find(({ id }) => id === teamId).position;
}

const NOT_SIDES = [0, 7, -1, 2.5, '3', [3], null, undefined];

test('the Dado físico is not turned on or off once the Match starts', () => {
  assert.equal(setPhysicalDice(startedMatch(), false).reason, 'invalid');
});

test('with the Dado físico, the Performer tells the Category that came out', () => {
  const state = startedMatch();
  assert.equal(play(state, 'roll-category', { side: 4 }).state.turn.category, 'hard');

  const other = state.players.find(({ id }) => id !== state.turn.performerId).id;
  assert.equal(play(state, 'roll-category', { side: 4 }, other).accepted, false);
});

test('with the Dado físico, anyone in the Team that got it right tells how much it moves', () => {
  const state = playUntilCorrect(startedMatch());
  const { teamId, performerId } = state.turn;
  const teammate = playersOf(state, teamId).find((id) => id !== performerId);
  const rival = state.players.find(({ id }) => !playersOf(state, teamId).includes(id)).id;

  const { state: moved } = play(state, 'roll-movement', { side: 5 }, teammate);
  assert.equal(positionOf(moved, teamId), 5);
  assert.equal(moved.lastResult.movementRoll, 5);
  assert.equal(play(state, 'roll-movement', { side: 5 }, rival).accepted, false);
});

test('with the Dado físico, only whole numbers from 1 to 6 are accepted', () => {
  const awaitingCategory = startedMatch();
  const awaitingMovement = playUntilCorrect(awaitingCategory);
  for (const side of NOT_SIDES) {
    const category = play(awaitingCategory, 'roll-category', { side });
    assert.equal(category.reason, 'invalid');
    assert.equal(category.state, awaitingCategory);
    assert.equal(play(awaitingMovement, 'roll-movement', { side }).reason, 'invalid');
  }
});

test('with the Dado físico off, a number sent by a phone changes nothing', () => {
  const state = startedMatch(false);
  assert.equal(play(state, 'roll-category', { side: 4 }).state.turn.category, 'person-or-animal');

  const marked = playUntilCorrect(state);
  const { state: moved } = play(marked, 'roll-movement', { side: 5 });
  assert.equal(moved.lastResult.movementRoll, 1);
});

test('in "Todos jogam", both dice take the number from the table too', () => {
  const challenge = play(playUntilCorrect(startedMatch()), 'roll-movement', { side: 6 }).state;
  assert.equal(challenge.turn.allPlay, true);
  for (const side of NOT_SIDES) {
    assert.equal(play(challenge, 'roll-category', { side }).reason, 'invalid');
  }
  assert.equal(play(challenge, 'roll-category', { side: 3 }).state.turn.category, 'action');

  const winner = challenge.teams.find(({ id }) => id !== challenge.turn.teamId);
  const marked = playUntilCorrect(challenge, { teamId: winner.id });
  const [roller] = winner.playerIds;
  assert.equal(play(marked, 'roll-movement', { side: 9 }, roller).reason, 'invalid');
  const { state: moved } = play(marked, 'roll-movement', { side: 3 }, roller);
  assert.equal(positionOf(moved, winner.id), 3);
});

test('the Host still corrects a number told by a phone', () => {
  const marked = playUntilCorrect(startedMatch());
  const { teamId } = marked.turn;
  const moved = play(marked, 'roll-movement', { side: 5 }).state;

  const right = { correct: true, movementRoll: 3 };
  assert.equal(positionOf(act(moved, HOST, 'correct-result', right).state, teamId), 3);
});

test('the rematch keeps the Dado físico as it was, and it can change again', () => {
  const finished = act(startedMatch(), HOST, 'end-match').state;
  const { state: rematch } = act(finished, HOST, 'start-rematch');
  assert.equal(rematch.physicalDice, true);
  assert.equal(setPhysicalDice(rematch, false).state.physicalDice, false);
});
