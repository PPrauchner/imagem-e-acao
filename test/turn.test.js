import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf } from '../src/game.js';
import { CATEGORIES } from '../src/deck.js';

/** Builds an action drawn on the given state, as a page would. */
function drawn(state, action) {
  return { ...stampOf(state), ...action };
}

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`${category} 1`, `${category} 2`]]));

/** Luck that makes the Dado de categoria show `face` and then picks the first Card. */
function dieShows(face) {
  const values = [(face - 1) / 6 + 0.01, 0];
  return () => values.shift() ?? 0;
}

/** A Partida just started: Equipe t1 (p1, p2) plays first, then t2 (p3, p4). */
function started() {
  let state = createState();
  for (const [index, name] of ['Ana', 'Bia', 'Caio', 'Davi'].entries()) {
    state = applyAction(state, drawn(state, { type: 'join', playerId: `p${index + 1}`, name }));
  }
  state = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: () => 0 });
  return applyAction(state, drawn(state, { type: 'start' }), { random: () => 0 });
}

/** Applies an action of the Atuante p1, with the given context. */
function act(state, type, context = {}, playerId = state.turn.performerId) {
  return applyAction(state, drawn(state, { type, playerId }), { cards: CARDS, now: 0, ...context });
}

test('the Dado de categoria follows the die order and deals a Card of that Categoria', () => {
  for (const [index, category] of CATEGORIES.entries()) {
    const rolled = act(started(), 'rollCategory', { random: dieShows(index + 1) });
    assert.equal(rolled.turn.phase, 'cardDealt');
    assert.equal(rolled.turn.category, category);
    assert.equal(rolled.turn.card, `${category} 1`);
    assert.deepEqual(rolled.usedCards, { [category]: [`${category} 1`] }, 'the Card counts as used');
  }
});

test('only the Atuante rolls, and only with the Baralho loaded', () => {
  const state = started();
  assert.equal(act(state, 'rollCategory', { random: dieShows(1) }, 'p2'), state);
  assert.equal(act(state, 'rollCategory', { random: dieShows(1), cards: undefined }), state);
});

test('the time starts only on "Iniciar": 60 seconds, or 90 in Difícil', () => {
  const objeto = act(started(), 'rollCategory', { random: dieShows(2) });
  assert.equal(objeto.turn.endsAt, null);
  const running = act(objeto, 'startTimer', { now: 1000 });
  assert.equal(running.turn.phase, 'timerRunning');
  assert.equal(running.turn.endsAt, 61_000);
  const dificil = act(act(started(), 'rollCategory', { random: dieShows(4) }), 'startTimer', { now: 1000 });
  assert.equal(dificil.turn.endsAt, 91_000);
  const custom = act(act(started(), 'rollCategory', { random: dieShows(2), durations: { standard: 50, hard: 80 } }), 'startTimer', { now: 0 });
  assert.equal(custom.turn.endsAt, 50, 'the duration comes from outside');
});

/** A Turno with the time running on the Card "Objeto 1". */
function running() {
  return act(act(started(), 'rollCategory', { random: dieShows(2) }), 'startTimer');
}

test('"Acertaram!" ends the count and waits for the Dado de movimento, revealing the Card', () => {
  const done = act(running(), 'markCorrect');
  assert.equal(done.turn.phase, 'awaitingMovementRoll');
  assert.equal(done.turn.card, null);
  assert.deepEqual(done.lastResult, { teamId: 't1', category: 'Objeto', card: 'Objeto 1', correct: true });
});

test('with the time up, the Atuante chooses "Acertou" or "Errou"; "Errou" only then', () => {
  const state = running();
  assert.equal(act(state, 'markWrong'), state, 'no "Errou" while the time runs');
  const up = act(state, 'timeUp');
  assert.equal(up.turn.phase, 'awaitingResult');
  assert.equal(act(up, 'markWrong').lastResult.correct, false);
  assert.equal(act(up, 'markCorrect').lastResult.correct, true);
  assert.equal(act(up, 'markCorrect', {}, 'p2'), up, 'only the Atuante marks');
});

