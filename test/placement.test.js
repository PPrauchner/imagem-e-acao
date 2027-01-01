/** @file The Host moving Players between Teams: test point 1, the Game. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };
const HOST = { kind: 'host' };

/** Sends an action drawn now. */
function attempt(state, actor, type, fields, context) {
  const action = { type, actor, ...currentMoment(state), ...fields };
  return applyAction(state, action, { ...CONTEXT, ...context });
}

/** The state after an action that must be accepted. */
function done({ accepted, message, state }) {
  assert.equal(accepted, true, message);
  return state;
}

const byHost = (state, type, fields) => attempt(state, HOST, type, fields);
const move = (state, playerId, teamId) => byHost(state, 'move-player', { playerId, teamId });

function join(state) {
  const number = state.nextPlayerNumber;
  const fields = { name: `Pessoa ${number}`, token: `key-${number}` };
  return done(attempt(state, { kind: 'guest' }, 'join', fields));
}

/**
 * In preparation, with these Teams: `[2, 3]` is p1 and p2 in `t1`, and p3 to p5 in `t2`.
 *
 * @param {number[]} sizes
 */
function prepared(sizes) {
  let state = createInitialState();
  const count = sizes.reduce((sum, size) => sum + size);
  for (let number = 1; number <= count; number++) state = join(state);
  state = done(byHost(state, 'draw-teams'));
  let next = 1;
  const teams = sizes.map((size, index) => ({
    ...state.teams[index],
    playerIds: Array.from({ length: size }, () => `p${next++}`),
  }));
  return { ...state, teams };
}

/** Already in the first Turn, which is of `t1`. */
function started(sizes) {
  const state = done(attempt(prepared(sizes), HOST, 'start-match', {}, { random: () => 0.99 }));
  assert.equal(state.turn.teamId, 't1');
  return state;
}

const perform = (state, type, context) =>
  done(attempt(state, { kind: 'player', playerId: state.turn.performerId }, type, {}, context));

/** Luck that makes a die fall on this side. */
const rolling = (side) => ({ random: () => (side - 0.5) / 6 });

/** Plays from the category roll until "Acertaram!", or until this wrong or rolled result. */
function play(state, outcome) {
  let played = perform(perform(state, 'roll-category'), 'start-time');
  if (outcome === 'wrong') {
    played = done(attempt(played, { kind: 'clock' }, 'end-time'));
    return perform(played, 'mark-wrong');
  }
  played = perform(played, 'mark-correct');
  return outcome === undefined ? played : perform(played, 'roll-movement', rolling(outcome));
}

const membersOf = ({ teams }) =>
  Object.fromEntries(teams.map(({ id, playerIds }) => [id, playerIds.join(' ')]));

test('before the start, the Host moves Players and gives a Team to who has none', () => {
  let state = join(prepared([2, 2]));
  assert.match(byHost(state, 'start-match').message, /Sem Equipe/);
  state = done(move(state, 'p5', 't2'));
  assert.deepEqual(membersOf(state), { t1: 'p1 p2', t2: 'p3 p4 p5' });
  state = done(move(state, 'p3', 't1'));
  assert.deepEqual(membersOf(state), { t1: 'p1 p2 p3', t2: 'p4 p5' });
  assert.equal(byHost(state, 'start-match').accepted, true);

  // The minimum is only asked for at the start, so that people can be swapped.
  const lone = done(move(state, 'p4', 't1'));
  assert.match(byHost(lone, 'start-match').message, /precisa de mais Jogadores/);
});

test('a Team left with nobody goes away in the draw, and waits for a choice in the free one', () => {
  const emptied = done(move(done(move(prepared([2, 2, 2]), 'p5', 't1')), 'p6', 't2'));
  assert.deepEqual(membersOf(emptied), { t1: 'p1 p2 p5', t2: 'p3 p4 p6' });
  assert.equal(byHost(emptied, 'start-match').accepted, true);

  const free = done(byHost(prepared([2, 2]), 'set-free-choice', { enabled: true }));
  const moved = done(move(done(move(free, 'p1', 't1')), 'p1', 't2'));
  assert.deepEqual(membersOf(moved), { t1: '', t2: 'p1' });
});

