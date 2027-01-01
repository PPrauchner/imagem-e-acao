/**
 * @file Test point 1: the Game, driven by action sequences with controlled luck and time.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hasFinished, movePawn } from '../src/game/board.js';
import { applyAction } from '../src/game/game.js';
import { createIdleTurn, createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };
const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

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

test('the 16th Player joins, and the 17th is refused and told why', () => {
  const state = stateWithPlayers(16);
  assert.equal(state.players.length, 16);

  const late = applyAction(state, joinAction('Ana', 'late'), CONTEXT);
  assert.deepEqual([late.accepted, late.reason], [false, 'invalid']);
  assert.match(late.message, /já tem 16 Jogadores/);
});

test('with 16 Players, who comes back is pointed to "Sou eu", which gives their place back', () => {
  const state = stateWithPlayers(16);
  assert.equal(applyAction(state, joinAction('Pessoa 3', 'new'), CONTEXT).reason, 'name-in-use');

  const claim = { ...joinAction('Pessoa 3', 'new'), type: 'claim' };
  const { accepted, state: claimed } = applyAction(state, claim, CONTEXT);
  assert.equal(accepted, true);
  assert.equal(claimed.players.length, 16);
  assert.deepEqual(claimed.players[2], { id: 'p3', name: 'Pessoa 3', token: 'new' });
});

test('removing one of the 16 Players opens one place', () => {
  const removal = { type: 'remove-player', actor: { kind: 'host' }, ...PREPARATION, playerId: 'p3' };
  const { state } = applyAction(stateWithPlayers(16), removal, CONTEXT);

  const joined = applyAction(state, joinAction('Ana', 'key-a'), CONTEXT);
  assert.equal(joined.accepted, true);
  assert.equal(joined.state.players.at(-1).name, 'Ana');
  assert.equal(applyAction(joined.state, joinAction('Beto', 'key-b'), CONTEXT).accepted, false);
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
  const { state } = applyAction(stateWithPlayers(16), hostAction('draw-teams'), CONTEXT);

  assert.equal(new Set(state.teams.map(({ name }) => name)).size, 8);
  assert.equal(new Set(state.teams.map(({ icon }) => icon)).size, 8);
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
      allPlay: false,
      teamId: teams[0].id,
      performerId: teams[0].playerIds[0],
      category: null,
      card: null,
      cardSwapped: false,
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

  const now = { turn: 1, phase: 'awaiting-category-roll', allPlay: false };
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

/** What the Host sends to choose the size of the Board. */
function chooseSize(state, size) {
  return applyAction(state, { ...hostAction('choose-board-size'), size }, CONTEXT);
}

test('the Host chooses a Board of 20, 30 or 40 Spaces, and it starts with 20', () => {
  const state = createInitialState();
  assert.equal(state.boardSize, 20);
  for (const size of [30, 40, 20]) assert.equal(chooseSize(state, size).state.boardSize, size);
  for (const size of [25, '30', undefined, null]) {
    const refused = chooseSize(state, size);
    assert.equal(refused.reason, 'invalid');
    assert.match(refused.message, /20, 30 ou 40/);
  }
});

