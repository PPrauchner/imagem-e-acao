/**
 * @file Test point 1: the Game, driven by action sequences with controlled luck and time.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hasFinished, movePawn } from '../src/game/board.js';
import { applyAction } from '../src/game/game.js';
import { createInitialState } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };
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

/** @param {string} type @param {object} [moment] */
function hostAction(type, moment = PREPARATION) {
  return { type, actor: { kind: 'host' }, ...moment };
}

/** @param {number} count @returns {import('../src/game/state.js').GameState} */
function stateWithPlayers(count) {
  let state = createInitialState();
  for (let number = 1; number <= count; number++) {
    ({ state } = applyAction(state, joinAction(`Pessoa ${number}`, `key-${number}`), CONTEXT));
  }
  return state;
}

test('the draw makes pairs, and one trio when the number of Players is odd', () => {
  const expectedSizes = { 2: [2], 3: [3], 4: [2, 2], 5: [3, 2], 6: [2, 2, 2], 7: [3, 2, 2] };
  for (const [count, sizes] of Object.entries(expectedSizes)) {
    const { state } = applyAction(
      stateWithPlayers(Number(count)),
      hostAction('draw-teams'),
      { ...CONTEXT, random: Math.random },
    );
    const { teams, players } = state;
    assert.deepEqual(teams.map(({ playerIds }) => playerIds.length).sort().reverse(), sizes);
    assert.deepEqual(
      teams.flatMap(({ playerIds }) => playerIds).sort(),
      players.map(({ id }) => id),
    );
  }
});

test('every drawn Team has a name and an icon of its own, and a color', () => {
  const { state } = applyAction(stateWithPlayers(40), hostAction('draw-teams'), CONTEXT);

  assert.equal(new Set(state.teams.map(({ name }) => name)).size, 20);
  assert.equal(new Set(state.teams.map(({ icon }) => icon)).size, 20);
  assert.ok(state.teams.every(({ color }) => color));
});

test('the draw can be repeated, and takes in who joined after the last one', () => {
  const drawn = applyAction(stateWithPlayers(4), hostAction('draw-teams'), CONTEXT).state;
  const teamOf = (state, playerId) => state.teams.find((team) => team.playerIds.includes(playerId));

  const { state: joined } = applyAction(drawn, joinAction('Atrasado', 'key-5'), CONTEXT);
  assert.equal(teamOf(joined, 'p5'), undefined);

  const { state: redrawn } = applyAction(
    joined,
    hostAction('draw-teams'),
    { ...CONTEXT, random: () => 0.99 },
  );
  assert.ok(teamOf(redrawn, 'p5'));
  assert.notDeepEqual(teamOf(redrawn, 'p1').playerIds, teamOf(drawn, 'p1').playerIds);
});

test('Teams cannot be drawn without two Players, nor by a phone', () => {
  const alone = applyAction(stateWithPlayers(1), hostAction('draw-teams'), CONTEXT);
  assert.equal(alone.reason, 'invalid');
  assert.ok(alone.message);

  const actor = { kind: 'player', playerId: 'p1' };
  const fromPhone = { ...hostAction('draw-teams'), actor };
  assert.equal(applyAction(stateWithPlayers(4), fromPhone, CONTEXT).reason, 'forbidden');
});

/** @param {number} count @returns {import('../src/game/state.js').GameState} */
function stateWithTeams(count) {
  return applyAction(stateWithPlayers(count), hostAction('draw-teams'), CONTEXT).state;
}

test('starting the Match draws the order of the Teams and gives the first one the turn', () => {
  const before = stateWithTeams(7);
  const firstTeams = new Set();

  for (const luck of [0, 0.5, 0.99]) {
    const outcome = applyAction(before, hostAction('start-match'), {
      ...CONTEXT,
      random: () => luck,
    });
    assert.equal(outcome.accepted, true);

    const { match, turn, teams } = outcome.state;
    assert.equal(match.phase, 'in-progress');
    assert.deepEqual(turn, {
      number: 1,
      phase: 'awaiting-category-roll',
      teamId: teams[0].id,
      performerId: teams[0].playerIds[0],
      category: null,
      card: null,
      endsAt: null,
    });
    const byId = (one, other) => one.id.localeCompare(other.id);
    assert.deepEqual([...teams].sort(byId), before.teams);
    firstTeams.add(teams[0].id);
  }
  assert.ok(firstTeams.size > 1);
});