test('an "Acertaram!" of the same Turno arriving just after the time up counts as "Acertou"', () => {
  const state = running();
  const lateTap = drawn(state, { type: 'markCorrect', playerId: 'p1' });
  const up = act(state, 'timeUp');
  assert.equal(applyAction(up, lateTap).lastResult.correct, true);
  const lateWrong = { ...lateTap, type: 'markWrong' };
  assert.equal(applyAction(up, lateWrong), up, 'the exception is only for "Acertaram!"');
});

test('the Card stays revealed until the next "Iniciar"', () => {
  const done = act(act(running(), 'timeUp'), 'markWrong');
  const nextRoll = act(done, 'rollCategory', { random: dieShows(1) });
  assert.equal(nextRoll.lastResult.card, 'Objeto 1');
  assert.equal(act(nextRoll, 'startTimer').lastResult, null);
});

test('the Turno passes to the next Equipe and the Atuante takes turns inside the Equipe', () => {
  const first = act(act(running(), 'markCorrect'), 'rollMovement', { random: () => 0 });
  assert.deepEqual([first.turn.teamId, first.turn.performerId], ['t2', 'p3'], 'the done Turno already shows the next');
  const rolled = act(first, 'rollCategory', { random: dieShows(1) });
  assert.equal(rolled.turn.number, first.turn.number + 1, 'the roll opens the next Turno');
  const second = act(act(act(rolled, 'startTimer'), 'timeUp'), 'markWrong');
  assert.deepEqual([second.turn.teamId, second.turn.performerId], ['t1', 'p2'], 'p1 acted, so p2 is next');
});

/** Applies an action of the Anfitrião, drawn on the given state. */
function host(state, type) {
  return applyAction(state, drawn(state, { type }), { cards: CARDS, now: 0 });
}

test('during the time, the Anfitrião marks "Acertaram!" or ends it as wrong', () => {
  const state = running();
  assert.equal(host(state, 'hostMarkCorrect').lastResult.correct, true);
  const ended = host(state, 'hostMarkWrong');
  assert.equal(ended.turn.phase, 'turnDone');
  assert.deepEqual([ended.lastResult.correct, ended.turn.teamId], [false, 't2'], 'an error passes the Turno');
});

test('with the time up, the Anfitrião marks "Acertou" or "Errou"', () => {
  const up = act(running(), 'timeUp');
  assert.equal(host(up, 'hostMarkCorrect').lastResult.correct, true);
  assert.equal(host(up, 'hostMarkWrong').lastResult.correct, false);
  const dealt = act(started(), 'rollCategory', { random: dieShows(2) });
  assert.equal(host(dealt, 'hostMarkWrong'), dealt, 'nothing to mark before "Iniciar"');
});

test('when Atuante and Anfitrião mark almost together, the first mark counts', () => {
  const state = running();
  const hostTap = drawn(state, { type: 'hostMarkWrong' });
  const performerTap = drawn(state, { type: 'markCorrect', playerId: 'p1' });
  const byPerformer = applyAction(state, performerTap);
  assert.equal(applyAction(byPerformer, hostTap), byPerformer, 'the late host mark is ignored');
  const byHost = applyAction(state, hostTap);
  assert.equal(applyAction(byHost, performerTap), byHost, 'the late Atuante mark is ignored');
  const up = act(state, 'timeUp');
  const lateHostCorrect = drawn(state, { type: 'hostMarkCorrect' });
  assert.equal(applyAction(up, lateHostCorrect).lastResult.correct, true, '"Acertaram!" just after the time up still counts');
});

test('once the Partida is ended, the Anfitrião marks nothing', () => {
  const ended = host(running(), 'end');
  assert.equal(host(ended, 'hostMarkWrong'), ended);
});
