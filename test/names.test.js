/** @file Names in use, "Sou eu", correcting a name and removing a registration. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

import { connect, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

let rooms;

before(async () => {
  rooms = await startRooms();
});

after(() => rooms?.close());

/** A new Room, with what reaches it already filled in. */
async function openRoom(t) {
  const { code, hostKey } = await rooms.createRoom();
  return {
    act: (action, token) => rooms.act(code, action, token),
    actAsHost: (action) => rooms.actAsHost(code, action, hostKey),
    connect: (token) => connect(t, rooms, code, token),
  };
}

/** Sends a `join` and returns the whole answer. */
function join(room, name, moment = PREPARATION) {
  return room.act({ type: 'join', ...moment, name });
}

test('a name in use registers nobody, whatever the case, the spaces or the encoding', async (t) => {
  const room = await openRoom(t);
  await join(room, 'Zé  Lú');

  for (const name of ['Zé Lú', ' zÉ   lú ', 'Zé Lú'.normalize('NFD')]) {
    const { status, body } = await join(room, name);
    assert.deepEqual([status, body.reason], [422, 'name-in-use']);
    assert.match(body.message, /já está em uso/);
    assert.equal(body.token, undefined);
  }
  assert.equal((await join(room, 'Ze Lu')).status, 200);
  assert.equal((await room.connect().next()).players.length, 2);
});

/** A new Room with four Players in two Teams; the tokens come by Player id. */
async function openWithTeams(t) {
  const room = await openRoom(t);
  const tokens = {};
  for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
    tokens[`p${index + 1}`] = (await join(room, name)).body.token;
  }
  await room.actAsHost({ type: 'draw-teams', ...PREPARATION });
  return { room, tokens };
}

/** Sends "Sou eu" and returns the whole answer. */
function claim(room, name, moment = PREPARATION, token) {
  return room.act({ type: 'claim', ...moment, name }, token);
}

test('"Sou eu" gives the place to a new phone, cuts the previous one off and tells the shared screen', async (t) => {
  const { room, tokens } = await openWithTeams(t);
  await room.actAsHost({ type: 'start-match', ...PREPARATION });
  const sharedScreen = room.connect();
  const before = await sharedScreen.next();
  assert.equal(before.lastClaim, null);
  const { performerId } = before.turn;
  const { name } = before.players.find(({ id }) => id === performerId);
  const previous = room.connect(tokens[performerId]);
  assert.equal((await previous.next()).me.id, performerId);

  const { status, body } = await claim(room, name.toUpperCase(), before.moment);
  assert.equal(status, 200);
  assert.ok(body.token);
  assert.notEqual(body.token, tokens[performerId]);

  const after = await sharedScreen.next();
  const { expiresIn } = after;
  assert.deepEqual(after, { ...before, lastClaim: { number: 1, name }, expiresIn });
  const told = await previous.next();
  assert.equal(told.me, null);
  assert.equal(JSON.stringify([after, told]).includes(body.token), false);

  // Only the new phone acts, and only it sees the Card.
  const roll = (token) =>
    room.act({ type: 'roll-category', ...before.moment }, token);
  assert.equal((await roll(tokens[performerId])).status, 403);
  assert.equal((await roll(body.token)).status, 200);
  assert.equal((await previous.next()).turn.card, null);
  const current = await room.connect(body.token).next();
  assert.equal(current.me.id, performerId);
  assert.match(current.turn.card, /^secret-/);

  await claim(room, name, current.moment);
  await sharedScreen.next();
  assert.deepEqual((await sharedScreen.next()).lastClaim, { number: 2, name });
});

test('a phone that lost the answer to "Entrar" gets its place back instead of a second one', async (t) => {
  const room = await openRoom(t);
  await join(room, 'Ana'); // The answer, with the token, never reaches the phone.

  assert.equal((await join(room, 'Ana')).body.reason, 'name-in-use');
  const { body } = await claim(room, 'Ana');
  const { me, players } = await room.connect(body.token).next();
  assert.deepEqual(me, { id: 'p1', name: 'Ana' });
  assert.deepEqual(players, [me]);
});

