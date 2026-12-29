import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { CATEGORIES } from '../src/deck.js';
import { send } from './helpers/client.js';
import { startedMatch, until } from './helpers/match.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, ['Segredo']]));

test('after a correct result a teammate rolls the Dado de movimento and every screen sees the Peão move', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  assert.equal(view.boardSpaces, 20);
  assert.deepEqual(view.teams.map(({ position }) => position), [0, 0]);
  const { teamId, performerId } = view.turn;
  const teammate = view.teams.find(({ id }) => id === teamId).playerIds.find((id) => id !== performerId);

  await send(server.url, { type: 'rollCategory', playerId: performerId, ...view.stamp });
  const dealt = await screen.next();
  await send(server.url, { type: 'startTimer', playerId: performerId, ...dealt.stamp });
  const running = await screen.next();
  await send(server.url, { type: 'markCorrect', playerId: performerId, ...running.stamp });
  const correct = await until(screen, (next) => next.stamp.phase === 'awaitingMovementRoll');

  assert.equal((await send(server.url, { type: 'rollMovement', playerId: teammate, ...correct.stamp })).accepted, true);
  const moved = await screen.next();
  assert.equal(moved.teams.find(({ id }) => id === teamId).position, 1);
  assert.equal(moved.lastResult.roll, 1);
  assert.equal((await send(server.url, { type: 'rollMovement', playerId: performerId, ...correct.stamp })).accepted, false,
    'the first roll counts');
  screen.close();
});