test('the Match does not start while something is missing, and says what', () => {
  const { state: withLatecomer } = applyAction(
    stateWithTeams(4),
    joinAction('Atrasado', 'key-5'),
    CONTEXT,
  );
  const drawn = stateWithTeams(4);
  const [first, second] = drawn.teams;
  // Four Players, all in a Team, so that the small Team is the only thing missing.
  const withLonePlayer = {
    ...drawn,
    teams: [
      { ...first, playerIds: [...first.playerIds, second.playerIds[1]] },
      { ...second, playerIds: [second.playerIds[0]] },
    ],
  };

  const cases = [
    [stateWithPlayers(0), /4 Jogadores/],
    [stateWithTeams(3), /4 Jogadores/],
    [stateWithPlayers(4), /Sorteie as Equipes/],
    [{ ...drawn, teams: [first] }, /2 Equipes/],
    [withLatecomer, /Sem Equipe: Atrasado/],
    [withLonePlayer, /Equipe Azul precisa/],
  ];
  for (const [state, message] of cases) {
    const outcome = applyAction(state, hostAction('start-match'), CONTEXT);
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, message);
    assert.equal(outcome.state, state);
  }
});

test('once the Match starts, Teams are not drawn and it does not start again', () => {
  const { state } = applyAction(stateWithTeams(4), hostAction('start-match'), CONTEXT);

  const repeated = applyAction(state, hostAction('start-match'), CONTEXT);
  assert.equal(repeated.reason, 'stale');

  const now = { turn: 1, phase: 'awaiting-category-roll' };
  for (const type of ['draw-teams', 'start-match']) {
    assert.equal(applyAction(state, hostAction(type, now), CONTEXT).reason, 'invalid');
  }
});

test('who joins during the Match has no Team', () => {
  const { state } = applyAction(stateWithTeams(4), hostAction('start-match'), CONTEXT);
  const late = { ...joinAction('Atrasado', 'key-5'), turn: 1, phase: 'awaiting-category-roll' };
  const joined = applyAction(state, late, CONTEXT);

  assert.equal(joined.accepted, true);
  assert.deepEqual(joined.state.teams, state.teams);
});

/** @returns {import('../src/game/state.js').GameState} Two Teams, waiting for the first roll. */
function startedMatch() {
  return applyAction(stateWithTeams(4), hostAction('start-match'), CONTEXT).state;
}

/**
 * Acts as the Performer of the current Turn, unless told otherwise.
 *
 * @param {import('../src/game/state.js').GameState} state
 * @param {string} type
 * @param {{playerId?: string, turn?: number, phase?: string}} [changes]
 * @param {object} [context]
 */
function perform(state, type, { playerId = state.turn.performerId, ...moment } = {}, context) {
  const { number: turn, phase } = state.turn;
  const action = { type, actor: { kind: 'player', playerId }, turn, phase, ...moment };
  return applyAction(state, action, { ...CONTEXT, ...context });
}

/** Luck that makes a die fall on this side. */
const rolling = (side) => ({ random: () => (side - 0.5) / 6 });

test('the category roll follows the order of the die and deals a Card of that Category', () => {
  const sides = ['person-or-animal', 'object', 'action', 'hard', 'leisure', 'mix'];
  for (const [index, category] of sides.entries()) {
    const { state } = perform(startedMatch(), 'roll-category', {}, rolling(index + 1));
    assert.equal(state.turn.phase, 'card-dealt');
    assert.equal(state.turn.category, category);
    assert.equal(state.turn.card, `secret-${category}-1`);
    assert.deepEqual(state.usedCards, { [category]: [`secret-${category}-1`] });
  }
});