test('the size of the Board does not change once the Match starts', () => {
  const { state: chosen } = chooseSize(stateWithTeams(4), 30);
  const { state } = applyAction(chosen, hostAction('start-match'), CONTEXT);
  assert.equal(state.boardSize, 30);

  const late = chooseSize(state, 40);
  assert.equal(late.reason, 'stale');
  const now = { ...hostAction('choose-board-size', currentMoment(state)), size: 40 };
  const refused = applyAction(state, now, CONTEXT);
  assert.equal(refused.reason, 'invalid');
  assert.match(refused.message, /antes do início/);
  assert.equal(refused.state.boardSize, 30);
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
 * @param {{playerId?: string, turn?: number, phase?: string, allPlay?: boolean,
 *   teamId?: string}} [changes]
 * @param {object} [context]
 */
function perform(state, type, { playerId = state.turn.performerId, ...moment } = {}, context) {
  const actor = { kind: 'player', playerId };
  const action = { type, actor, ...currentMoment(state), ...moment };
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

test('the Performer swaps the Card for another of the same Category, and both count as used', () => {
  const { accepted, state } = perform(dealtTurn(4), 'swap-card');

  assert.equal(accepted, true);
  assert.equal(state.turn.phase, 'card-dealt');
  assert.equal(state.turn.category, 'hard');
  assert.equal(state.turn.card, 'secret-hard-2');
  assert.deepEqual(state.usedCards, { hard: ['secret-hard-1', 'secret-hard-2'] });
});

test('the Card is swapped once, before "Iniciar" and only by the Performer', () => {
  const dealt = dealtTurn();
  const { state: swapped } = perform(dealt, 'swap-card');
  const again = perform(swapped, 'swap-card');
  assert.equal(again.reason, 'invalid');
  assert.match(again.message, /já foi trocada/);

  const { state: running } = perform(dealt, 'start-time');
  assert.equal(perform(startedMatch(), 'swap-card').reason, 'invalid');
  assert.equal(perform(running, 'swap-card').reason, 'invalid');
  assert.equal(perform(running, 'swap-card', { phase: 'card-dealt' }).reason, 'stale');

  for (const { id } of dealt.players.filter(({ id }) => id !== dealt.turn.performerId)) {
    assert.match(perform(dealt, 'swap-card', { playerId: id }).message, /Só quem atua/);
  }
});

test('each Turn has a swap of its own, and the result reveals only the Card played', () => {
  const { state: swapped } = perform(dealtTurn(), 'swap-card');
  const { state: running } = perform(swapped, 'start-time');
  const { state: done } = perform(endTime(running).state, 'mark-wrong');
  assert.equal(done.lastResult.card, 'secret-person-or-animal-2');

  const next = dealtTurn(1, done);
  assert.equal(next.turn.card, 'secret-person-or-animal-3');
  const { accepted, state } = perform(next, 'swap-card');
  assert.equal(accepted, true);
  assert.equal(state.turn.card, 'secret-person-or-animal-4');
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
  const action = { type: 'end-time', actor: { kind: 'clock' }, ...currentMoment(state) };
  return applyAction(state, action, CONTEXT);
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
    cardSwapped: false,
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
    allPlay: false,
    teamId: second.id,
    performerId: second.playerIds[0],
    category: null,
    card: null,
    cardSwapped: false,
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
function aboutToMoveFrom(position, boardSize = 20) {
  const running = runningTurn({ ...startedMatch(), boardSize });
  const [first, second] = running.teams;
  const teams = [{ ...first, position }, { ...second, position: 5 }];
  return perform({ ...running, teams }, 'mark-correct').state;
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
      allPlay: false,
      teamId: null,
      performerId: null,
      category: null,
      card: null,
      cardSwapped: false,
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

test('Boards of 30 and 40 Spaces have more Special Spaces, where the PRD puts them', () => {
  const boards = {
    30: { 'advance-2': [4, 13, 22], 'go-back-2': [8, 18, 27], 'all-play': [6, 15, 24] },
    40: {
      'advance-2': [4, 13, 22, 31],
      'go-back-2': [8, 18, 27, 37],
      'all-play': [6, 15, 24, 34],
    },
  };
  for (const [size, spacesByType] of Object.entries(boards)) {
    for (let space = 1; space < size; space++) {
      const { state } = rollMovement(aboutToMoveFrom(space - 1, Number(size)), 1);
      const [type] = Object.entries(spacesByType).find(([, spaces]) => spaces.includes(space)) ?? [];
      assert.deepEqual(state.lastResult.effect, type ? { type, space } : null);
    }
  }
});

test('the finish is the last Space of the chosen Board', () => {
  for (const size of [30, 40]) {
    const short = rollMovement(aboutToMoveFrom(size - 2, size), 1).state;
    assert.equal(short.match.phase, 'in-progress');
    const { state } = rollMovement(aboutToMoveFrom(size - 2, size), 5);
    assert.equal(state.match.phase, 'finished');
    assert.equal(state.teams[0].position, size);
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
    assert.equal(hasFinished(team, board.size), true);
  }
});

/**
 * Two Teams, the first one just landed on this "todos jogam" Space.
 *
 * @param {number} [space]
 */
function landedOnAllPlay(space = 6) {
  return rollMovement(aboutToMoveFrom(space - 1), 1).state;
}

test('landing on "todos jogam" starts the challenge at once, with the next Performer', () => {
  for (const space of [6, 14]) {
    const before = aboutToMoveFrom(space - 1);
    const [{ id, playerIds: [first, second] }] = before.teams;
    const { state } = rollMovement(before, 1);

    assert.equal(state.teams[0].position, space);
    assert.deepEqual(state.lastResult.effect, { type: 'all-play', space });
    assert.equal(state.turn.number, before.turn.number);
    assert.equal(state.turn.phase, 'awaiting-category-roll');
    assert.equal(state.turn.teamId, id);
    assert.equal(state.turn.performerId, second);
    assert.deepEqual(state.teams[0].playerIds, [second, first]);
  }
});

/** Marks which Team was the first to get it right in "Todos jogam". */
function markFirst(state, teamId, moment) {
  return perform(state, 'mark-correct', { ...moment, teamId });
}

test('the challenge has a category die and time of its own, played by its Performer', () => {
  const landed = landedOnAllPlay();
  const [previousPerformerId] = landed.teams[0].playerIds.slice(-1);
  const tooLate = perform(landed, 'roll-category', { playerId: previousPerformerId });
  assert.match(tooLate.message, /Só quem atua/);

  const dealt = dealtTurn(4, landed);
  assert.equal(dealt.turn.category, 'hard');
  assert.equal(dealt.turn.number, landed.turn.number);
  assert.deepEqual(dealt.lastResult, landed.lastResult);

  const { state: running } = perform(dealt, 'start-time', {}, { now: 5_000 });
  assert.equal(running.turn.endsAt, 95_000);
  assert.equal(running.lastResult, null);
});

test('the challenge has a swap of its own, even if the Card of the Turn was swapped', () => {
  const swapped = perform(dealtTurn(), 'swap-card').state;
  const correct = perform(perform(swapped, 'start-time').state, 'mark-correct').state;
  const landed = rollMovement(correct, 6).state;
  assert.equal(landed.turn.allPlay, true);

  const { accepted, state } = perform(dealtTurn(1, landed), 'swap-card');
  assert.equal(accepted, true);
  assert.equal(state.turn.allPlay, true);
  assert.equal(perform(state, 'swap-card').reason, 'invalid');
});

test('in the challenge, the Performer says which Team got it right first, even their own', () => {
  const running = runningTurn(landedOnAllPlay());
  for (const { id } of running.teams) {
    const { accepted, state } = markFirst(running, id);
    assert.equal(accepted, true);
    assert.equal(state.turn.phase, 'awaiting-movement-roll');
    assert.equal(state.lastResult.teamId, id);
    assert.equal(state.lastResult.correct, true);
  }
  for (const teamId of [undefined, null, 't9']) {
    const refused = markFirst(running, teamId);
    assert.equal(refused.reason, 'invalid');
    assert.match(refused.message, /qual Equipe/);
  }
});

test('outside the challenge, a Team sent along changes nothing', () => {
  const running = runningTurn();
  const { state } = markFirst(running, running.teams[1].id);
  assert.equal(state.lastResult.teamId, running.turn.teamId);
});

test('only the Team that got it right rolls and advances in the challenge', () => {
  const running = runningTurn(landedOnAllPlay());
  const [landed, winner] = running.teams;
  const { state: correct } = markFirst(running, winner.id);

  for (const playerId of landed.playerIds) {
    assert.match(rollMovement(correct, 1, playerId).message, /Só a Equipe que acertou/);
  }
  for (const playerId of winner.playerIds) {
    const { state } = rollMovement(correct, 1, playerId);
    assert.deepEqual(state.teams.map(({ position }) => position), [6, 6]);
  }
});

/**
 * Plays the challenge opened by the first Team, won by the second.
 *
 * @param {{position: number, side: number}} winner - Where it was and what it rolls.
 */
function playChallenge({ position, side }) {
  const running = runningTurn(landedOnAllPlay());
  const [landed, winner] = running.teams;
  const placed = { ...running, teams: [landed, { ...winner, position }] };
  const { state: correct } = markFirst(placed, winner.id);
  return { running, state: rollMovement(correct, side, winner.playerIds[0]).state };
}

test('"avance 2", "volte 2" and the finish count for the Team that wins the challenge', () => {
  const landings = [[10, 14, 'advance-2', 12], [7, 6, 'go-back-2', 8]];
  for (const [position, arrival, type, space] of landings) {
    const { state } = playChallenge({ position, side: space - position });
    assert.equal(state.teams[1].position, arrival);
    assert.deepEqual(state.lastResult.effect, { type, space });
    assert.equal(state.turn.phase, 'turn-done');
  }

  const { running, state } = playChallenge({ position: 18, side: 2 });
  assert.deepEqual(state.match, { phase: 'finished', winnerId: running.teams[1].id });
});

test('the advance of the challenge does not open another one', () => {
  const { state } = playChallenge({ position: 12, side: 2 });
  assert.equal(state.teams[1].position, 14);
  assert.equal(state.turn.phase, 'turn-done');
  assert.equal(state.turn.allPlay, false);
  // Nothing happened there, so there is nothing to announce.
  assert.equal(state.lastResult.effect, null);
});

test('"todos jogam" is not opened by where another effect takes the Pawn', () => {
  for (const from of [3, 7, 11]) {
    const { state } = rollMovement(aboutToMoveFrom(from), 1);
    assert.ok([6, 14].includes(state.teams[0].position));
    assert.equal(state.turn.phase, 'turn-done');
  }
});

test('when nobody gets the challenge right, nobody advances', () => {
  const running = runningTurn(landedOnAllPlay());
  const { state } = perform(endTime(running).state, 'mark-wrong');
  assert.equal(state.lastResult.correct, false);
  assert.equal(state.lastResult.teamId, null);
  assert.equal(state.lastResult.card, running.turn.card);
  assert.deepEqual(state.teams.map(({ position }) => position), [6, 5]);
  assert.equal(state.turn.phase, 'turn-done');
});

test('after the challenge, the order goes on from the Team that landed, whose Performer was spent', () => {
  const start = applyAction(stateWithTeams(7), hostAction('start-match'), CONTEXT).state;
  const { state: correct } = perform(runningTurn(start), 'mark-correct');
  const [first, second, third] = correct.teams;
  const { state: landed } = rollMovement(
    { ...correct, teams: [{ ...first, position: 5 }, second, third] },
    1,
  );

  const running = runningTurn(landed);
  const { state: won } = markFirst(running, third.id);
  const outcomes = [
    rollMovement(won, 1, third.playerIds[0]).state,
    perform(endTime(running).state, 'mark-wrong').state,
  ];
  for (const { turn, teams } of outcomes) {
    assert.equal(turn.allPlay, false);
    assert.equal(turn.teamId, second.id);
    assert.equal(turn.performerId, second.playerIds[0]);
    // The next one of the Team is whoever has not acted yet, or who did it first.
    const [performer, challenger, ...others] = first.playerIds;
    assert.deepEqual(teams[0].playerIds, [...others, performer, challenger]);
    assert.deepEqual(teams[2].playerIds, third.playerIds);
  }
});

test('an action drawn before the challenge does not count in it, though the phase comes back', () => {
  const beforeIt = { allPlay: false };
  const landed = landedOnAllPlay();
  assert.equal(perform(landed, 'roll-category', beforeIt).reason, 'stale');

  const running = runningTurn(landed);
  const { teamId } = running.turn;
  const timeUp = endTime(running).state;
  const { state: correct } = markFirst(running, teamId);
  assert.equal(markFirst(running, teamId, beforeIt).reason, 'stale');
  assert.equal(markFirst(timeUp, teamId, { ...beforeIt, phase: 'time-running' }).reason, 'stale');
  assert.equal(perform(timeUp, 'mark-wrong', beforeIt).reason, 'stale');
  assert.equal(perform(correct, 'roll-movement', beforeIt).reason, 'stale');

  // The tap that left as the time ran out still counts within the challenge.
  assert.equal(markFirst(timeUp, teamId, { phase: 'time-running' }).accepted, true);
});

/**
 * The Host corrects the last result.
 *
 * @param {import('../src/game/state.js').GameState} state
 * @param {{correct: boolean, teamId?: string, movementRoll?: number}} right - What should have
 *   been marked.
 */
function correctResult(state, right) {
  return applyAction(state, { ...hostAction('correct-result', currentMoment(state)), ...right }, CONTEXT);
}

/** What the Match looks like, without the number that tells old buttons apart. */
function situationOf({ match, turn, teams, lastResult }) {
  return { match, turn: { ...turn, number: null }, teams, lastResult };
}

test('the Host corrects right into wrong, and the turn is as if it had been marked so', () => {
  const timeUp = endTime(runningTurn()).state;
  const { state: marked } = perform(timeUp, 'mark-correct');
  const { state: wrong } = perform(timeUp, 'mark-wrong');

  for (const state of [marked, rollMovement(marked, 3).state, rollMovement(marked, 4).state]) {
    const outcome = correctResult(state, { correct: false });
    assert.equal(outcome.accepted, true);
    assert.deepEqual(situationOf(outcome.state), situationOf(wrong));
  }
});

test('the Host corrects wrong into right, and the Team rolls the movement die', () => {
  const timeUp = endTime(runningTurn()).state;
  const { state } = correctResult(perform(timeUp, 'mark-wrong').state, { correct: true });

  assert.deepEqual(situationOf(state), situationOf(perform(timeUp, 'mark-correct').state));
  assert.equal(rollMovement(state, 3).state.teams[0].position, 3);
});

test('the Host corrects the number rolled, with the effects of the Spaces it leads to', () => {
  // From 3: `advance-2` at 4, nothing at 5, "todos jogam" at 6, `go-back-2` at 8.
  const correct = aboutToMoveFrom(3);
  for (const marked of [1, 2, 3, 5]) {
    for (const right of [1, 2, 3, 5]) {
      const rolled = rollMovement(correct, marked).state;
      const { state } = correctResult(rolled, { correct: true, movementRoll: right });
      assert.deepEqual(situationOf(state), situationOf(rollMovement(correct, right).state));
    }
  }
});

test('the correction is accepted until the next "Iniciar", and discards the Card dealt', () => {
  const done = rollMovement(perform(runningTurn(), 'mark-correct').state, 3).state;
  const dealt = dealtTurn(2, done);
  const { state } = correctResult(dealt, { correct: true, movementRoll: 2 });

  assert.deepEqual(situationOf(state), situationOf(correctResult(done, {
    correct: true,
    movementRoll: 2,
  }).state));
  assert.equal(state.turn.card, null);
  assert.deepEqual(state.usedCards, dealt.usedCards);
  assert.equal(dealtTurn(2, state).turn.card, 'secret-object-2');

  const { state: running } = perform(dealt, 'start-time');
  for (const late of [startedMatch(), dealtTurn(), running, endTime(running).state]) {
    const outcome = correctResult(late, { correct: false });
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, /Não há resultado/);
  }
});

test('a correction gives the swap back to whoever plays after it', () => {
  const firstSwapped = perform(dealtTurn(), 'swap-card').state;
  const timeUp = endTime(perform(firstSwapped, 'start-time').state).state;
  const wrong = perform(timeUp, 'mark-wrong').state;
  const nextSwapped = perform(dealtTurn(1, wrong), 'swap-card').state;
  const right = perform(timeUp, 'mark-correct').state;

  // Neither the swap before the result nor the one of the discarded Card is left over.
  const { state: corrected } = correctResult(nextSwapped, { correct: true });
  assert.deepEqual(situationOf(corrected), situationOf(right));
  assert.deepEqual(corrected.usedCards, nextSwapped.usedCards);
  const next = dealtTurn(1, rollMovement(corrected, 3).state);
  assert.equal(perform(next, 'swap-card').accepted, true);
});

test('a result that opened "todos jogam" is corrected until the "Iniciar" of the challenge', () => {
  const before = aboutToMoveFrom(5);
  const landed = rollMovement(before, 1).state;
  const right = { correct: true, movementRoll: 2 };
  for (const state of [landed, dealtTurn(1, landed)]) {
    const corrected = correctResult(state, right).state;
    assert.deepEqual(situationOf(corrected), situationOf(rollMovement(before, 2).state));
  }
  assert.equal(correctResult(runningTurn(landed), right).reason, 'invalid');
});

test('the Host corrects which Team got the challenge right, and it keeps the number rolled', () => {
  const running = runningTurn(landedOnAllPlay());
  const [landed, other] = running.teams;
  const mark = (id) => markFirst(running, id).state;
  const roll = ({ id, playerIds }) => rollMovement(mark(id), 3, playerIds[0]).state;

  const { state } = correctResult(roll(landed), { correct: true, teamId: other.id });
  assert.deepEqual(situationOf(state), situationOf(roll(other)));

  // Before the roll, the die goes to the right Team.
  const waiting = correctResult(mark(landed.id), { correct: true, teamId: other.id }).state;
  assert.deepEqual(situationOf(waiting), situationOf(mark(other.id)));

  const nobody = perform(endTime(running).state, 'mark-wrong').state;
  const corrected = correctResult(roll(landed), { correct: false }).state;
  assert.deepEqual(situationOf(corrected), situationOf(nobody));
});

test('a victory is corrected, and a correction may give it', () => {
  const before = aboutToMoveFrom(16);
  const won = rollMovement(before, 4).state;
  const short = rollMovement(before, 3).state;
  assert.equal(won.match.phase, 'finished');

  const undone = correctResult(won, { correct: true, movementRoll: 3 }).state;
  assert.deepEqual(situationOf(undone), situationOf(short));
  assert.equal(correctResult(won, { correct: false }).state.match.winnerId, null);

  const given = correctResult(short, { correct: true, movementRoll: 4 }).state;
  assert.deepEqual(situationOf(given), situationOf(won));
});

test('a correction can be corrected, and starts again from before the marking', () => {
  const before = aboutToMoveFrom(3);
  let state = rollMovement(before, 1).state;
  for (const movementRoll of [5, 3, 2]) {
    ({ state } = correctResult(state, { correct: true, movementRoll }));
  }
  assert.deepEqual(situationOf(state), situationOf(rollMovement(before, 2).state));
});

test('buttons drawn before a correction do not count after it', () => {
  const done = rollMovement(aboutToMoveFrom(3), 2).state;
  const dealt = dealtTurn(1, done);
  const { state } = correctResult(dealt, { correct: false });

  assert.equal(perform(state, 'roll-category', currentMoment(done)).reason, 'stale');
  assert.equal(perform(dealtTurn(1, state), 'start-time', currentMoment(dealt)).reason, 'stale');
  const again = { ...hostAction('correct-result', currentMoment(dealt)), correct: true };
  assert.equal(applyAction(state, again, CONTEXT).reason, 'stale');
});

test('who joined after the marking stays in the game', () => {
  const done = rollMovement(aboutToMoveFrom(3), 2).state;
  const late = { ...joinAction('Atrasado', 'key-5'), ...currentMoment(done) };
  const joined = applyAction(done, late, CONTEXT).state;
  const { state } = correctResult(joined, { correct: false });
  assert.deepEqual(state.players, joined.players);
  assert.equal(state.nextPlayerNumber, joined.nextPlayerNumber);
});

test('a correction still works on a state that was saved and loaded', () => {
  const done = rollMovement(aboutToMoveFrom(3), 1).state;
  const right = { correct: true, movementRoll: 2 };
  const loaded = JSON.parse(JSON.stringify(done));
  assert.deepEqual(correctResult(loaded, right).state, correctResult(done, right).state);
});

test('a correction that makes no sense, or from a phone, is refused', () => {
  const waiting = aboutToMoveFrom(3);
  const done = rollMovement(waiting, 1).state;
  const challenge = markFirst(runningTurn(landedOnAllPlay()), 't1').state;
  const cases = [
    [done, {}, /acerto ou erro/],
    [done, { correct: true, movementRoll: 7 }, /1 a 6/],
    [done, { correct: true, movementRoll: '2' }, /1 a 6/],
    [waiting, { correct: true, movementRoll: 2 }, /ainda não foi lançado/],
    [challenge, { correct: true, teamId: 't9' }, /qual Equipe/],
  ];
  for (const [state, right, message] of cases) {
    const outcome = correctResult(state, right);
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, message);
  }
  assert.equal(perform(done, 'correct-result').reason, 'forbidden');
});

/**
 * The Host marks the result from the notebook.
 *
 * @param {import('../src/game/state.js').GameState} state
 * @param {'host-mark-correct' | 'host-mark-wrong'} type
 * @param {{phase?: string, turn?: number, teamId?: string}} [changes]
 */
function markAsHost(state, type, changes) {
  return applyAction(state, { ...hostAction(type, currentMoment(state)), ...changes }, CONTEXT);
}

test('the Host marks the result as the Performer would, with the time running or up', () => {
  const running = runningTurn();
  const timeUp = endTime(running).state;
  for (const state of [running, timeUp]) {
    const { state: marked } = markAsHost(state, 'host-mark-correct');
    // The whole state, so that the correction also has what it needs.
    assert.deepEqual(marked, perform(state, 'mark-correct').state);
  }
  assert.deepEqual(
    markAsHost(timeUp, 'host-mark-wrong').state,
    perform(timeUp, 'mark-wrong').state,
  );
});

test('after a foul, the Host ends the Turn as wrong with the time still running', () => {
  const running = runningTurn();
  const { accepted, state } = markAsHost(running, 'host-mark-wrong');
  assert.equal(accepted, true);
  const { state: byPerformer } = perform(endTime(running).state, 'mark-wrong');
  assert.deepEqual(situationOf(state), situationOf(byPerformer));
});

test('an "Acertaram!" of the Host that arrives right after the end of the time counts', () => {
  const timeUp = endTime(runningTurn()).state;
  const late = { phase: 'time-running' };
  assert.equal(markAsHost(timeUp, 'host-mark-correct', late).state.lastResult.correct, true);
  assert.equal(markAsHost(timeUp, 'host-mark-wrong', late).reason, 'stale');
});

test('when the Performer and the Host mark almost together, the first mark counts', () => {
  for (const state of [runningTurn(), endTime(runningTurn()).state]) {
    const drawn = currentMoment(state);
    const { state: byPerformer } = perform(state, 'mark-correct');
    for (const type of ['host-mark-correct', 'host-mark-wrong']) {
      assert.equal(markAsHost(byPerformer, type, drawn).reason, 'stale');
      const { state: byHost } = markAsHost(state, type);
      const { performerId } = state.turn;
      for (const late of ['mark-correct', 'mark-wrong']) {
        assert.equal(perform(byHost, late, { ...drawn, playerId: performerId }).reason, 'stale');
      }
    }
  }
});

test('in the challenge, the Host marks which Team got it right first, or that nobody did', () => {
  const running = runningTurn(landedOnAllPlay());
  for (const state of [running, endTime(running).state]) {
    for (const { id } of state.teams) {
      const { state: marked } = markAsHost(state, 'host-mark-correct', { teamId: id });
      assert.deepEqual(marked, markFirst(state, id).state);
    }
    assert.match(markAsHost(state, 'host-mark-correct').message, /qual Equipe/);

    const { lastResult, turn } = markAsHost(state, 'host-mark-wrong').state;
    assert.equal(lastResult.correct, false);
    assert.equal(lastResult.teamId, null);
    assert.equal(turn.phase, 'turn-done');
  }
});

test('a mark of the Host can be corrected', () => {
  const { state: marked } = markAsHost(runningTurn(), 'host-mark-wrong');
  const { state } = correctResult(marked, { correct: true });
  assert.equal(state.lastResult.correct, true);
  assert.equal(state.turn.phase, 'awaiting-movement-roll');
});

test('the Host has nothing to mark before "Iniciar" nor after the result, and no phone can', () => {
  const running = runningTurn();
  const marked = perform(running, 'mark-correct').state;
  for (const type of ['host-mark-correct', 'host-mark-wrong']) {
    for (const state of [startedMatch(), dealtTurn(), marked]) {
      assert.equal(markAsHost(state, type).reason, 'invalid');
    }
    assert.equal(perform(running, type).reason, 'forbidden');
  }
});

/** The Host asks for the rematch with a button drawn now. */
function askForRematch(state) {
  return applyAction(state, hostAction('start-rematch', currentMoment(state)), CONTEXT);
}

/** @returns {import('../src/game/state.js').GameState} Finished, with a Board of 30 Spaces. */
function finishedMatch() {
  return rollMovement(aboutToMoveFrom(29, 30), 1).state;
}

test('the rematch goes back to the preparation with the same Players, Teams and Board', () => {
  const finished = finishedMatch();
  const { accepted, state } = askForRematch(finished);

  assert.equal(accepted, true);
  assert.deepEqual(state.match, { phase: 'preparation', winnerId: null });
  assert.deepEqual(state.players, finished.players);
  assert.deepEqual(state.teams, finished.teams.map((team) => ({ ...team, position: 0 })));
  assert.equal(state.boardSize, 30);
  assert.deepEqual(state.usedCards, finished.usedCards);
  assert.equal(state.lastResult, null);
});

test('the victory can no longer be corrected once the rematch begins', () => {
  const { state } = askForRematch(finishedMatch());
  const outcome = correctResult(state, { correct: false });
  assert.equal(outcome.reason, 'invalid');
  assert.match(outcome.message, /Não há resultado/);
});

test('in the rematch, Teams and Board can change, and who arrived late gets a Team', () => {
  const finished = finishedMatch();
  const late = { ...joinAction('Atrasado', 'key-5'), ...currentMoment(finished) };
  const { state } = askForRematch(applyAction(finished, late, CONTEXT).state);
  const act = (from, type, fields) =>
    applyAction(from, { ...hostAction(type, currentMoment(from)), ...fields }, CONTEXT);

  assert.match(act(state, 'start-match').message, /Sem Equipe: Atrasado/);
  const { state: redrawn } = act(state, 'draw-teams');
  assert.deepEqual(redrawn.teams.map(({ playerIds }) => playerIds.length), [3, 2]);
  const { state: resized } = act(redrawn, 'choose-board-size', { size: 40 });
  assert.equal(resized.boardSize, 40);
  assert.equal(act(resized, 'start-match').accepted, true);
});

test('the rematch draws a new order, and the Cards of the last Match do not come back', () => {
  const { state: ready } = askForRematch(finishedMatch());
  const firstTeams = new Set();
  for (const luck of [0, 0.99]) {
    const context = { ...CONTEXT, random: () => luck };
    const action = hostAction('start-match', currentMoment(ready));
    const { state } = applyAction(ready, action, context);
    firstTeams.add(state.turn.teamId);

    assert.deepEqual(state.teams.map(({ position }) => position), [0, 0]);
    assert.equal(state.turn.performerId, state.teams[0].playerIds[0]);
    // The last Match had already dealt the first Card of this Category.
    assert.equal(dealtTurn(1, state).turn.card, 'secret-person-or-animal-2');
  }
  assert.equal(firstTeams.size, 2);
});

test('buttons of the last Match do not count in the rematch', () => {
  const first = startedMatch();
  const finished = finishedMatch();
  const { state } = askForRematch(finished);
  const { state: again } = applyAction(
    state,
    hostAction('start-match', currentMoment(state)),
    CONTEXT,
  );

  const twice = hostAction('start-rematch', currentMoment(finished));
  assert.equal(applyAction(state, twice, CONTEXT).reason, 'stale');
  assert.equal(applyAction(state, hostAction('start-match'), CONTEXT).reason, 'stale');
  assert.equal(perform(again, 'roll-category', currentMoment(first)).reason, 'stale');
});

test('the rematch waits for the end of the Match, and only the Host begins it', () => {
  for (const state of [stateWithTeams(4), startedMatch(), runningTurn()]) {
    const outcome = askForRematch(state);
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, /depois do fim da Partida/);
  }
  const fromPhone = perform(finishedMatch(), 'start-rematch', { playerId: 'p1' });
  assert.equal(fromPhone.reason, 'forbidden');
});

/** The Host taps a button drawn now. */
function actAsHostNow(state, type) {
  return applyAction(state, hostAction(type, currentMoment(state)), CONTEXT);
}

test('the Host ends the Match at any moment, with no winner', () => {
  const marked = perform(runningTurn(), 'mark-correct').state;
  for (const playing of [startedMatch(), dealtTurn(), runningTurn(), marked, landedOnAllPlay()]) {
    const { accepted, state } = actAsHostNow(playing, 'end-match');
    assert.equal(accepted, true);
    assert.deepEqual(state.match, { phase: 'finished', winnerId: null });
    assert.deepEqual(state.turn, createIdleTurn(playing.turn.number));
    assert.deepEqual(state.teams, playing.teams);
    // It is over: neither the clock nor a correction may bring it back.
    const late = { type: 'end-time', actor: { kind: 'clock' }, ...currentMoment(playing) };
    assert.equal(applyAction(state, late, CONTEXT).reason, 'stale');
    assert.match(correctResult(state, { correct: false }).message, /Não há resultado/);
    assert.equal(askForRematch(state).accepted, true);
  }
});

test('only a Match in progress is ended, and only by the Host', () => {
  for (const state of [stateWithTeams(4), finishedMatch()]) {
    const outcome = actAsHostNow(state, 'end-match');
    assert.equal(outcome.reason, 'invalid');
    assert.match(outcome.message, /em andamento/);
  }
  assert.equal(perform(startedMatch(), 'end-match').reason, 'forbidden');
});

test('"Continuar" with the time running goes back to the Card dealt, also in "Todos jogam"', () => {
  for (const dealt of [dealtTurn(), dealtTurn(4, landedOnAllPlay())]) {
    const running = perform(dealt, 'start-time').state;
    const { state } = actAsHostNow(running, 'resume-match');
    assert.deepEqual(state.turn, dealt.turn);
    assert.deepEqual(state.usedCards, dealt.usedCards);

    const { endsAt } = perform(state, 'start-time', {}, { now: 500_000 }).state.turn;
    assert.equal(endsAt, 500_000 + (dealt.turn.category === 'hard' ? 90_000 : 60_000));
  }
});

test('"Continuar" in any other phase changes nothing', () => {
  const timeUp = endTime(runningTurn()).state;
  for (const before of [startedMatch(), dealtTurn(), timeUp, landedOnAllPlay(), finishedMatch()]) {
    assert.deepEqual(actAsHostNow(before, 'resume-match').state, before);
  }
});

test('starting over forgets everything, at any moment, and old buttons no longer count', () => {
  const joined = stateWithPlayers(4);
  for (const before of [joined, startedMatch(), runningTurn(), landedOnAllPlay(), finishedMatch()]) {
    const { accepted, state } = actAsHostNow(before, 'start-over');
    assert.equal(accepted, true);
    const number = before.turn.number + 1;
    assert.deepEqual(state, { ...createInitialState(), turn: createIdleTurn(number) });
    const late = hostAction('draw-teams', currentMoment(before));
    assert.equal(applyAction(state, late, CONTEXT).reason, 'stale');
  }
  assert.equal(perform(startedMatch(), 'start-over').reason, 'forbidden');
});
