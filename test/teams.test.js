import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, applyAction, stampOf, startBlocker } from '../src/game.js';

/** Builds an action drawn on the given state, as a page would. */
function drawn(state, action) {
  return { ...stampOf(state), ...action };
}

/** Luck that always picks the first option, so the order stays as it was. */
const noShuffle = () => 0;

/** A setup with the given names registered as p1, p2... */
function setupWith(...names) {
  return names.reduce(
    (state, name, index) => applyAction(state, drawn(state, { type: 'join', playerId: `p${index + 1}`, name })),
    createState(),
  );
}

function teamSizes(state) {
  return state.teams.map((team) => team.playerIds.length);
}

test('the draw forms pairs, and a trio when the number of Jogadores is odd', () => {
  const even = setupWith('Ana', 'Bia', 'Caio', 'Davi');
  assert.deepEqual(teamSizes(applyAction(even, drawn(even, { type: 'drawTeams' }), { random: noShuffle })), [2, 2]);
  const odd = setupWith('Ana', 'Bia', 'Caio', 'Davi', 'Edu', 'Fê', 'Gil');
  const drawnOdd = applyAction(odd, drawn(odd, { type: 'drawTeams' }), { random: noShuffle });
  assert.deepEqual(teamSizes(drawnOdd).sort(), [2, 2, 3]);
  assert.ok(drawnOdd.players.every((player) => drawnOdd.teams.some((team) => team.id === player.teamId)));
});

test('each Equipe has a color together with a name', () => {
  const state = setupWith('Ana', 'Bia', 'Caio', 'Davi', 'Edu', 'Fê');
  const { teams } = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  assert.equal(new Set(teams.map((team) => team.name)).size, 3);
  assert.equal(new Set(teams.map((team) => team.color)).size, 3);
});

test('the draw follows the luck given and can be redone before the start', () => {
  const state = setupWith('Ana', 'Bia', 'Caio', 'Davi');
  const first = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  assert.deepEqual(first.teams.map((team) => team.playerIds), [['p1', 'p2'], ['p3', 'p4']]);
  const again = applyAction(first, drawn(first, { type: 'drawTeams' }), { random: () => 0.99 });
  assert.notDeepEqual(again.teams.map((team) => team.playerIds), [['p1', 'p2'], ['p3', 'p4']]);
  assert.deepEqual(teamSizes(again), [2, 2]);
});

test('whoever joins after the draw has no Equipe', () => {
  let state = setupWith('Ana', 'Bia');
  state = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  state = applyAction(state, drawn(state, { type: 'join', playerId: 'p3', name: 'Caio' }));
  assert.equal(state.players.find((player) => player.id === 'p3').teamId, null);
});

test('the Partida cannot start with fewer than 2 Equipes, a Jogador without one or an Equipe of one', () => {
  const two = setupWith('Ana', 'Bia');
  const oneTeam = applyAction(two, drawn(two, { type: 'drawTeams' }), { random: noShuffle });
  assert.match(startBlocker(oneTeam), /2 Equipes/);
  assert.equal(applyAction(oneTeam, drawn(oneTeam, { type: 'start' }), { random: noShuffle }), oneTeam);

  let state = setupWith('Ana', 'Bia', 'Caio', 'Davi');
  state = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  const late = applyAction(state, drawn(state, { type: 'join', playerId: 'p5', name: 'Edu' }));
  assert.match(startBlocker(late), /Sem Equipe/);

  const alone = applyAction(state, drawn(state, { type: 'remove', playerId: 'p4' }));
  assert.match(startBlocker(alone), /um só Jogador/);
  assert.equal(startBlocker(state), null);
});

test('starting draws the order of the Equipes and opens the first Turno', () => {
  let state = setupWith('Ana', 'Bia', 'Caio', 'Davi');
  state = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  const started = applyAction(state, drawn(state, { type: 'start' }), { random: () => 0.99 });
  assert.equal(started.match.phase, 'playing');
  assert.deepEqual(started.teams.map((team) => team.id), [state.teams[1].id, state.teams[0].id], 'order drawn');
  assert.deepEqual(stampOf(started), { turn: 1, phase: 'awaitingCategoryRoll' });
  assert.equal(started.turn.teamId, started.teams[0].id);
  assert.equal(started.turn.performerId, started.teams[0].playerIds[0]);
});

test('the draw and the start only happen in setup', () => {
  let state = setupWith('Ana', 'Bia', 'Caio', 'Davi');
  state = applyAction(state, drawn(state, { type: 'drawTeams' }), { random: noShuffle });
  const started = applyAction(state, drawn(state, { type: 'start' }), { random: noShuffle });
  assert.equal(applyAction(started, drawn(started, { type: 'drawTeams' }), { random: noShuffle }), started);
  assert.equal(applyAction(started, drawn(started, { type: 'start' }), { random: noShuffle }), started);
});
