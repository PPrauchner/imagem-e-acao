/** @file The minimal Room, running on local wrangler, with clients really connected. */
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';

import { unstable_startWorker as startWorker } from 'wrangler';

/** Above the time the local runtime waits before hibernating an idle Room. */
const IDLE_TIME = 15_000;

let worker;
let baseUrl;
let storage;

before(async () => {
  storage = await mkdtemp(join(tmpdir(), 'sala-prova-'));
  worker = await startWorker({
    config: join(import.meta.dirname, 'wrangler.jsonc'),
    dev: {
      server: { hostname: '127.0.0.1', port: 0 },
      inspector: false,
      persist: storage,
      watch: false,
      logLevel: 'error',
    },
  });
  await worker.ready;
  baseUrl = await worker.url;
});

after(async () => {
  await worker?.dispose();
  await rm(storage, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

/** Connects to a Room; `next` gives each message received, in order, or fails in 3 s. */
async function connect(t, code) {
  const url = new URL(`/api/rooms/${code}/connection`, baseUrl);
  url.protocol = 'ws:';
  const socket = new WebSocket(url);
  const received = [];
  const waiting = [];
  socket.onmessage = ({ data }) => {
    if (waiting.length > 0) waiting.shift()(data);
    else received.push(data);
  };
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error(`no connection to ${url}`));
  });
  t.after(() => socket.close());
  const next = () =>
    received.length > 0
      ? Promise.resolve(received.shift())
      : new Promise((resolve, reject) => {
          const giveUp = setTimeout(() => reject(new Error('no message')), 3_000);
          waiting.push((data) => {
            clearTimeout(giveUp);
            resolve(data);
          });
        });
  return { socket, next, nextState: async () => JSON.parse(await next()) };
}

function setAlarm(code, body) {
  return fetch(new URL(`/api/rooms/${code}/alarm`, baseUrl), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Each test uses its own Room, so they can wait for the clock at the same time.
describe('the minimal Room', { concurrency: true, timeout: 60_000 }, () => {
  test('whoever connects first receives the state', async (t) => {
    const phone = await connect(t, 'AAAA');
    const state = await phone.nextState();
    assert.equal(state.starts, 1);
    assert.equal(state.connections, 1);
    assert.equal(state.alarm, null);
    assert.ok(state.connection.id);
  });

  test('the heartbeat is answered while the Room hibernates, and the connection survives', async (t) => {
    const phone = await connect(t, 'BBBB');
    const before = await phone.nextState();

    for (const end = Date.now() + IDLE_TIME; Date.now() < end; await sleep(3_000)) {
      phone.socket.send('ping');
      assert.equal(await phone.next(), 'pong');
    }

    phone.socket.send('state');
    const later = await phone.nextState();
    assert.equal(later.starts, 2);
    assert.deepEqual(later.connection, before.connection);
  });

  test('the alarm goes off on time with everyone away, and who returns sees it', async (t) => {
    const phone = await connect(t, 'CCCC');
    await phone.nextState();
    assert.equal((await setAlarm('CCCC', { seconds: 4 })).status, 204);
    const { alarm } = await phone.nextState();
    assert.equal(alarm.firedAt, null);
    phone.socket.close();
    await sleep(6_000);

    const back = await (await connect(t, 'CCCC')).nextState();
    assert.equal(back.connections, 1);
    assert.equal(back.alarm.dueAt, alarm.dueAt);
    const delay = Date.parse(back.alarm.firedAt) - Date.parse(alarm.dueAt);
    assert.ok(delay >= 0 && delay < 1_000, `fired ${delay} ms after the time`);
  });

  test('whoever is connected is told when the alarm goes off', async (t) => {
    const phone = await connect(t, 'DDDD');
    await phone.nextState();
    await setAlarm('DDDD', { seconds: 1 });
    assert.equal((await phone.nextState()).alarm.firedAt, null);
    assert.ok((await phone.nextState()).alarm.firedAt);
  });

  test('whoever is connected is told when someone enters', async (t) => {
    const phone = await connect(t, 'FFFF');
    await phone.nextState();
    const other = await connect(t, 'FFFF');
    assert.equal((await other.nextState()).connections, 2);
    assert.equal((await phone.nextState()).connections, 2);
  });

  test('whoever stays connected is told when someone leaves', async (t) => {
    const phone = await connect(t, 'GGGG');
    await phone.nextState();
    const other = await connect(t, 'GGGG');
    await phone.nextState();
    other.socket.close();
    assert.equal((await phone.nextState()).connections, 1);
  });

  test('an alarm without a valid time is refused', async () => {
    for (const body of [{}, null, { seconds: 0 }, { seconds: 1.5 }, { seconds: 3_601 }]) {
      assert.equal((await setAlarm('EEEE', body)).status, 400);
    }
  });
});
