import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { connect, send, sendAsHost } from './helpers/client.js';

/** Starts a server where Ana joined; returns the server, the shared screen and Ana's phone. */
async function withAna(t) {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());
  const screen = await connect(server.url);
  const { stamp } = await screen.next();
  const { playerId } = await send(server.url, { type: 'join', name: 'Ana', ...stamp });
  await screen.next();
  const phone = await connect(server.url, playerId);
  await phone.next();
  t.after(() => { screen.close(); phone.close(); });
  return { server, screen, phone, playerId, stamp };
}

test('a name in use is refused with a warning, so the phone can offer "Sou eu"', async (t) => {
  const { server, stamp } = await withAna(t);
  const refused = await send(server.url, { type: 'join', name: 'ana', ...stamp });
  assert.equal(refused.accepted, false);
  assert.equal(refused.nameInUse, true);
  assert.equal((await send(server.url, { type: 'join', name: ' ', ...stamp })).nameInUse, false);
});

test('"Sou eu" gives the place to the new phone, cuts off the previous one and tells the shared screen', async (t) => {
  const { server, screen, phone, playerId, stamp } = await withAna(t);
  const answer = await send(server.url, { type: 'claim', name: 'Ana', playerId, ...stamp });
  assert.equal(answer.accepted, true);
  assert.notEqual(answer.playerId, playerId, 'always a new identifier, never one the phone chose');

  assert.equal((await phone.next()).me, null, 'the previous phone is nobody now');
  const shared = await screen.next();
  assert.deepEqual(shared.reclaimed, { name: 'Ana' });
  assert.deepEqual(shared.players.map((player) => player.id), [answer.playerId]);
});

test('a Jogador corrects the own name, but not to one in use', async (t) => {
  const { server, screen, playerId, stamp } = await withAna(t);
  await send(server.url, { type: 'join', name: 'Bia', ...stamp });
  await screen.next();
  assert.deepEqual(await send(server.url, { type: 'rename', name: 'Bia', playerId, ...stamp }), { accepted: false, nameInUse: true });
  assert.deepEqual(await send(server.url, { type: 'rename', name: 'Ana Paula', playerId, ...stamp }), { accepted: true });
  assert.deepEqual((await screen.next()).players.map((player) => player.name), ['Ana Paula', 'Bia']);
});

test('only the Anfitrião removes a registration', async (t) => {
  const { server, screen, phone, playerId, stamp } = await withAna(t);
  assert.equal((await send(server.url, { type: 'remove', playerId, ...stamp })).accepted, false);
  assert.equal((await sendAsHost(server.url, { type: 'remove', playerId, ...stamp })).accepted, true);
  assert.deepEqual((await screen.next()).players, []);
  assert.equal((await phone.next()).me, null, 'the removed phone can register again');
});
