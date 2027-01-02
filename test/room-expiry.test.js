/**
 * @file The end of a Room without use: the running Worker, where the 6 hours are seconds. Each
 * test uses a Room of its own.
 */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { connect, startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

const IDLE_LIMIT = 4_000;

/** For the alarm to ring and the Room to be erased. */
const SLACK = 1_000;

/** @param {string} name @returns {object} What a phone sends to join. */
const joinAs = (name) => ({ type: 'join', ...PREPARATION, name });

let rooms;

/**
 * Connects as a page that has already given a sign of life: the local runtime takes seconds to
 * finish closing a connection that never sent anything.
 *
 * @returns {Promise<ReturnType<typeof connect> & {view: object}>} With the first view.
 */
async function openPage(t, code, token) {
  const page = connect(t, rooms, code, token);
  const view = await page.next();
  page.send('ping');
  assert.equal(await page.next(), 'pong');
  return { ...page, view };
}

before(async () => {
  rooms = await startRooms(undefined, { idleLimit: IDLE_LIMIT });
});

after(() => rooms?.close());

describe('a Room without use', { concurrency: true, timeout: 60_000 }, () => {
  test('is erased with the names, the Match and the key, even with nobody connected', async (t) => {
    const { code } = await rooms.createRoom();
    await rooms.act(code, joinAs('Ana'));
    assert.match(JSON.stringify(await rooms.readStored(code)), /Ana/);

    await sleep(IDLE_LIMIT + SLACK);
    assert.deepEqual(await rooms.readStored(code), []);
    assert.equal((await rooms.act(code, joinAs('Ana'))).status, 404);
    assert.equal(await connect(t, rooms, code).closed, 4404);
  });

  test('tells the pages that are open, and its code is free for a Room that knows nobody', async (t) => {
    const { code, hostKey } = await rooms.createRoom();
    const { token } = (await rooms.act(code, joinAs('Ana'))).body;
    const pages = [await openPage(t, code), await openPage(t, code, token)];
    assert.equal(await rooms.createRoomAs(code, 'new-key'), false);
    for (const page of pages) assert.equal(await page.closed, 4404);

    assert.equal(await rooms.createRoomAs(code, 'new-key'), true);
    const view = await connect(t, rooms, code, token).next();
    assert.deepEqual([view.players, view.me], [[], null]);
    const rename = { type: 'rename', ...PREPARATION, name: 'Bia' };
    assert.equal((await rooms.act(code, rename, token)).status, 403);
    const resize = { type: 'choose-board-size', ...PREPARATION, size: 40 };
    assert.equal((await rooms.actAsHost(code, resize, hostKey)).status, 403);
    assert.equal((await rooms.actAsHost(code, resize, 'new-key')).status, 200);
  });

  test('lasts longer with an accepted action, and not with a refused one or a connection', async (t) => {
    const { code } = await rooms.createRoom();
    const page = await openPage(t, code);
    await sleep(IDLE_LIMIT / 2);
    assert.equal((await rooms.act(code, joinAs('Ana'))).status, 200);
    const lastUse = Date.now();

    await sleep(IDLE_LIMIT * 0.75);
    assert.equal((await rooms.act(code, joinAs('ana'))).body.reason, 'name-in-use');
    assert.equal((await connect(t, rooms, code).next()).players.length, 1);

    assert.equal(await page.closed, 4404);
    const lasted = Date.now() - lastUse;
    assert.ok(Math.abs(lasted - IDLE_LIMIT) < SLACK, `lasted ${lasted} ms`);
  });

  test('ends the time of its Turn on schedule, which does not make it last longer', async (t) => {
    const turnDuration = 1_500;
    const { code, hostKey } = await rooms.createRoom();
    await rooms.setTurnDuration(code, turnDuration);
    const tokens = {};
    for (const [index, name] of ['Ana', 'Beto', 'Caio', 'Duda'].entries()) {
      tokens[`p${index + 1}`] = (await rooms.act(code, joinAs(name))).body.token;
    }
    for (const type of ['draw-teams', 'start-match']) {
      await rooms.actAsHost(code, { type, ...PREPARATION }, hostKey);
    }
    const screen = await openPage(t, code);
    let { view } = screen;
    const token = tokens[view.turn.performerId];
    for (const type of ['roll-category', 'start-time']) {
      assert.equal((await rooms.act(code, { type, ...view.moment }, token)).status, 200);
      view = await screen.next();
    }
    const startedAt = Date.now();

    assert.equal((await screen.next()).moment.phase, 'awaiting-result');
    const timeLasted = Date.now() - startedAt;
    assert.ok(Math.abs(timeLasted - turnDuration) < SLACK, `time lasted ${timeLasted} ms`);
    assert.equal(await screen.closed, 4404);
    const lasted = Date.now() - startedAt;
    assert.ok(Math.abs(lasted - IDLE_LIMIT) < SLACK, `lasted ${lasted} ms`);
  });

  test('is over when due even if its alarm never rings', async (t) => {
    const [left, drawnAgain] = await Promise.all([rooms.createRoom(), rooms.createRoom()]);
    for (const { code } of [left, drawnAgain]) {
      await rooms.act(code, joinAs('Ana'));
      await rooms.loseAlarm(code);
    }
    await sleep(IDLE_LIMIT + SLACK);
    assert.equal((await rooms.act(left.code, joinAs('Bia'))).status, 404);
    assert.deepEqual(await rooms.readStored(left.code), []);

    // The new Room has an alarm of its own.
    assert.equal(await rooms.createRoomAs(drawnAgain.code, 'new-key'), true);
    assert.deepEqual((await connect(t, rooms, drawnAgain.code).next()).players, []);
    await sleep(IDLE_LIMIT + SLACK);
    assert.deepEqual(await rooms.readStored(drawnAgain.code), []);
  });

  test('tells the screens how long is left', async (t) => {
    const { code } = await rooms.createRoom();
    const screen = await openPage(t, code);
    const isNear = (left, expected) => assert.ok(Math.abs(left - expected) < SLACK, `${left} ms`);
    isNear(screen.view.expiresIn, IDLE_LIMIT);

    await sleep(IDLE_LIMIT / 2);
    isNear((await connect(t, rooms, code).next()).expiresIn, IDLE_LIMIT / 2);
    await rooms.act(code, joinAs('Ana'));
    isNear((await screen.next()).expiresIn, IDLE_LIMIT);
  });
});
