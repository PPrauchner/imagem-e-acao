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
 */
export async function startRooms({
  entrypoint = TEST_WORKER,
  storage,
  lanAddress,
  idleLimit,
} = {}) {
  const persist = storage ?? (await mkdtemp(join(tmpdir(), 'imagem-e-acao-salas-')));
  const worker = await startWorker({
    config: join(import.meta.dirname, '..', '..', 'wrangler.jsonc'),
    entrypoint,
    bindings: {
      ...(lanAddress && { LAN_ADDRESS: { type: 'plain_text', value: lanAddress } }),
      ...(idleLimit && { TEST_IDLE_LIMIT: { type: 'json', value: idleLimit } }),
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

  return {
    origin,
    /** What the home page does to create a Room. */
    createRoom: async () => (await fetch(`${origin}/api/rooms`, { method: 'POST' })).json(),
    /** Sends an action the way a phone does. */
    act: (code, action, token) =>
      post(`${origin}/api/rooms/${code}/actions`, action, token && { 'x-player-token': token }),
    /** Sends an action the way the shared screen does. */
    actAsHost: (code, action, hostKey) =>
      post(`${origin}/api/rooms/${code}/host/actions`, action, hostKey && { 'x-host-key': hostKey }),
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
 * @param {{origin: string}} rooms
 * @param {string} code
 * @param {string} [token] - The Player's token; without it, the connection is the shared
 *   screen's.
 * @returns {{next: () => Promise<object | string>, send: (text: string) => void,
 *   close: () => void, closed: Promise<number>}} `next` waits up to 3 s for the next message, a view unless it is
 *   plain text; `close` drops the connection, as a locked phone does; `closed` is the code the connection closes with.
 */
export function connect(t, { origin }, code, token) {
  const query = token === undefined ? '' : `?token=${encodeURIComponent(token)}`;
  const url = `${origin.replace(/^http/, 'ws')}/api/rooms/${code}/connection${query}`;
  const socket = new WebSocket(url);
  t.after(() => socket.close());

  const received = [];
  let arrived = () => {};
  socket.onmessage = ({ data }) => {
    received.push(data.startsWith('{') ? JSON.parse(data) : data);
    arrived();
  };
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
    closed: new Promise((resolve) => {
      socket.onclose = (event) => resolve(event.code);
    }),
  };
}
