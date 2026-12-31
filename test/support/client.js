/** @file Simulated clients for the tests that run the real server. */
import { request } from 'node:http';

import { startServer } from '../../src/server/server.js';
import { fakeDeck } from './fake-deck.js';

/**
 * Starts a server on a free port and closes it when the test ends.
 *
 * @param {import('node:test').TestContext} t
 * @param {object} [options] - Passed on to `startServer`.
 */
export async function start(t, options) {
  const server = await startServer({ port: 0, deck: fakeDeck, ...options });
  let closing;
  const close = () => (closing ??= server.close());
  t.after(close);
  const origin = `http://localhost:${server.port}`;
  return {
    port: server.port,
    origin,
    /** Stops it before the end of the test, as closing the game does. */
    close,
    /** Sends an action the way a phone does. */
    act: (action, options) => post(`${origin}/api/actions`, action, options),
    /** Sends an action the way the shared screen does, unless the options say otherwise. */
    actAsHost: (action, { base = origin, headers = { origin } } = {}) =>
      post(`${base}/api/host/actions`, action, { headers }),
  };
}

/**
 * Sends raw headers, including `Origin`, which `fetch` does not let us set.
 *
 * @param {string} url
 * @param {object | string} body - A string is sent as is.
 * @param {{headers?: Record<string, string>}} [options]
 * @returns {Promise<{status: number, body: object}>}
 */
function post(url, body, { headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const outgoing = request(
      url,
      { method: 'POST', headers: { 'content-type': 'application/json', ...headers } },
      async (response) => {
        const text = (await response.toArray()).join('');
        resolve({ status: response.statusCode, body: JSON.parse(text) });
      },
    );
    outgoing.on('error', reject);
    outgoing.end(typeof body === 'string' ? body : JSON.stringify(body));
  });
}

/**
 * Opens an event stream, as a page does.
 *
 * @param {import('node:test').TestContext} t
 * @param {{origin: string}} server
 * @param {string} [token] - The Player's token; without it, the stream is the shared screen's.
 * @returns {Promise<{next: () => Promise<object>, close: () => void}>} `next` waits for the
 *   next view; `close` drops the connection, as a locked phone does.
 */
export async function connect(t, { origin }, token) {
  const controller = new AbortController();
  t.after(() => controller.abort());
  const query = token === undefined ? '' : `?token=${encodeURIComponent(token)}`;
  const response = await fetch(`${origin}/api/events${query}`, { signal: controller.signal });
  const views = readViews(response.body);
  return {
    next: async () => (await views.next()).value,
    close: () => controller.abort(),
  };
}

async function* readViews(body) {
  let buffer = '';
  for await (const chunk of body.pipeThrough(new TextDecoderStream())) {
    buffer += chunk;
    const messages = buffer.split('\n\n');
    buffer = messages.pop();
    for (const message of messages) yield JSON.parse(message.replace(/^data: /, ''));
  }
}