test('"Sou eu" is refused without such a name, and to who already is a Player', async (t) => {
  const { room, tokens } = await openWithTeams(t);
  const nobody = await claim(room, 'Eva');
  assert.deepEqual([nobody.status, nobody.body.reason], [422, 'invalid']);
  assert.equal(nobody.body.token, undefined);
  assert.equal((await claim(room, 'Ana', PREPARATION, tokens.p2)).status, 403);
  assert.equal((await room.connect(tokens.p1).next()).me.name, 'Ana');
});

test('a Player corrects their own name before the start, but not to one in use', async (t) => {
  const { room, tokens } = await openWithTeams(t);
  const sharedScreen = room.connect();
  const before = await sharedScreen.next();
  const rename = (name, moment = PREPARATION, token = tokens.p1) =>
    room.act({ type: 'rename', ...moment, name }, token);

  assert.equal((await rename(' BETO ')).body.reason, 'name-in-use');
  assert.equal((await rename(' ')).status, 422);
  assert.equal((await rename('Eva', PREPARATION, 'made-up')).status, 403);

  assert.equal((await rename(' Ana  Lu ')).status, 200);
  const renamed = await sharedScreen.next();
  assert.deepEqual(renamed.players[0], { id: 'p1', name: 'Ana Lu' });
  assert.deepEqual(renamed.teams, before.teams);
  assert.equal((await rename('ana lu')).status, 200, 'their own name does not count as in use');
  assert.equal((await join(room, 'Ana')).status, 200, 'the previous name is free again');

  await room.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await room.actAsHost({ type: 'start-match', ...PREPARATION });
  const { moment } = await room.connect().next();
  const late = await rename('Lu', moment);
  assert.deepEqual([late.status, late.body.reason], [422, 'invalid']);
});

test('the Host removes a registration before the start, and the Teams stay consistent', async (t) => {
  const { room, tokens } = await openWithTeams(t);
  const sharedScreen = room.connect();
  const { teams } = await sharedScreen.next();
  const phone = room.connect(tokens.p1);
  await phone.next();
  const removal = (playerId, moment = PREPARATION) => ({ type: 'remove-player', ...moment, playerId });

  assert.equal((await room.act(removal('p1'), tokens.p2)).status, 403);
  assert.equal((await room.actAsHost(removal('p9'))).status, 422);

  assert.equal((await room.actAsHost(removal('p1'))).status, 200);
  const removed = await sharedScreen.next();
  assert.deepEqual(removed.players.map(({ id }) => id), ['p2', 'p3', 'p4']);
  const left = teams.map((team) => ({ ...team, playerIds: team.playerIds.filter((id) => id !== 'p1') }));
  assert.deepEqual(removed.teams, left);
  assert.equal((await phone.next()).me, null);

  // A newcomer takes the total back to four, but the Match waits for a new draw.
  await join(room, 'Eva');
  assert.match((await sharedScreen.next()).startObstacle, /Sem Equipe: Eva/);

  // A Team left with nobody goes away.
  const partnerId = left.find(({ playerIds }) => playerIds.length === 1).playerIds[0];
  await room.actAsHost(removal(partnerId));
  const shrunk = await sharedScreen.next();
  assert.deepEqual(shrunk.teams, left.filter(({ playerIds }) => playerIds.length === 2));

  await join(room, 'Fábio');
  await room.actAsHost({ type: 'draw-teams', ...PREPARATION });
  await room.actAsHost({ type: 'start-match', ...PREPARATION });
  const { moment, players } = await room.connect().next();
  assert.equal(moment.turn, 1);
  assert.equal((await room.actAsHost(removal(players[0].id, moment))).status, 422);
});

test('the phone of who is removed during the Match is a guest again, and may join once more', async (t) => {
  const { room } = await openWithTeams(t);
  await room.actAsHost({ type: 'start-match', ...PREPARATION });
  const sharedScreen = room.connect();
  const { moment, teams, turn } = await sharedScreen.next();
  const late = await join(room, 'Eva', moment);
  const phone = room.connect(late.body.token);
  const { me } = await phone.next();
  assert.equal(me.name, 'Eva');
  await sharedScreen.next();

  const removal = { type: 'remove-player', ...moment, playerId: me.id };
  assert.equal((await room.actAsHost(removal)).status, 200);
  assert.equal((await phone.next()).me, null);
  const removed = await sharedScreen.next();
  assert.deepEqual([removed.moment, removed.teams, removed.turn], [moment, teams, turn]);
  assert.equal((await join(room, 'Eva', moment)).status, 200);
});
