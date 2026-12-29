import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf, BOARD_SPACES } from '../src/game.js';
import { CATEGORIES } from '../src/deck.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`${category} 1`, `${category} 2`]]));

/** Luck that makes the next die show `face`. */
function dieShows(face) {
  return () => (face - 1) / 6 + 0.01;
}

/** A Partida just started: Equipe t1 (p1, p2) plays first, then t2 (p3, p4). */
function started() {
  let state = createState();
  for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Davi'].entries()) {
    state = applyAction(state, { ...stampOf(state), type: 'join', playerId: `p${index + 1}`, name });
  }
  state = applyAction(state, { ...stampOf(state), type: 'drawTeams' }, { random: () => 0 });
  return applyAction(state, { ...stampOf(state), type: 'start' }, { random: () => 0 });
}

/** Applies an action of a Jogador, by default the Atuante. */
function act(state, type, context = {}, playerId = state.turn.performerId) {
  return applyAction(state, { ...stampOf(state), type, playerId }, { cards: CARDS, now: 0, random: () => 0, ...context });
}

/** Plays the current Turno up to the result. */
function marked(state, correct) {
  const up = act(act(act(state, 'rollCategory'), 'startTimer'), 'timeUp');
  return act(up, correct ? 'markCorrect' : 'markWrong');
}

const positionOf = (state, teamId) => state.teams.find(({ id }) => id === teamId).position;

test('every Peão starts at the largada of a 20-Casa Tabuleiro', () => {
  assert.equal(BOARD_SPACES, 20);
  assert.deepEqual(started().teams.map(({ position }) => position), [0, 0]);
});

test('after a correct result the Equipe rolls the Dado de movimento and the Peão moves', () => {
  const correct = marked(started(), true);
  assert.equal(correct.turn.phase, 'awaitingMovementRoll');
  assert.equal(correct.turn.teamId, 't1', 'the Equipe that got it right is still the one to move');
  assert.equal(correct.lastResult.correct, true);
  const moved = act(correct, 'rollMovement', { random: dieShows(4) }, 'p2');
  assert.equal(positionOf(moved, 't1'), 4, 'any Jogador of the Equipe rolls');
  assert.equal(moved.lastResult.roll, 4);
  assert.deepEqual([moved.turn.phase, moved.turn.teamId], ['turnDone', 't2']);
});

test('only the Equipe that advances rolls, and the first roll counts', () => {
  const correct = marked(started(), true);
  assert.equal(act(correct, 'rollMovement', {}, 'p3'), correct, 'another Equipe cannot roll');
  const lateTap = { ...stampOf(correct), type: 'rollMovement', playerId: 'p2' };
  const moved = act(correct, 'rollMovement', { random: dieShows(3) }, 'p1');
  assert.equal(applyAction(moved, lateTap, { random: dieShows(6) }), moved, 'the second roll arrives stale');
});

test('a wrong result leaves the Peão where it is, with no Dado de movimento', () => {
  const wrong = marked(started(), false);
  assert.equal(wrong.turn.phase, 'turnDone');
  assert.equal(positionOf(wrong, 't1'), 0);
  assert.equal(act(wrong, 'rollMovement', {}, 'p1'), wrong);
});

test('reaching or passing the chegada ends the Partida at once with the winner', () => {
  const state = started();
  const nearEnd = { ...state, teams: state.teams.map((team) => ({ ...team, position: team.id === 't1' ? 17 : 5 })) };
  const won = act(marked(nearEnd, true), 'rollMovement', { random: dieShows(5) });
  assert.equal(won.match.phase, 'finished');
  assert.equal(won.match.winnerId, 't1');
  assert.deepEqual(won.teams.map(({ position }) => position), [22, 5], 'final positions are kept');
  assert.equal(act(won, 'rollCategory', {}, won.turn.performerId), won, 'nothing else is played');
});

test('while the Dado de movimento waits, the Atuante role cannot be passed', () => {
  const correct = marked(started(), true);
  assert.equal(applyAction(correct, { ...stampOf(correct), type: 'swapPerformer', playerId: 'p2' }), correct);
});
