/** @file The free choice of Teams: test point 1, the Game. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyAction } from '../src/game/game.js';
import { createInitialState, currentMoment } from '../src/game/state.js';
import { TURN_DURATIONS } from '../src/game/turn-actions.js';
import { fakeDeck } from './support/fake-deck.js';

const CONTEXT = { random: () => 0, now: 0, deck: fakeDeck, turnDurations: TURN_DURATIONS };

/** Sends an action drawn now. */
function attempt(state, actor, type, fields) {
  return applyAction(state, { type, actor, ...currentMoment(state), ...fields }, CONTEXT);
}

const byHost = (state, type, fields) => attempt(state, { kind: 'host' }, type, fields);
const choose = (state, playerId, teamId) =>
  attempt(state, { kind: 'player', playerId }, 'choose-team', { teamId });

/** The state after an action that must be accepted. */
function done({ accepted, message, state }) {
  assert.equal(accepted, true, message);
  return state;
}

function join(state, count = 1) {
  let joined = state;
  for (let added = 0; added < count; added++) {
    const number = joined.nextPlayerNumber;
    const fields = { name: `Pessoa ${number}`, token: `key-${number}` };
    joined = done(attempt(joined, { kind: 'guest' }, 'join', fields));
  }
  return joined;
}

const setFreeChoice = (state, enabled) => done(byHost(state, 'set-free-choice', { enabled }));
const membersOf = ({ teams }) => teams.map(({ playerIds }) => playerIds);

/** @param {number} count - How many Players are in, with the free choice on. */
function choosing(count) {
  return setFreeChoice(join(createInitialState(), count), true);
}

/** Everyone in `choices` goes to the Team written next to them. */
function chooseAll(state, choices) {
  return Object.entries(choices).reduce(
    (current, [playerId, teamId]) => done(choose(current, playerId, teamId)),
    state,
  );
}

test('with the free choice on, each Player chooses a Team, and may change', () => {
  let state = choosing(4);
  assert.deepEqual(membersOf(state), [[], []]);
  state = chooseAll(state, { p1: 't2', p2: 't2', p3: 't1' });
  assert.deepEqual(membersOf(state), [['p3'], ['p1', 'p2']]);

  state = done(choose(state, 'p1', 't1'));
  assert.deepEqual(membersOf(state), [['p3', 'p1'], ['p2']]);
  assert.deepEqual(membersOf(done(choose(state, 'p3', 't1'))), membersOf(state), 'a second tap');
});

test('there is one Team for every 2 Players, rounded down, as they come and go', () => {
  let state = choosing(0);
  const counts = [];
  for (let players = 1; players <= 7; players++) {
    state = join(state);
    counts.push(state.teams.length);
  }
  assert.deepEqual(counts, [0, 1, 1, 2, 2, 3, 3]);
  assert.equal(new Set(state.teams.map(({ id }) => id)).size, 3);
  assert.equal(new Set(state.teams.map(({ name }) => name)).size, 3);

  // From 7 to 5 Players: the Team that goes is the one with the fewest people.
  state = chooseAll(state, { p1: 't1', p2: 't1', p3: 't3', p4: 't2', p5: 't2' });
  const remove = (from, playerId) => done(byHost(from, 'remove-player', { playerId }));
  state = remove(remove(state, 'p7'), 'p6');
  assert.deepEqual(membersOf(state), [['p1', 'p2'], ['p4', 'p5']]);
  assert.match(state.players.map(({ id }) => id).join(), /p3/);

  // The next Team takes the place left, and a Team everyone left stays to be chosen.
  state = join(state);
  assert.deepEqual(state.teams.map(({ id }) => id), ['t1', 't2', 't3']);
  state = chooseAll(state, { p1: 't2', p2: 't2' });
  assert.deepEqual(membersOf(state)[0], []);
});

