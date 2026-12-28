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

test('every drawn Team has a name of its own and a color', () => {
  const { state } = applyAction(stateWithPlayers(40), hostAction('draw-teams'), CONTEXT);

  assert.equal(new Set(state.teams.map(({ name }) => name)).size, 20);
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