test('only the Performer rolls for the Category', () => {
  const state = startedMatch();
  for (const { id } of state.players.filter(({ id }) => id !== state.turn.performerId)) {
    const outcome = perform(state, 'roll-category', { playerId: id });
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, /Só quem atua/);
  }
});

test('without a Deck the roll is refused and says why', () => {
  const outcome = perform(startedMatch(), 'roll-category', {}, { deck: null });
  assert.equal(outcome.accepted, false);
  assert.match(outcome.message, /Baralho/);
});

/** @param {number} [side] - Of the category die. */
function dealtTurn(side = 1, state = startedMatch()) {
  return perform(state, 'roll-category', {}, rolling(side)).state;
}

test('the time only starts at "Iniciar": 60 seconds, or 90 when it is Difícil', () => {
  for (const side of [1, 2, 3, 4, 5, 6]) {
    const dealt = dealtTurn(side);
    assert.equal(dealt.turn.endsAt, null);

    const { state } = perform(dealt, 'start-time', {}, { now: 5_000 });
    assert.equal(state.turn.phase, 'time-running');
    assert.equal(state.turn.endsAt, 5_000 + (side === 4 ? 90_000 : 60_000));
  }
});

test('the end of the time comes from the clock, not from a phone', () => {
  const { state: running } = perform(dealtTurn(), 'start-time');
  assert.equal(perform(running, 'end-time').reason, 'forbidden');

  const { state } = endTime(running);
  assert.equal(state.turn.phase, 'awaiting-result');
  assert.equal(state.turn.card, running.turn.card);
});

/** @param {import('../src/game/state.js').GameState} state - With the time running. */
function endTime(state) {
  const { number: turn, phase } = state.turn;
  return applyAction(state, { type: 'end-time', actor: { kind: 'clock' }, turn, phase }, CONTEXT);
}

/** @param {import('../src/game/state.js').GameState} [state] - Waiting for a category roll. */
function runningTurn(state) {
  return perform(dealtTurn(1, state), 'start-time').state;
}

/**
 * Rolls the movement die for the Team that just got it right.
 *
 * @param {import('../src/game/state.js').GameState} state
 * @param {number} [side]
 * @param {string} [playerId] - The Performer, unless told otherwise.
 */
function rollMovement(state, side = 1, playerId) {
  return perform(state, 'roll-movement', { playerId }, rolling(side));
}

/** @param {import('../src/game/state.js').GameState} state @param {number} side */
function playCorrectTurn(state, side) {
  return rollMovement(perform(runningTurn(state), 'mark-correct').state, side).state;
}

test('"Acertaram!" stops the time, reveals the Card and gives the Team the movement die', () => {
  const running = runningTurn();
  const { accepted, state } = perform(running, 'mark-correct');

  assert.equal(accepted, true);
  assert.deepEqual(state.lastResult, {
    teamId: running.turn.teamId,
    category: 'person-or-animal',
    card: 'secret-person-or-animal-1',
    correct: true,
    movementRoll: null,
    effect: null,
  });
  assert.deepEqual(state.turn, {
    ...running.turn,
    phase: 'awaiting-movement-roll',
    category: null,
    card: null,
    endsAt: null,
  });
  assert.deepEqual(state.teams.map(({ position }) => position), [0, 0]);
});

test('the movement roll moves the Pawn from the start and passes the turn', () => {
  const { state: correct } = perform(runningTurn(), 'mark-correct');
  const [first, second] = correct.teams;
  const { accepted, state } = rollMovement(correct, 3);

  assert.equal(accepted, true);
  assert.deepEqual(state.teams.map(({ position }) => position), [3, 0]);
  assert.deepEqual(state.lastResult, { ...correct.lastResult, movementRoll: 3 });
  assert.equal(state.lastResult.teamId, first.id);
  assert.deepEqual(state.turn, {
    number: 1,
    phase: 'turn-done',
    teamId: second.id,
    performerId: second.playerIds[0],
    category: null,
    card: null,
    endsAt: null,
  });
});

