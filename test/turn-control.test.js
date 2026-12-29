import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf } from '../src/game.js';
import { CATEGORIES } from '../src/deck.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, [`${category} 1`, `${category} 2`, `${category} 3`]]));

/** Luck that keeps every order and picks the first Card left. */
const FIRST = () => 0;

/**
 * A Partida just started with `count` Jogadores p1, p2, …: Equipe t1 (p1, p2)
 * plays first, then t2 (p3, p4), then t3 (p5, p6).
 */
function started(count = 4) {
  let state = createState();
  for (let index = 1; index <= count; index += 1) {
    state = apply(state, { type: 'join', playerId: `p${index}`, name: `Jogador ${index}` });
  }
  state = apply(state, { type: 'drawTeams' });
  return apply(state, { type: 'start' });
}

/** Applies an action drawn on the given state, as a page would. */
function apply(state, action, context = {}) {
  return applyAction(state, { ...stampOf(state), ...action }, { random: FIRST, cards: CARDS, now: 0, ...context });
}

/** The Atuante's action. */
function act(state, type) {
  return apply(state, { type, playerId: state.turn.performerId });
}

/** Plays the Turno through to "Acertaram!" and the Dado de movimento. */
function playTurn(state) {
  return act(act(act(act(state, 'rollCategory'), 'startTimer'), 'markCorrect'), 'rollMovement');
}

const whoseTurn = (state) => [state.turn.teamId, state.turn.performerId];

test('the rotation skips an absent Jogador, who keeps the place in line', () => {
  let state = apply(started(5), { type: 'markAbsent', playerId: 'p4' });
  state = playTurn(state); // t1: p1
  state = playTurn(state); // t2: p3
  state = playTurn(state); // t1: p2
  assert.deepEqual(whoseTurn(state), ['t2', 'p5'], 'p4 is absent, so p5 is called');
  state = apply(state, { type: 'markPresent', playerId: 'p4' });
  assert.deepEqual(whoseTurn(state), ['t2', 'p5'], 'coming back changes nothing already called');
  state = playTurn(state); // t2: p5
  state = playTurn(state); // t1: p1
  assert.deepEqual(whoseTurn(state), ['t2', 'p4'], 'back, p4 is called first, the place kept');
});

test('an Equipe with fewer than 2 Jogadores present is skipped', () => {
  let state = apply(started(6), { type: 'markAbsent', playerId: 'p3' });
  state = playTurn(state);
  assert.deepEqual(whoseTurn(state), ['t3', 'p5']);
  state = apply(apply(state, { type: 'markAbsent', playerId: 'p5' }), { type: 'markPresent', playerId: 'p3' });
  assert.deepEqual(whoseTurn(state), ['t1', 'p2'], 'the Equipe called is now skipped too');
});

test('marking the Atuante called as absent calls the next one present', () => {
  const state = apply(started(6), { type: 'markAbsent', playerId: 'p1' });
  assert.deepEqual(whoseTurn(state), ['t2', 'p3'], 't1 has only p2 left, so it is skipped');
  const trio = apply(playTurn(started(5)), { type: 'markAbsent', playerId: 'p3' });
  assert.deepEqual(whoseTurn(trio), ['t2', 'p4'], 'the trio still has 2 present');
});

test('absence is marked only during the Partida, by a known Jogador, and shows in the list', () => {
  const state = started();
  const absent = apply(state, { type: 'markAbsent', playerId: 'p2' });
  assert.equal(absent.players.find(({ id }) => id === 'p2').absent, true);
  assert.equal(apply(absent, { type: 'markPresent', playerId: 'p2' }).players.find(({ id }) => id === 'p2').absent, false);
  assert.equal(apply(state, { type: 'markAbsent', playerId: 'nobody' }), state);
  assert.equal(apply(state, { type: 'markPresent', playerId: 'p2' }), state, 'already present');
  const setup = createState();
  assert.equal(apply(setup, { type: 'markAbsent', playerId: 'p1' }), setup);
});

