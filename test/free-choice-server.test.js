/** @file The free choice and the moves in the running server, with clients really connected. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { connect, start } from './support/client.js';
import { tempSaveFile } from './support/save-file.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

test('phones choose the Teams, and the Host includes who came late, even after a restart', async (t) => {
  const saveFile = tempSaveFile(t);
  const server = await start(t, { saveFile });
  const tokens = {};
  const join = async (name, moment = PREPARATION) => {
    const { body } = await server.act({ type: 'join', ...moment, name });
    tokens[`p${Object.keys(tokens).length + 1}`] = body.token;
  };
  const from = (playerId) => ({ headers: { 'x-player-token': tokens[playerId] } });
  for (const name of ['Ana', 'Beto', 'Caio', 'Duda']) await join(name);

  const screen = await connect(t, server);
  assert.equal((await screen.next()).freeChoice, false);
  const turnOn = { type: 'set-free-choice', ...PREPARATION, enabled: true };
  assert.equal((await server.act(turnOn, from('p1'))).status, 403);
  assert.equal((await server.actAsHost(turnOn)).status, 200);
  const free = await screen.next();
  assert.equal(free.freeChoice, true);
  assert.deepEqual(free.teams.map(({ playerIds }) => playerIds), [[], []]);

  // The phone cannot choose for someone else: the server says who is acting.
  const choose = (playerId, teamId, extra) =>
    server.act({ type: 'choose-team', ...PREPARATION, teamId, ...extra }, from(playerId));
  assert.equal((await choose('p1', 't2', { playerId: 'p2' })).status, 200);
  assert.deepEqual((await screen.next()).teams[1].playerIds, ['p1']);
  for (const [playerId, teamId] of [['p2', 't2'], ['p3', 't1'], ['p4', 't1']]) {
    await choose(playerId, teamId);
    await screen.next();
  }

  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const started = await screen.next();
  await join('Eva', started.moment);
  await screen.next();
  const move = (moment) => ({ type: 'move-player', ...moment, playerId: 'p5', teamId: 't1' });
  assert.equal((await server.actAsHost(move(started.moment))).status, 422);

  await server.actAsHost({ type: 'skip-turn', ...started.moment });
  const { moment } = await screen.next();
  assert.equal(moment.phase, 'turn-done');
  assert.equal((await server.act(move(moment), from('p5'))).status, 403);
  assert.equal((await server.actAsHost(move(moment))).status, 200);
  const included = await screen.next();
  assert.equal(included.teams.find(({ id }) => id === 't1').playerIds.at(-1), 'p5');
  await server.close();

  const reopened = await (await connect(t, await start(t, { saveFile }))).next();
  assert.deepEqual(reopened, { ...included, resumeChoice: true });
});
