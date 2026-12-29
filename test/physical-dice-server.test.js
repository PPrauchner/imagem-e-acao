import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { CATEGORIES } from '../src/deck.js';
import { connect, send, sendAsHost } from './helpers/client.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, ['Segredo']]));

test('only the Anfitrião turns the Dado físico on, and the server refuses faces outside 1 to 6', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS });
  t.after(() => server.close());
  const screen = await connect(server.url);
  let view = await screen.next();
  assert.equal(view.physicalDice, false, 'off by default');
  for (const name of ['Ana', 'Bia', 'Caio', 'Davi']) {
    await send(server.url, { type: 'join', name, ...view.stamp });
    view = await screen.next();
  }
  const toggle = { type: 'setPhysicalDice', enabled: true, ...view.stamp };
  assert.equal((await send(server.url, toggle)).accepted, false, 'a phone cannot turn it on');
  assert.equal((await sendAsHost(server.url, toggle)).accepted, true);
  view = await screen.next();
  assert.equal(view.physicalDice, true);
  await sendAsHost(server.url, { type: 'drawTeams', ...view.stamp });
  view = await screen.next();
  await sendAsHost(server.url, { type: 'start', ...view.stamp });
  view = await screen.next();

  const roll = { type: 'rollCategory', playerId: view.turn.performerId, ...view.stamp };
  for (const face of [0, 7, 3.5, '2']) {
    assert.equal((await send(server.url, { ...roll, face })).accepted, false, `face ${face}`);
  }
  assert.equal((await send(server.url, { ...roll, face: 3 })).accepted, true);
  assert.equal((await screen.next()).turn.category, CATEGORIES[2]);
  screen.close();
});