test('with the time up, the Performer chooses between "Acertou" and "Errou"', () => {
  const timeUp = endTime(runningTurn()).state;
  const choices = [
    ['mark-correct', true, 'awaiting-movement-roll'],
    ['mark-wrong', false, 'turn-done'],
  ];
  for (const [type, correct, phase] of choices) {
    const { state } = perform(timeUp, type);
    assert.equal(state.turn.phase, phase);
    assert.equal(state.lastResult.correct, correct);
  }
});

test('"Errou" is not accepted while the time runs', () => {
  const outcome = perform(runningTurn(), 'mark-wrong');
  assert.equal(outcome.reason, 'invalid');
});

test('an "Acertaram!" that arrives right after the end of the time counts', () => {
  const running = runningTurn();
  const timeUp = endTime(running).state;
  const late = { phase: 'time-running' };

  const { state } = perform(timeUp, 'mark-correct', late);
  assert.equal(state.lastResult.correct, true);

  // Only for that button, from the same Turn, and while nothing is marked.
  assert.equal(perform(timeUp, 'mark-wrong', late).reason, 'stale');
  assert.equal(perform(timeUp, 'mark-correct', { ...late, turn: 0 }).reason, 'stale');
  assert.equal(perform(timeUp, 'mark-correct', { phase: 'card-dealt' }).reason, 'stale');
  assert.equal(perform(state, 'mark-correct', late).reason, 'stale');
});

test('only the Performer starts the time and marks the result', () => {
  const dealt = dealtTurn();
  const timeUp = endTime(runningTurn()).state;
  const steps = [
    [dealt, 'start-time'],
    [runningTurn(), 'mark-correct'],
    [timeUp, 'mark-correct'],
    [timeUp, 'mark-wrong'],
  ];
  for (const [state, type] of steps) {
    const [, partnerId] = state.teams[0].playerIds;
    assert.match(perform(state, type, { playerId: partnerId }).message, /Só quem atua/);
  }
});

test('the revealed Card stays until the next "Iniciar"', () => {
  const done = playCorrectTurn(startedMatch(), 1);
  const dealt = dealtTurn(2, done);
  assert.equal(dealt.turn.number, 2);
  assert.deepEqual(dealt.lastResult, done.lastResult);

  assert.equal(perform(dealt, 'start-time').state.lastResult, null);
});

test('Teams take turns in order, and the Performer rotates within each Team', () => {
  let state = applyAction(stateWithTeams(5), hostAction('start-match'), CONTEXT).state;
  const [first, second] = state.teams;
  const performers = [];
  for (let turn = 1; turn <= 8; turn++) {
    assert.equal(state.turn.teamId, (turn % 2 === 1 ? first : second).id);
    performers.push(state.turn.performerId);
    state = playCorrectTurn(state, 1);
  }

  const inTurns = (team) => [0, 1, 2, 3].map((lap) => team.playerIds[lap % team.playerIds.length]);
  assert.deepEqual(performers.filter((_, index) => index % 2 === 0), inTurns(first));
  assert.deepEqual(performers.filter((_, index) => index % 2 === 1), inTurns(second));
});

test('anyone in the Team that advances may roll for movement, and nobody else', () => {
  const { state: correct } = perform(runningTurn(), 'mark-correct');
  const [mine, other] = correct.teams;
  for (const playerId of mine.playerIds) {
    assert.equal(rollMovement(correct, 3, playerId).state.teams[0].position, 3);
  }
  for (const playerId of other.playerIds) {
    const outcome = rollMovement(correct, 3, playerId);
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, /Só a Equipe que acertou/);
  }
});

test('only the first movement roll counts', () => {
  const { state: correct } = perform(runningTurn(), 'mark-correct');
  const [performerId, partnerId] = correct.teams[0].playerIds;
  const { state } = rollMovement(correct, 2, partnerId);

  const drawnAt = { playerId: performerId, phase: 'awaiting-movement-roll' };
  const second = perform(state, 'roll-movement', drawnAt, rolling(6));
  assert.equal(second.reason, 'stale');
  assert.deepEqual(second.state.teams.map(({ position }) => position), [2, 0]);
});

