/**
 * @file A publication with Rooms open: the running Worker, closed and started again over the same
 * storage.
 */
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { connect, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

/**
 * @param {import('node:test').TestContext} t
 * @returns {Promise<(options?: object) => ReturnType<typeof startRooms>>} Publishes a version
 *   in the place of the one before, if any. The options are the ones of `startRooms`.
 */
async function preparePublications(t) {
  const storage = await mkdtemp(join(tmpdir(), 'imagem-e-acao-publicacao-'));
  let rooms;
  t.after(async () => {
    await rooms?.close();
    await rm(storage, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  });
  return async (options) => {
    await rooms?.close();
    rooms = await startRooms({ storage, ...options });
    return rooms;
  };
}

// One at a time: each starts Workers of its own, and the load would delay the tests that count time.
describe('a publication', { timeout: 60_000 }, () => {
  test('that understands the Room goes on with its Match', async (t) => {
    const publish = await preparePublications(t);
    let rooms = await publish();
    const { code, hostKey } = await rooms.createRoom();
    const tokens = [];
    for (const name of ['Ana', 'Beto', 'Caio', 'Duda']) {
      const { body } = await rooms.act(code, { type: 'join', ...PREPARATION, name });
      tokens.push(body.token);
    }
    for (const type of ['draw-teams', 'start-match']) {
      await rooms.actAsHost(code, { type, ...PREPARATION }, hostKey);
    }
    const before = await connect(t, rooms, code, tokens[0]).next();

    rooms = await publish();
    const after = await connect(t, rooms, code, tokens[0]).next();
    assert.ok(before.version && after.version);
    assert.notEqual(after.version, before.version);
    assert.equal(after.matchPhase, 'in-progress');
    assert.deepEqual([after.me, after.teams, after.turn], [before.me, before.teams, before.turn]);
    const skip = { type: 'skip-turn', ...after.moment };
    const screen = connect(t, rooms, code);
    assert.equal((await screen.next()).version, after.version);
    assert.equal((await rooms.actAsHost(code, skip, hostKey)).status, 200);
    assert.equal((await screen.next()).version, after.version);
  });

  test('that does not understand the Room ends it and tells every page why', async (t) => {
    const publish = await preparePublications(t);
    let rooms = await publish({ stateFormat: 1 });
    const { code, hostKey } = await rooms.createRoom();
    const join = { type: 'join', ...PREPARATION, name: 'Ana' };
    const { token } = (await rooms.act(code, join)).body;

    rooms = await publish({ stateFormat: 2 });
    for (const pageToken of [token, undefined, token]) {
      assert.equal(await connect(t, rooms, code, pageToken).closed, 4410);
    }
    const tap = await rooms.act(code, { type: 'rename', ...PREPARATION, name: 'Bia' }, token);
    assert.equal(tap.status, 410);
    assert.equal(tap.body.reason, 'updated');
    assert.equal(tap.body.message, 'O jogo foi atualizado. Crie uma nova Sala.');
    assert.equal((await rooms.actAsHost(code, { type: 'draw-teams' }, hostKey)).status, 410);
    assert.deepEqual((await rooms.identify(code, { token, hostKey })).body, {
      player: false,
      host: false,
    });
    assert.doesNotMatch(JSON.stringify(await rooms.readStored(code)), /Ana/);
    assert.equal(await rooms.createRoomAs(code, 'new-key'), false);
  });

  test('that ended a Room leaves its code free after the time of a Room without use', async (t) => {
    const publish = await preparePublications(t);
    let rooms = await publish({ stateFormat: 1 });
    const { code } = await rooms.createRoom();

    rooms = await publish({ stateFormat: 2, idleLimit: 2_000 });
    assert.equal(await connect(t, rooms, code).closed, 4410);
    await sleep(3_000);
    assert.deepEqual(await rooms.readStored(code), []);
    assert.equal(await rooms.createRoomAs(code, 'new-key'), true);
    assert.deepEqual((await connect(t, rooms, code).next()).players, []);
  });
});
