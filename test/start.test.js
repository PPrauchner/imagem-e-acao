import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { connect, send, sendAsHost } from './helpers/client.js';

test('the Anfitrião draws the Equipes and starts; screen and phones show whose Turno it is', async (t) => {
  const server = await startServer({ port: 0, random: () => 0 });
  t.after(() => server.close());
  const screen = await connect(server.url);
  let view = await screen.next();
  const ids = [];
  for (const name of ['Ana', 'Bia', 'Caio', 'Davi']) {
    ids.push((await send(server.url, { type: 'join', name, ...view.stamp })).playerId);
    view = await screen.next();
  }
  assert.match(view.startBlocker, /2 Equipes/, 'the screen says why it cannot start');

  assert.equal((await send(server.url, { type: 'drawTeams', ...view.stamp })).accepted, false, 'only the Anfitrião draws');
  assert.equal((await sendAsHost(server.url, { type: 'drawTeams', ...view.stamp })).accepted, true);
  view = await screen.next();
  assert.equal(view.teams.length, 2);
  assert.equal(view.startBlocker, null);

  assert.equal((await send(server.url, { type: 'start', ...view.stamp })).accepted, false, 'only the Anfitrião starts');
  assert.equal((await sendAsHost(server.url, { type: 'start', ...view.stamp })).accepted, true);
  view = await screen.next();
  assert.equal(view.match.phase, 'playing');
  assert.deepEqual([view.turn.teamId, view.turn.performerId], [view.teams[0].id, ids[0]]);

  const phone = await connect(server.url, ids[1]);
  assert.deepEqual((await phone.next()).turn, view.turn, 'the phones see whose Turno it is too');
  phone.close();
  screen.close();
});
