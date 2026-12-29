/** @file The Dado físico in the running server, with simulated clients really connected. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { connect, start } from './support/client.js';
import { tempSaveFile } from './support/save-file.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };
const TURN_ON = { type: 'set-physical-dice', ...PREPARATION, enabled: true };

test('only the Host turns the Dado físico on, and every screen receives it', async (t) => {
  const server = await start(t);
  const { body } = await server.act({ type: 'join', ...PREPARATION, name: 'Ana' });
  const clients = [await connect(t, server), await connect(t, server, body.token)];
  for (const client of clients) assert.equal((await client.next()).physicalDice, false);

  const fromPhone = await server.act(TURN_ON, { headers: { 'x-player-token': body.token } });
  assert.equal(fromPhone.status, 403);
  assert.equal((await server.actAsHost(TURN_ON)).status, 200);
  for (const client of clients) assert.equal((await client.next()).physicalDice, true);
});

test('the server refuses a number outside 1 to 6 and plays the one told by the phone', async (t) => {
  const server = await start(t);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    const { body } = await server.act({ type: 'join', ...PREPARATION, name });
    tokens[`p${index + 1}`] = body.token;
  }
  for (const action of [TURN_ON, { type: 'draw-teams' }, { type: 'start-match' }]) {
    await server.actAsHost({ ...PREPARATION, ...action });
  }
  const screen = await connect(t, server);
  const { moment, turn } = await screen.next();
  const roll = (side) =>
    server.act(
      { type: 'roll-category', ...moment, side },
      { headers: { 'x-player-token': tokens[turn.performerId] } },
    );

  for (const side of [0, 7, 3.5, '2', undefined]) {
    const { status, body } = await roll(side);
    assert.equal(status, 422);
    assert.match(body.message, /de 1 a 6/);
  }
  assert.equal((await roll(3)).status, 200);
  assert.equal((await screen.next()).turn.category.id, 'action');
});

test('the Dado físico stays on when the game is opened again', async (t) => {
  const saveFile = tempSaveFile(t);
  const first = await start(t, { saveFile });
  await first.actAsHost(TURN_ON);
  await first.close();

  const reopened = await start(t, { saveFile });
  assert.equal((await (await connect(t, reopened)).next()).physicalDice, true);
});
