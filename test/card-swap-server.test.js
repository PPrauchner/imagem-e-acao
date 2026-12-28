import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../src/server.js';
import { CATEGORIES } from '../src/deck.js';
import { connect, send } from './helpers/client.js';
import { startedMatch } from './helpers/match.js';

const CARDS = Object.fromEntries(CATEGORIES.map((category) => [category, ['Segredo 1', 'Segredo 2']]));

test('the Carta swapped and the new one reach nobody but the Atuante, who can swap once', async (t) => {
  const server = await startServer({ port: 0, random: () => 0, cards: CARDS });
  t.after(() => server.close());
  const { screen, view } = await startedMatch(server.url);
  const performerId = view.turn.performerId;
  const performer = await connect(server.url, performerId);
  await performer.next();

  await send(server.url, { type: 'rollCategory', playerId: performerId, ...view.stamp });
  const dealt = await performer.next();
  await screen.next();
  assert.equal(dealt.turn.cardSwapped, false);
  const answer = await send(server.url, { type: 'swapCard', playerId: performerId, ...dealt.stamp });
  assert.equal(answer.accepted, true);
  const swapped = await performer.next();
  assert.equal(swapped.turn.card, 'Segredo 2');
  assert.equal(swapped.turn.cardSwapped, true);
  const seenByScreen = await screen.next();
  assert.equal(seenByScreen.turn.cardSwapped, true);
  assert.ok(!JSON.stringify(seenByScreen).includes('Segredo'), 'neither Carta is sent to the others');
  assert.equal((await send(server.url, { type: 'swapCard', playerId: performerId, ...swapped.stamp })).accepted, false);
  for (const connection of [performer, screen]) connection.close();
});
