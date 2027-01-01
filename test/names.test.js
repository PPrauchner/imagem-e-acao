/** @file Names in use, "Sou eu", correcting a name and removing a registration. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { connect, start } from './support/client.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

/** Sends a `join` and returns the whole answer. */
function join(server, name, moment = PREPARATION) {
  return server.act({ type: 'join', ...moment, name });
}

test('a name in use registers nobody, whatever the case, the spaces or the encoding', async (t) => {
  const server = await start(t);
  await join(server, 'Zé  Lú');

  for (const name of ['Zé Lú', ' zÉ   lú ', 'Zé Lú'.normalize('NFD')]) {
    const { status, body } = await join(server, name);
    assert.deepEqual([status, body.reason], [422, 'name-in-use']);
    assert.match(body.message, /já está em uso/);
    assert.equal(body.token, undefined);
  }
  assert.equal((await join(server, 'Ze Lu')).status, 200);
  assert.equal((await (await connect(t, server)).next()).players.length, 2);
});

/** Starts a server with four Players in two Teams; the tokens come by Player id. */
async function startWithTeams(t) {
  const server = await start(t);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    tokens[`p${index + 1}`] = (await join(server, name)).body.token;
  }
  await server.actAsHost({ type: 'draw-teams', ...PREPARATION });
  return { server, tokens };
}

/** Sends "Sou eu" and returns the whole answer. */
function claim(server, name, moment = PREPARATION, token) {
  const headers = token && { 'x-player-token': token };
  return server.act({ type: 'claim', ...moment, name }, { headers });
}

test('"Sou eu" gives the place to a new phone, cuts the previous one off and tells the shared screen', async (t) => {
  const { server, tokens } = await startWithTeams(t);
  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const sharedScreen = await connect(t, server);
  const before = await sharedScreen.next();
  assert.equal(before.lastClaim, null);
  const { performerId } = before.turn;
  const { name } = before.players.find(({ id }) => id === performerId);
  const previous = await connect(t, server, tokens[performerId]);
  assert.equal((await previous.next()).me.id, performerId);

  const { status, body } = await claim(server, name.toUpperCase(), before.moment);
  assert.equal(status, 200);
  assert.ok(body.token);
  assert.notEqual(body.token, tokens[performerId]);

  const after = await sharedScreen.next();
  assert.deepEqual(after, { ...before, lastClaim: { number: 1, name } });
  const told = await previous.next();
  assert.equal(told.me, null);
  assert.equal(JSON.stringify([after, told]).includes(body.token), false);

  // Only the new phone acts, and only it sees the Card.
  const roll = (token) =>
    server.act({ type: 'roll-category', ...before.moment }, { headers: { 'x-player-token': token } });
  assert.equal((await roll(tokens[performerId])).status, 403);
  assert.equal((await roll(body.token)).status, 200);
  assert.equal((await previous.next()).turn.card, null);
  const current = await (await connect(t, server, body.token)).next();
  assert.equal(current.me.id, performerId);
  assert.match(current.turn.card, /^secret-/);

  await claim(server, name, current.moment);
  await sharedScreen.next();
  assert.deepEqual((await sharedScreen.next()).lastClaim, { number: 2, name });
});

test('a phone that lost the answer to "Entrar" gets its place back instead of a second one', async (t) => {
  const server = await start(t);
  await join(server, 'Ana'); // The answer, with the token, never reaches the phone.

  assert.equal((await join(server, 'Ana')).body.reason, 'name-in-use');
  const { body } = await claim(server, 'Ana');
  const { me, players } = await (await connect(t, server, body.token)).next();
  assert.deepEqual(me, { id: 'p1', name: 'Ana' });
  assert.deepEqual(players, [me]);
});

test('"Sou eu" is refused without such a name, and to who already is a Player', async (t) => {
  const { server, tokens } = await startWithTeams(t);
  const nobody = await claim(server, 'Eva');
  assert.deepEqual([nobody.status, nobody.body.reason], [422, 'invalid']);
  assert.equal(nobody.body.token, undefined);
  assert.equal((await claim(server, 'Ana', PREPARATION, tokens.p2)).status, 403);
  assert.equal((await (await connect(t, server, tokens.p1)).next()).me.name, 'Ana');
});