/** The Anfitrião passes the Atuante role to `playerId`. */
function swap(state, playerId) {
  return apply(state, { type: 'swapPerformer', playerId });
}

test('before the Carta, the swap only changes who acts, in this Turno and once done', () => {
  const swapped = swap(started(), 'p2');
  assert.deepEqual([swapped.turn.phase, ...whoseTurn(swapped)], ['awaitingCategoryRoll', 't1', 'p2']);
  const done = swap(playTurn(started()), 'p4');
  assert.deepEqual([done.turn.phase, ...whoseTurn(done)], ['turnDone', 't2', 'p4']);
});

test('the substitute spends the own vez, not the replaced one', () => {
  let state = playTurn(swap(started(), 'p2')); // t1: p2 instead of p1
  state = playTurn(state); // t2: p3
  assert.deepEqual(whoseTurn(state), ['t1', 'p1'], 'p1 keeps the place in line');
});

test('once the Carta was seen, it is discarded and another of the same Categoria comes, time full, awaiting "Iniciar"', () => {
  const dealt = act(started(), 'rollCategory');
  const running = act(dealt, 'startTimer');
  for (const before of [dealt, running]) {
    const after = swap(before, 'p2');
    assert.equal(after.turn.performerId, 'p2');
    assert.equal(after.turn.phase, 'cardDealt');
    assert.equal(after.turn.category, before.turn.category);
    assert.equal(after.turn.card, `${before.turn.category} 2`, 'the Carta seen is discarded');
    assert.deepEqual(after.usedCards[before.turn.category], [`${before.turn.category} 1`, `${before.turn.category} 2`]);
    assert.deepEqual([after.turn.endsAt, after.turn.durationMs], [null, before.turn.durationMs]);
  }
});

test('the swap goes only to another Jogador present of the Equipe, until the time is up', () => {
  const state = started(5);
  assert.equal(swap(state, 'p1'), state, 'already the Atuante');
  assert.equal(swap(state, 'p3'), state, 'from another Equipe');
  const trio = apply(playTurn(state), { type: 'markAbsent', playerId: 'p4' });
  assert.equal(swap(trio, 'p4'), trio, 'absent');
  assert.equal(swap(trio, 'p5').turn.performerId, 'p5');
  const up = act(act(act(state, 'rollCategory'), 'startTimer'), 'timeUp');
  assert.equal(swap(up, 'p2'), up, 'with the time up the Anfitrião marks the result');
});

/** The Anfitrião skips the Turno. */
function skip(state) {
  return apply(state, { type: 'skipTurn' });
}

test('skipping works in any phase: nobody scores and the Atuante spends the vez', () => {
  const opened = started();
  const dealt = act(opened, 'rollCategory');
  const running = act(dealt, 'startTimer');
  const up = act(running, 'timeUp');
  for (const before of [opened, dealt, running, up]) {
    const skipped = skip(before);
    assert.deepEqual([skipped.turn.phase, ...whoseTurn(skipped)], ['turnDone', 't2', 'p3'], before.turn.phase);
    assert.equal(skipped.turn.number, before.turn.number);
    assert.equal(skipped.turn.card, null);
    assert.equal(skipped.lastResult, before.lastResult, 'no result is marked');
    assert.deepEqual(skipped.teams[0].playerIds, ['p2', 'p1'], 'p1 spent the vez');
  }
});

test('skipping a Turno already called but not opened passes to the next, and is not repeated', () => {
  const done = playTurn(started()); // t2: p3 called
  const skipped = skip(done);
  assert.deepEqual(whoseTurn(skipped), ['t1', 'p2']);
  assert.equal(skipped.turn.number, done.turn.number + 1, 'a new stamp, so a repeated tap has no effect');
  assert.equal(applyAction(skipped, { ...stampOf(done), type: 'skipTurn' }), skipped);
  assert.deepEqual(whoseTurn(playTurn(skipped)), ['t2', 'p4'], 'p3 spent the vez');
});
