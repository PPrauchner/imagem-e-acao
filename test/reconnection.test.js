/**
 * @file The part of the pages that keeps them connected, against the running Worker.
 *
 * Apart from the other tests of the Rooms because it puts a simulated page in the globals.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer, connect as connectTo } from 'node:net';
import { after, before, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { receiveViews } from '../public/common/connection.js';
import { startRooms } from './support/rooms.js';

const PREPARATION = { turn: 0, phase: 'preparation', allPlay: false };

let rooms;

before(async () => {
  rooms = await startRooms();
});

after(() => rooms?.close());

/**
 * A network between the page and the Worker, to be cut.
 *
 * @param {import('node:test').TestContext} t
 * @returns {Promise<{origin: string, drop: () => void}>} `drop` cuts every connection open now,
 *   without a goodbye; new ones work.
 */
async function openNetwork(t) {
  const ends = new Set();
  const drop = () => {
    for (const end of ends) end.destroy();
    ends.clear();
  };
  const { hostname, port } = new URL(rooms.origin);
  const relay = createServer((page) => {
    const server = connectTo(Number(port), hostname);
    for (const end of [page, server]) {
      ends.add(end);
      end.on('error', () => {});
    }
    page.pipe(server).pipe(page);
  });
  relay.listen(0, '127.0.0.1');
  await once(relay, 'listening');
  t.after(() => {
    relay.close();
    drop();
  });
  return { origin: `http://127.0.0.1:${relay.address().port}`, drop };
}

/**
 * Opens the page of a Player, with the real connection.
 *
 * @param {import('node:test').TestContext} t
 * @param {string} origin - Where the page reaches the Worker.
 * @param {string} code
 * @param {string} token
 * @returns {{sockets: WebSocket[], warning: {hidden: boolean}, unlock: () => void,
 *   viewWhere: (condition: (view: object) => boolean) => Promise<object>}} `viewWhere` waits up
 *   to 10 s for the page to draw a view like that.
 */
function openPage(t, origin, code, token) {
  const sockets = [];
  t.mock.method(globalThis, 'WebSocket', class extends WebSocket {
    constructor(url) {
      super(url);
      sockets.push(this);
    }
  });
  const warning = { hidden: true };
  globalThis.document = Object.assign(new EventTarget(), {
    visibilityState: 'visible',
    querySelector: () => warning,
  });
  globalThis.localStorage = { getItem: () => null };
  globalThis.location = new URL(`/sala/${code}`, origin);

  let drawn = null;
  t.after(receiveViews(token, (view) => {
    drawn = view;
  }));
  return {
    sockets,
    warning,
    unlock: () => document.dispatchEvent(new Event('visibilitychange')),
    async viewWhere(condition) {
      for (const end = Date.now() + 10_000; Date.now() < end; await sleep(20)) {
        if (drawn && condition(drawn)) return drawn;
      }
      throw new Error('no such view');
    },
  };
}

const join = async (code, name) =>
  (await rooms.act(code, { type: 'join', ...PREPARATION, name })).body.token;

test('after a drop, the page comes back by itself to the same Player and the current state', { timeout: 30_000 }, async (t) => {
  const { code, hostKey } = await rooms.createRoom();
  const network = await openNetwork(t);
  const page = openPage(t, network.origin, code, await join(code, 'Ana'));
  await page.viewWhere(({ players }) => players.length === 1);

  network.drop();
  await once(page.sockets[0], 'close');
  assert.equal(page.warning.hidden, false);
  await join(code, 'Beto');
  await rooms.actAsHost(code, { type: 'choose-board-size', ...PREPARATION, size: 40 }, hostKey);

  const view = await page.viewWhere(({ players }) => players.length === 2);
  assert.deepEqual([view.me.name, view.boardSize], ['Ana', 40]);
  assert.equal(page.warning.hidden, true);
  assert.equal(page.sockets.length, 2);
});

test('an unlocked phone with a live connection keeps it, and goes on receiving', { timeout: 30_000 }, async (t) => {
  const { code } = await rooms.createRoom();
  const page = openPage(t, rooms.origin, code, await join(code, 'Ana'));
  await page.viewWhere(({ players }) => players.length === 1);

  page.unlock();
  // Above the time the page waits for the answer.
  await sleep(3_500);
  await join(code, 'Beto');
  await page.viewWhere(({ players }) => players.length === 2);
  assert.equal(page.sockets.length, 1);
  assert.equal(page.warning.hidden, true);
});
