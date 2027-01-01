/** @file What the phone tells in text, to finish a Match without the shared screen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { describePosition, findTurnCategory } from '../public/player/match-summary.js';

test('the position of a Team is told in relation to the finish', () => {
  assert.equal(describePosition(0, 20), 'Largada, faltam 20 Casas');
  assert.equal(describePosition(7, 20), 'Casa 7, faltam 13 Casas');
  assert.equal(describePosition(39, 40), 'Casa 39, falta 1 Casa');
  assert.equal(describePosition(20, 20), 'Chegada');
});

test('the Category of the Turn is the one rolled, and stays until the Pawn has moved', () => {
  const action = { id: 'action', name: 'Ação' };
  const object = { id: 'object', name: 'Objeto' };
  const viewAt = (phase, category) => ({
    moment: { turn: 2, phase, allPlay: false },
    turn: { category },
    lastResult: { category: object },
  });
  assert.equal(findTurnCategory(viewAt('card-dealt', action)), action);
  assert.equal(findTurnCategory(viewAt('awaiting-movement-roll', null)), object);
  // The last result is still there, but of the Turn before.
  assert.equal(findTurnCategory(viewAt('turn-done', null)), null);
  assert.equal(findTurnCategory(viewAt('awaiting-category-roll', null)), null);
});
