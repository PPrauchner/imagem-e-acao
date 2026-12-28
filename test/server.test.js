import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { connect, send } from './helpers/client.js';

test('a Jogador who joins appears on the shared screen and on the other phones', async (t) => {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());

  const screen = await connect(server.url);
  const first = await screen.next();
  assert.deepEqual(first.players, [], 'each connection first receives the full state');

  const answer = await send(server.url, { type: 'join', name: 'Ana', ...first.stamp });
  assert.equal(answer.accepted, true);
  assert.equal(typeof answer.playerId, 'string');

  const updated = await screen.next();
  assert.deepEqual(updated.players.map((player) => player.name), ['Ana']);
  screen.close();
});

test('each phone receives its own view, with the Jogador it belongs to', async (t) => {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());

  const screen = await connect(server.url);
  const { stamp } = await screen.next();
  const { playerId } = await send(server.url, { type: 'join', name: 'Ana', ...stamp });

  const phone = await connect(server.url, playerId);
  assert.deepEqual((await phone.next()).me, { id: playerId, name: 'Ana', teamId: null });
  assert.equal((await screen.next()).me, null, 'the shared screen is nobody');
  phone.close();
  screen.close();
});