test('the minimum to start still holds with the free choice', () => {
  const start = (state) => byHost(state, 'start-match');
  const all = choosing(5);
  const cases = [
    [choosing(3), /4 Jogadores/],
    [chooseAll(all, { p1: 't1', p2: 't1', p3: 't2', p4: 't2' }), /Sem Equipe: Pessoa 5/],
    [chooseAll(all, { p1: 't1', p2: 't1', p3: 't1', p4: 't1', p5: 't2' }), /Equipe Azul precisa/],
    [chooseAll(all, { p1: 't1', p2: 't1', p3: 't1', p4: 't1', p5: 't1' }), /Equipe Azul precisa/],
  ];
  for (const [state, message] of cases) {
    const refused = start(state);
    assert.equal(refused.reason, 'invalid');
    assert.match(refused.message, message);
    assert.doesNotMatch(refused.message, /Sorteie/, 'there is no draw to repeat');
  }
  const ready = chooseAll(all, { p1: 't1', p2: 't1', p3: 't2', p4: 't2', p5: 't2' });
  assert.equal(done(start(ready)).match.phase, 'in-progress');
});

test('the free choice takes the place of the draw, and the other way round', () => {
  const drawn = done(byHost(join(createInitialState(), 6), 'draw-teams'));
  const free = setFreeChoice(drawn, true);
  assert.deepEqual(membersOf(free), [[], [], []]);
  assert.match(byHost(free, 'draw-teams').message, /Desligue a escolha livre/);

  const chosen = chooseAll(free, { p1: 't1', p2: 't1', p3: 't2' });
  assert.deepEqual(setFreeChoice(chosen, true), chosen, 'a second tap undoes no choice');
  const off = setFreeChoice(chosen, false);
  assert.deepEqual(membersOf(off), [['p1', 'p2'], ['p3']]);
  assert.match(choose(off, 'p4', 't2').message, /desligada/);
  assert.deepEqual(membersOf(done(byHost(off, 'draw-teams'))).map(({ length }) => length), [2, 2, 2]);
});

test('the choice is only taken from a Player, for a Team that exists, before the start', () => {
  const state = choosing(4);
  assert.match(choose(state, 'p1', 't9').message, /não existe mais/);
  assert.equal(byHost(state, 'choose-team', { teamId: 't1' }).reason, 'forbidden');
  const actor = { kind: 'player', playerId: 'p1' };
  assert.equal(attempt(state, actor, 'set-free-choice', { enabled: false }).reason, 'forbidden');
  assert.equal(byHost(state, 'set-free-choice', { enabled: 'yes' }).reason, 'invalid');

  const ready = chooseAll(state, { p1: 't1', p2: 't1', p3: 't2', p4: 't2' });
  const started = done(byHost(ready, 'start-match'));
  assert.match(choose(started, 'p1', 't2').message, /antes do início/);
  assert.match(byHost(started, 'set-free-choice', { enabled: false }).message, /antes do início/);
  const joined = join(started, 2);
  assert.deepEqual(joined.teams, started.teams, 'who arrives late only watches');
  assert.equal(choose(joined, 'p5', 't1').reason, 'invalid');
});

test('the rematch keeps the free choice and the Teams, with a new one for who arrived late', () => {
  const ready = chooseAll(choosing(4), { p1: 't1', p2: 't1', p3: 't2', p4: 't2' });
  const ended = done(byHost(join(done(byHost(ready, 'start-match')), 2), 'end-match'));
  const rematch = done(byHost(ended, 'start-rematch'));

  assert.equal(rematch.freeChoice, true);
  assert.deepEqual(membersOf(rematch), [...membersOf(ended), []]);
  const chosen = chooseAll(rematch, { p5: 't3', p6: 't3' });
  assert.equal(byHost(chosen, 'start-match').accepted, true);
});

test('"Sou eu" keeps the Team chosen', () => {
  const state = chooseAll(choosing(4), { p1: 't2' });
  const claimed = done(
    attempt(state, { kind: 'guest' }, 'claim', { name: 'Pessoa 1', token: 'new-phone' }),
  );
  assert.deepEqual(claimed.teams, state.teams);
});