test('a Player corrects their own name before the start, but not to one in use', async (t) => {
  const { server, tokens } = await startWithTeams(t);
  const sharedScreen = await connect(t, server);
  const before = await sharedScreen.next();
  const rename = (name, moment = PREPARATION, token = tokens.p1) =>
    server.act({ type: 'rename', ...moment, name }, { headers: { 'x-player-token': token } });

  assert.equal((await rename(' BETO ')).body.reason, 'name-in-use');
  assert.equal((await rename(' ')).status, 422);
  assert.equal((await rename('Eva', PREPARATION, 'made-up')).status, 403);

  assert.equal((await rename(' Ana  Lu ')).status, 200);
  const renamed = await sharedScreen.next();
  assert.deepEqual(renamed.players[0], { id: 'p1', name: 'Ana Lu' });
  assert.deepEqual(renamed.teams, before.teams);
  assert.equal((await rename('ana lu')).status, 200, 'their own name does not count as in use');
  assert.equal((await join(server, 'Ana')).status, 200, 'the previous name is free again');

  await server.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const { moment } = await (await connect(t, server)).next();
  const late = await rename('Lu', moment);
  assert.deepEqual([late.status, late.body.reason], [422, 'invalid']);
});

test('the Host removes a registration before the start, and the Teams stay consistent', async (t) => {
  const { server, tokens } = await startWithTeams(t);
  const sharedScreen = await connect(t, server);
  const { teams } = await sharedScreen.next();
  const phone = await connect(t, server, tokens.p1);
  await phone.next();
  const removal = (playerId, moment = PREPARATION) => ({ type: 'remove-player', ...moment, playerId });

  const headers = { 'x-player-token': tokens.p2 };
  assert.equal((await server.act(removal('p1'), { headers })).status, 403);
  assert.equal((await server.actAsHost(removal('p9'))).status, 422);

  assert.equal((await server.actAsHost(removal('p1'))).status, 200);
  const removed = await sharedScreen.next();
  assert.deepEqual(removed.players.map(({ id }) => id), ['p2', 'p3', 'p4']);
  const left = teams.map((team) => ({ ...team, playerIds: team.playerIds.filter((id) => id !== 'p1') }));
  assert.deepEqual(removed.teams, left);
  assert.equal((await phone.next()).me, null);

  // A newcomer takes the total back to four, but the Match waits for a new draw.
  await join(server, 'Eva');
  assert.match((await sharedScreen.next()).startObstacle, /Sem Equipe: Eva/);

  // A Team left with nobody goes away.
  const partnerId = left.find(({ playerIds }) => playerIds.length === 1).playerIds[0];
  await server.actAsHost(removal(partnerId));
  const shrunk = await sharedScreen.next();
  assert.deepEqual(shrunk.teams, left.filter(({ playerIds }) => playerIds.length === 2));

  await join(server, 'Fábio');
  await server.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const { moment, players } = await (await connect(t, server)).next();
  assert.equal(moment.turn, 1);
  assert.equal((await server.actAsHost(removal(players[0].id, moment))).status, 422);
});

test('the phone of who is removed during the Match is a guest again, and may join once more', async (t) => {
  const { server } = await startWithTeams(t);
  await server.actAsHost({ type: 'start-match', ...PREPARATION });
  const sharedScreen = await connect(t, server);
  const { moment, teams, turn } = await sharedScreen.next();
  const late = await join(server, 'Eva', moment);
  const phone = await connect(t, server, late.body.token);
  const { me } = await phone.next();
  assert.equal(me.name, 'Eva');
  await sharedScreen.next();

  const removal = { type: 'remove-player', ...moment, playerId: me.id };
  assert.equal((await server.actAsHost(removal)).status, 200);
  assert.equal((await phone.next()).me, null);
  const removed = await sharedScreen.next();
  assert.deepEqual([removed.moment, removed.teams, removed.turn], [moment, teams, turn]);
  assert.equal((await join(server, 'Eva', moment)).status, 200);
});
