/**
 * @file Test point 2, the running server: what it sends while nothing happens.
 *
 * Apart from the other tests because of the mocked timers: a connection of another test that
 * closed meanwhile would never have its real timer cleared, and the process would not end.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { start } from './support/client.js';

test('a page hears from the server even when nothing happens in the game', { timeout: 10_000 }, async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const server = await start(t);
  const response = await fetch(`${server.origin}/api/events`);
  const messages = response.body.pipeThrough(new TextDecoderStream()).getReader();
  t.after(() => messages.cancel());
  assert.match((await messages.read()).value, /^data: /);

  for (let beat = 0; beat < 2; beat++) {
    t.mock.timers.tick(5_000);
    assert.equal((await messages.read()).value, 'event: heartbeat\ndata:\n\n');
  }
});