test('only the Host moves Players, and only to a Team that exists', () => {
  const state = prepared([2, 2]);
  const fields = { playerId: 'p1', teamId: 't2' };
  const phone = { kind: 'player', playerId: 'p1' };
  assert.equal(attempt(state, phone, 'move-player', fields).reason, 'forbidden');
  assert.match(move(state, 'p1', 't9').message, /Equipe não existe/);
  assert.match(move(state, 'p9', 't2').message, /Jogador já não está/);
});

test('between Turns, who arrived late is included at the end of the order of the Team', () => {
  let state = join(play(started([2, 2]), 'wrong'));
  state = done(move(state, 'p5', 't2'));
  assert.deepEqual(membersOf(state), { t1: 'p2 p1', t2: 'p3 p4 p5' });

  const performers = [];
  for (let turn = 1; turn <= 6; turn++) {
    performers.push(state.turn.performerId);
    state = play(state, 'wrong');
  }
  assert.deepEqual(performers, ['p3', 'p2', 'p4', 'p1', 'p5', 'p2']);
});

test('a repeated tap does not send the Player to the end of the order', () => {
  const state = play(started([2, 3]), 'wrong');
  assert.deepEqual(done(move(state, 'p3', 't2')), state);
});

test('moving who acts next leaves the Turn with the following one of the Team', () => {
  const state = play(started([2, 3]), 'wrong');
  assert.equal(state.turn.performerId, 'p3');
  const moved = done(move(state, 'p3', 't1'));
  assert.deepEqual(membersOf(moved), { t1: 'p2 p1 p3', t2: 'p4 p5' });
  assert.equal(moved.turn.performerId, 'p4');

  const roll = (playerId) => attempt(moved, { kind: 'player', playerId }, 'roll-category');
  assert.equal(roll('p3').reason, 'invalid');
  assert.equal(roll('p4').accepted, true);
  assert.deepEqual(membersOf(play(moved, 'wrong')), { t1: 'p2 p1 p3', t2: 'p5 p4' });
});

test('during a Turn, or once the Match is over, nobody is moved', () => {
  const first = started([2, 3]);
  const dealt = perform(first, 'roll-category');
  const running = perform(dealt, 'start-time');
  const waiting = perform(running, 'mark-correct');
  const ended = done(byHost(first, 'end-match'));
  const challenge = play({ ...first, teams: withPosition(first.teams, 5) }, 1);
  assert.equal(challenge.turn.allPlay, true);
  for (const state of [first, dealt, running, waiting, challenge, ended]) {
    const refused = move(state, 'p5', 't1');
    assert.equal(refused.reason, 'invalid');
    assert.match(refused.message, /entre Turnos/);
  }

  const done1 = perform(waiting, 'roll-movement');
  const late = { ...currentMoment(done1), playerId: 'p5', teamId: 't1' };
  assert.equal(byHost(perform(done1, 'roll-category'), 'move-player', late).reason, 'stale');
});

/** Puts the Pawn of the first Team on this Space. */
function withPosition([first, ...others], position) {
  return [{ ...first, position }, ...others];
}

test('during the Match, no Team is left with fewer than 2 Players', () => {
  const state = play(started([2, 3]), 'wrong');
  const refused = move(state, 'p1', 't2');
  assert.equal(refused.reason, 'invalid');
  assert.match(refused.message, /Equipe Laranja ficaria com menos de 2/);
  assert.match(move(done(move(state, 'p5', 't1')), 'p3', 't1').message, /Equipe Azul/);
});

/** What the Match looks like, without the number that tells old buttons apart. */
function situationOf({ match, turn, teams, lastResult }) {
  return { match, turn: { ...turn, number: null }, teams, lastResult };
}

const correct = (state, right) => done(byHost(state, 'correct-result', right));

