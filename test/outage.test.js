/** @file How the pages tell why the game does not answer. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { askGame } from '../public/common/outage.js';

const LIMIT = 'O limite gratuito de hoje acabou. O jogo volta às 21h.';
const OFFLINE = 'Sem internet. Confira a conexão deste aparelho.';
const NO_ANSWER = 'O jogo não respondeu. Tente de novo.';

const html = (text, status) =>
  new Response(text, { status, headers: { 'content-type': 'text/html' } });

/** Tells the page whether the device has a network. */
const simulateOnline = (t, isOnline) => {
  Object.defineProperty(navigator, 'onLine', { value: isOnline, configurable: true });
  t.after(() => delete navigator.onLine);
};

/** What the page says when the network gives this. */
async function messageFor(t, answer) {
  t.mock.method(globalThis, 'fetch', answer);
  const { value, failure } = await askGame('/api/rooms');
  assert.equal(value, undefined);
  assert.equal(failure.accepted, false);
  return failure.message;
}

test('only a device without internet is told to check it', async (t) => {
  const refuse = () => Promise.reject(new TypeError('Failed to fetch'));
  simulateOnline(t, true);
  assert.equal(await messageFor(t, refuse), NO_ANSWER);
  simulateOnline(t, false);
  assert.equal(await messageFor(t, refuse), OFFLINE);
});

test('each reason for not answering has its own warning', async (t) => {
  for (const [name, answer, message] of [
    ['daily limit of requests', () => html('Error 1027', 429), LIMIT],
    ['the same, with another status', () => html('<h1>Error 1027</h1>', 503), LIMIT],
    ['daily limit of the Rooms', () => Response.json({ accepted: false, reason: 'daily-limit' }, { status: 503 }), LIMIT],
    ['no answer in time', () => Promise.reject(new DOMException('', 'TimeoutError')), NO_ANSWER],
    ['broken server', () => html('Error 1101', 500), NO_ANSWER],
    ['login page of a Wi-Fi', () => html('<p>Entre</p>', 200), NO_ANSWER],
  ]) {
    assert.equal(await messageFor(t, async () => answer()), message, name);
  }
});

test('what the game refuses keeps the words of the game', async (t) => {
  for (const [reason, status] of [['no-room', 404], ['limited', 429]]) {
    const refusal = { accepted: false, reason, message: `porque ${reason}` };
    t.mock.method(globalThis, 'fetch', async () => Response.json(refusal, { status }));
    assert.deepEqual(await askGame('/api/rooms'), { failure: refusal });
  }
});

test('a request that nobody answers is given up', { timeout: 20_000 }, async (t) => {
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort(new DOMException('', 'TimeoutError')));
  const wait = (_path, { signal }) =>
    new Promise((_resolve, reject) => {
      if (signal.aborted) reject(signal.reason);
    });
  assert.equal(await messageFor(t, wait), NO_ANSWER);
});
