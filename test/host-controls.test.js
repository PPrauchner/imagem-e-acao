import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { connect, send, sendAsHost } from './helpers/client.js';

test('a control of the Anfitrião is accepted only from the game page on this machine', async (t) => {
  const server = await startServer({ port: 0 });
  t.after(() => server.close());

  const screen = await connect(server.url);
  const { stamp } = await screen.next();

  assert.equal((await send(server.url, { type: 'end', ...stamp })).accepted, false, 'a phone sends no Origin of the page');
  assert.equal((await send(server.url, { type: 'end', ...stamp }, { Origin: 'http://evil.example' })).accepted, false);
  assert.equal((await sendAsHost(server.url, { type: 'end', ...stamp })).accepted, true);
  assert.equal((await screen.next()).match.phase, 'finished');
  screen.close();
});