test('there is no movement roll before the result, nor after a wrong one', () => {
  const timeUp = endTime(runningTurn()).state;
  const { state: wrong } = perform(timeUp, 'mark-wrong');
  assert.deepEqual(wrong.teams.map(({ position }) => position), [0, 0]);
  for (const state of [startedMatch(), dealtTurn(), runningTurn(), timeUp, wrong]) {
    assert.equal(rollMovement(state).reason, 'invalid');
  }
});

/** Two Teams, the first one at this position and with the movement die in hand. */
function aboutToMoveFrom(position) {
  const { state } = perform(runningTurn(), 'mark-correct');
  const [first, second] = state.teams;
  return { ...state, teams: [{ ...first, position }, { ...second, position: 5 }] };
}

test('reaching or passing the finish ends the Match at once, and the Team wins', () => {
  for (const [position, side] of [[16, 4], [19, 6]]) {
    const before = aboutToMoveFrom(position);
    const { accepted, state } = rollMovement(before, side);

    assert.equal(accepted, true);
    assert.deepEqual(state.match, { phase: 'finished', winnerId: before.teams[0].id });
    assert.deepEqual(state.teams.map((team) => team.position), [20, 5]);
    assert.equal(state.lastResult.movementRoll, side);
    assert.deepEqual(state.turn, {
      number: 1,
      phase: null,
      teamId: null,
      performerId: null,
      category: null,
      card: null,
      endsAt: null,
    });
  }
});

test('stopping one Space before the finish does not win', () => {
  const { state } = rollMovement(aboutToMoveFrom(16), 3);
  assert.deepEqual(state.match, { phase: 'in-progress', winnerId: null });
  assert.equal(state.turn.phase, 'turn-done');
});

test('nobody plays after the Match is over', () => {
  const { state } = rollMovement(aboutToMoveFrom(19), 1);
  const [{ playerIds: [playerId] }] = state.teams;
  for (const phase of ['turn-done', 'awaiting-movement-roll']) {
    assert.equal(perform(state, 'roll-category', { playerId, phase }).reason, 'stale');
  }
  for (const type of ['roll-category', 'start-time', 'mark-correct', 'mark-wrong', 'roll-movement']) {
    assert.equal(perform(state, type, { playerId, phase: 'finished' }).reason, 'invalid');
  }
});

test('"avance 2" and "volte 2" move the Pawn 2 more Spaces, where the PRD puts them', () => {
  const landings = [
    [1, 3, 'advance-2', 4, 6],
    [11, 1, 'advance-2', 12, 14],
    [6, 2, 'go-back-2', 8, 6],
    [14, 3, 'go-back-2', 17, 15],
  ];
  for (const [from, side, type, space, position] of landings) {
    const { state } = rollMovement(aboutToMoveFrom(from), side);
    assert.equal(state.teams[0].position, position);
    assert.deepEqual(state.lastResult.effect, { type, space });
    assert.equal(state.lastResult.movementRoll, side);
    assert.equal(state.turn.phase, 'turn-done');
  }
});

test('an effect never opens another one', () => {
  const specialSpaces = [
    { type: 'advance-2', space: 3 },
    { type: 'go-back-2', space: 5 },
  ];
  const board = { size: 20, specialSpaces };
  const moved = (position, spaces) => movePawn({ position }, spaces, board);

  assert.deepEqual(moved(0, 3), { team: { position: 5 }, effect: specialSpaces[0] });
  assert.deepEqual(moved(0, 5), { team: { position: 3 }, effect: specialSpaces[1] });
});

test('"volte 2" stops at the start', () => {
  const board = { size: 20, specialSpaces: [{ type: 'go-back-2', space: 1 }] };
  assert.equal(movePawn({ position: 0 }, 1, board).team.position, 0);
});

test('reaching or passing the finish by "avance 2" counts as finishing', () => {
  for (const space of [18, 19]) {
    const board = { size: 20, specialSpaces: [{ type: 'advance-2', space }] };
    const { team } = movePawn({ position: 17 }, space - 17, board);
    assert.equal(team.position, 20);
    assert.equal(hasFinished(team), true);
  }
});
