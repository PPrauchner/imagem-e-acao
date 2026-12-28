import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { createState } from '../src/game.js';
import { connect, send } from './helpers/client.js';

test('a phone that reconnects with its identifier gets back the same Jogador and the full view', async (t) => {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());

  const phone = await connect(server.url);
  const { stamp } = await phone.next();
  const { playerId } = await send(server.url, { type: 'join', name: 'Ana', ...stamp });
  phone.close();

  // Someone else joins while Ana's phone is locked.
  const other = await connect(server.url);
  await send(server.url, { type: 'join', name: 'Bia', ...(await other.next()).stamp });
  other.close();

  const reopened = await connect(server.url, playerId);
  const view = await reopened.next();
  assert.deepEqual(view.me, { id: playerId, name: 'Ana', teamId: null });
  assert.deepEqual(view.players.map((player) => player.name), ['Ana', 'Bia'], 'including what changed meanwhile');
  reopened.close();
});

test('an action repeated after reconnecting has no effect', async (t) => {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());

  const phone = await connect(server.url);
  const { stamp } = await phone.next();
  const { playerId } = await send(server.url, { type: 'join', name: 'Ana', ...stamp });
  await phone.next();
  phone.close();

  const reopened = await connect(server.url, playerId);
  await reopened.next();
  const repeated = await send(server.url, { type: 'join', name: 'Ana', playerId, ...stamp });
  assert.equal(repeated.accepted, false);

  const screen = await connect(server.url);
  assert.deepEqual((await screen.next()).players.map((player) => player.name), ['Ana']);
  reopened.close();
  screen.close();
});

test('an action drawn before the Turno moved on has no effect', async (t) => {
  const inProgress = { ...createState(), match: { phase: 'playing' }, turn: { number: 3, phase: 'awaitingCategoryRoll' } };
  const server = await startServer({ port: 0, state: inProgress });
  t.after(() => server.close());

  const late = await send(server.url, { type: 'join', name: 'Caio', turn: 2, phase: 'turnDone' });
  assert.equal(late.accepted, false);

  const screen = await connect(server.url);
  assert.deepEqual((await screen.next()).players, []);
  screen.close();
});