test('correcting the result after moves keeps them, as if the right one had been marked', () => {
  // The one who just acted, who acts next and someone else change Teams; p7 is included.
  const moves = [['p1', 't2'], ['p4', 't1'], ['p6', 't1'], ['p7', 't1']];
  const moveAll = (state) =>
    moves.reduce((current, [playerId, teamId]) => done(move(current, playerId, teamId)), state);
  const first = join(started([3, 3]));
  const cases = [
    [2, 'wrong', { correct: false }],
    [2, 3, { correct: true, movementRoll: 3 }],
  ];
  for (const [marked, right, correction] of cases) {
    const corrected = correct(moveAll(play(first, marked)), correction);
    const expected = moveAll(play(first, right));
    assert.deepEqual(situationOf(corrected), situationOf(expected));
    assert.deepEqual(situationOf(play(corrected, 1)), situationOf(play(expected, 1)));
  }

  // From wrong to right, the Team still has to roll.
  const waiting = correct(moveAll(play(first, 'wrong')), { correct: true });
  assert.equal(waiting.turn.phase, 'awaiting-movement-roll');
  const roll = (playerId) =>
    attempt(waiting, { kind: 'player', playerId }, 'roll-movement', {}, rolling(2));
  assert.equal(roll('p1').reason, 'invalid', 'who acted is in another Team now');
  assert.deepEqual(situationOf(done(roll('p2'))), situationOf(moveAll(play(first, 2))));
});

test('a correction that opens "todos jogam" after a move calls the next one of the Team', () => {
  const base = started([2, 2]);
  const first = join({ ...base, teams: withPosition(base.teams, 5) });
  const included = done(move(play(first, 2), 'p5', 't1'));
  const challenge = correct(included, { correct: true, movementRoll: 1 });
  assert.equal(challenge.turn.allPlay, true);
  assert.equal(challenge.turn.performerId, 'p2');

  const after = play(challenge, 'wrong');
  assert.deepEqual(membersOf(after), { t1: 'p1 p5 p2', t2: 'p3 p4' });
  assert.equal(after.turn.performerId, 'p3');
});

test('a move after a correction, and a second correction, still keep everyone in place', () => {
  const first = join(started([2, 2]));
  const corrected = correct(play(first, 2), { correct: true, movementRoll: 3 });
  const included = done(move(corrected, 'p5', 't1'));
  const again = correct(correct(included, { correct: false }), { correct: true });
  const rolled = done(attempt(again, { kind: 'player', playerId: 'p5' }, 'roll-movement', {}, rolling(3)));
  assert.deepEqual(situationOf(rolled), situationOf(included));
});

const markAbsent = (state, playerId) => done(byHost(state, 'mark-absent', { playerId }));

test('including someone brings back a Team that was skipped for having one Player present', () => {
  const first = join(markAbsent(started([2, 2, 2]), 'p3'));
  const state = play(first, 'wrong');
  assert.equal(state.turn.teamId, 't3', 't2 has only p4 present');
  const included = done(move(state, 'p7', 't2'));
  assert.equal(included.turn.teamId, 't3', 'who was already called stays');

  const after = play(play(included, 'wrong'), 'wrong');
  assert.deepEqual([after.turn.teamId, after.turn.performerId], ['t2', 'p4']);
  assert.equal(play(play(play(after, 1), 1), 1).turn.performerId, 'p7', 'p3 is still absent');
});

test('after a move, whoever is absent is not called, and a Team left with one present is skipped', () => {
  const state = markAbsent(play(started([2, 4, 2]), 'wrong'), 'p4');
  assert.equal(state.turn.performerId, 'p3');
  const moved = done(move(state, 'p3', 't1'));
  assert.deepEqual([moved.turn.teamId, moved.turn.performerId], ['t2', 'p5']);
  const alone = done(move(moved, 'p6', 't1'));
  assert.deepEqual([alone.turn.teamId, alone.turn.performerId], ['t3', 'p7']);
});

