/** @file Simulated clients for the tests that run the real Worker, on local wrangler. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { unstable_startWorker as startWorker } from 'wrangler';

/** The one for the tests, with a made-up Deck. */
const TEST_WORKER = join(import.meta.dirname, 'rooms-worker.js');

/**
 * Starts the Worker on a free port.
 *
 * @param {object} [options]
 * @param {string} [options.entrypoint] - Another Worker, such as the real one.
 * @param {string} [options.storage] - A folder to keep the Rooms in, which stays after the
 *   Worker closes. Without it, they go to a new one that does not.
 * @param {string} [options.lanAddress] - What `npm start` tells the Worker about the notebook.
 * @param {number} [options.idleLimit] - How long a Room lasts without use, in milliseconds; only
 *   for the Worker of the tests.
 * @param {number} [options.limitWindow] - For how long an origin has its wrong codes and its new
 *   Rooms counted, in milliseconds; only for the Worker of the tests.
 * @param {number} [options.stateFormat] - The version of the format of what the Rooms keep; only
 *   for the Worker of the tests.
 */
export async function startRooms({
  entrypoint = TEST_WORKER,
  storage,
  lanAddress,
  idleLimit,
  limitWindow,
  stateFormat,
} = {}) {
  const persist = storage ?? (await mkdtemp(join(tmpdir(), 'imagem-e-acao-salas-')));
  const worker = await startWorker({
    config: join(import.meta.dirname, '..', '..', 'wrangler.jsonc'),
    entrypoint,
    bindings: {
      ...(lanAddress && { LAN_ADDRESS: { type: 'plain_text', value: lanAddress } }),
      ...(idleLimit && { TEST_IDLE_LIMIT: { type: 'json', value: idleLimit } }),
      ...(limitWindow && { TEST_LIMIT_WINDOW: { type: 'json', value: limitWindow } }),
      ...(stateFormat && { TEST_STATE_FORMAT: { type: 'json', value: stateFormat } }),
    },
    dev: {
      server: { hostname: '127.0.0.1', port: 0 },
      inspector: false,
      persist,
      watch: false,
      logLevel: 'error',
    },
  });
  await worker.ready;
  const { origin } = await worker.url;

  /**
   * The same Worker, reached from another network.
   *
   * @param {string} address - The one the platform would tell the Worker.
   */
  const from = (address) => {
    const network = { 'cf-connecting-ip': address };
    return {
      origin,
      headers: network,
      /** What the home page does to create a Room, with the whole answer. */
      askForRoom: () => post(`${origin}/api/rooms`, '', network),
      /** Sends an action the way a phone does. */
      act: (code, action, token) =>
        post(`${origin}/api/rooms/${code}/actions`, action, {
          ...network,
          ...(token && { 'x-player-token': token }),
        }),
      /** Sends an action the way the shared screen does. */
      actAsHost: (code, action, hostKey) =>
        post(`${origin}/api/rooms/${code}/host/actions`, action, {
          ...network,
          ...(hostKey && { 'x-host-key': hostKey }),
        }),
    };
  };

  return {
    ...from('192.0.2.1'),
    from,
    /** What the home page does to create a Room, each time from a network without others. */
    createRoom: async () => (await from(drawAddress()).askForRoom()).body,
    /** Asks what this browser still is in the Room, the way the home page does. */
    identify: async (code, { token, hostKey } = {}) => {
      const headers = {
        ...(token && { 'x-player-token': token }),
        ...(hostKey && { 'x-host-key': hostKey }),
      };
      const response = await fetch(`${origin}/api/rooms/${code}/identity`, { headers });
      return { status: response.status, body: await response.json() };
    },
    /** Makes the time of every Turn of the Room last this many milliseconds. */
    setTurnDuration: (code, duration) =>
      fetch(`${origin}/test/rooms/${code}/turn-duration`, {
        method: 'POST',
        body: JSON.stringify(duration),
      }),
    /** How many times the Room came to memory: once more after each hibernation. */
    countStarts: async (code) => (await fetch(`${origin}/test/rooms/${code}/starts`)).json(),
    /** What is in the storage of the Room, except what the tests themselves keep there. */
    readStored: async (code) => (await fetch(`${origin}/test/rooms/${code}/stored`)).json(),
    /** Creates a Room with this code, as if it had been drawn. False when it is in use. */
    createRoomAs: async (code, hostKey) => {
      const body = JSON.stringify(hostKey);
      return (await fetch(`${origin}/test/rooms/${code}/create`, { method: 'POST', body })).json();
    },
    /** Makes the Room lose its alarm, as when the platform gives up on one. */
    loseAlarm: (code) => fetch(`${origin}/test/rooms/${code}/lose-alarm`, { method: 'POST' }),
    async close() {
      await worker.dispose();
      if (storage) return;
      await rm(persist, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    },
  };
}

/** @returns {string} An address of a network that no other test uses. */
export function drawAddress() {
  return `10.${Array.from(crypto.getRandomValues(new Uint8Array(3))).join('.')}`;
}

async function post(url, body, headers) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

/**
 * Connects to a Room, as a page does.
 *
 * @param {import('node:test').TestContext} t
 * @param {{origin: string, headers?: Record<string, string>}} rooms - From `startRooms` or `from`.
 * @param {string} code
 * @param {string} [token] - The Player's token; without it, the connection is the shared
 *   screen's.
 * @param {string} [hostKey] - The key of the Room, in the browser that has it.
 * @returns {{next: () => Promise<object | string>, send: (text: string) => void,
 *   close: () => void, closed: Promise<number>, reason: Promise<string>}} `next` waits up to 3 s for the next message, a view unless it is
 *   plain text; `close` drops the connection, as a locked phone does; `closed` is the code the
 *   connection closes with and `reason` the text that comes with it.
 */
export function connect(t, { origin, headers }, code, token, hostKey) {
  const url = new URL(`${origin.replace(/^http/, 'ws')}/api/rooms/${code}/connection`);
  if (token !== undefined) url.searchParams.set('token', token);
  if (hostKey !== undefined) url.searchParams.set('hostKey', hostKey);
  const socket = new WebSocket(url, { headers });
  t.after(() => socket.close());

  const received = [];
  let arrived = () => {};
  socket.onmessage = ({ data }) => {
    received.push(data.startsWith('{') ? JSON.parse(data) : data);
    arrived();
  };
  const closing = new Promise((resolve) => {
    socket.onclose = resolve;
  });
  return {
    async next() {
      if (received.length === 0) {
        await new Promise((resolve, reject) => {
          const giveUp = setTimeout(() => reject(new Error('no message')), 3_000);
          arrived = () => {
            clearTimeout(giveUp);
            resolve();
          };
        });
      }
      return received.shift();
    },
    send: (text) => socket.send(text),
    close: () => socket.close(),
    closed: closing.then(({ code: closeCode }) => closeCode),
    reason: closing.then(({ reason }) => reason),
  };
}