test('an absent Player can be moved, and is only called once back', () => {
  const state = markAbsent(play(started([3, 2]), 'wrong'), 'p3');
  const moved = done(move(state, 'p3', 't2'));
  assert.deepEqual(membersOf(moved), { t1: 'p2 p1', t2: 'p4 p5 p3' });
  const next = play(play(play(play(moved, 'wrong'), 'wrong'), 'wrong'), 'wrong');
  assert.equal(next.turn.performerId, 'p4');
  const back = done(byHost(moved, 'mark-present', { playerId: 'p3' }));
  assert.equal(play(play(play(play(back, 'wrong'), 'wrong'), 'wrong'), 'wrong').turn.performerId, 'p3');
});

test('the Atuante the Host chose stays after a move, and spends their own turn', () => {
  const state = join(play(started([2, 3]), 'wrong'));
  const swapped = done(byHost(state, 'swap-performer', { playerId: 'p5' }));
  const moved = done(move(done(move(swapped, 'p6', 't2')), 'p3', 't1'));
  assert.equal(moved.turn.performerId, 'p5');
  assert.deepEqual(membersOf(play(moved, 'wrong')), { t1: 'p2 p1 p3', t2: 'p4 p6 p5' });
  assert.equal(done(move(swapped, 'p5', 't1')).turn.performerId, 'p3', 'the chosen one left');
});

test('a move after a skipped Turn, and a skip after a corrected move, keep the order', () => {
  const skip = (state) => done(byHost(state, 'skip-turn'));
  const skipped = join(skip(started([2, 2])));
  const included = done(move(skipped, 'p5', 't1'));
  assert.deepEqual(membersOf(included), { t1: 'p2 p1 p5', t2: 'p3 p4' });
  assert.equal(included.turn.performerId, 'p3');

  const moved = done(move(play(join(started([2, 2])), 'wrong'), 'p5', 't1'));
  const waiting = correct(moved, { correct: true });
  assert.deepEqual(membersOf(skip(skip(waiting))), { t1: 'p2 p1 p5', t2: 'p4 p3' });
});

test('a correction after a move keeps the order with an absent and a chosen Atuante', () => {
  const absent = join(markAbsent(started([4, 2]), 'p1'));
  const first = done(byHost(absent, 'swap-performer', { playerId: 'p3' }));
  const include = (state) => done(move(state, 'p7', 't1'));
  const corrected = correct(include(play(first, 1)), { correct: false });
  assert.deepEqual(situationOf(corrected), situationOf(include(play(first, 'wrong'))));
  assert.deepEqual(membersOf(corrected), { t1: 'p1 p2 p4 p3 p7', t2: 'p5 p6' });
});

const remove = (state, playerId) => byHost(state, 'remove-player', { playerId });

test('during the Match, removing who has no Team changes nothing else, in any phase of the Turn', () => {
  const base = started([2, 2]);
  // With the free choice, one Player less could mean one Team less in the preparation.
  const first = join({ ...base, freeChoice: true });
  const dealt = perform(first, 'roll-category');
  const running = perform(dealt, 'start-time', { now: 1000 });
  for (const state of [first, dealt, running, markAbsent(play(first, 'wrong'), 'p5')]) {
    const removed = done(remove(state, 'p5'));
    assert.deepEqual(removed, {
      ...state,
      players: state.players.filter(({ id }) => id !== 'p5'),
      absentPlayerIds: [],
    });
  }
});

test('during the Match, who is in a Team is not removed, nor anyone once it is over', () => {
  const state = join(started([2, 2]));
  for (const playerId of ['p1', 'p4']) {
    const { accepted, message } = remove(state, playerId);
    assert.equal(accepted, false);
    assert.match(message, /sem Equipe/);
  }
  const included = done(move(play(state, 'wrong'), 'p5', 't1'));
  assert.equal(remove(included, 'p5').accepted, false);
  assert.match(remove(state, 'p9').message, /já não está no jogo/);

  const ended = done(byHost(state, 'end-match'));
  assert.match(remove(ended, 'p5').message, /encerrada/);
});
