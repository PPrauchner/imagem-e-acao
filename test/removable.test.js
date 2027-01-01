/** @file Who the shared screen offers to remove. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { listRemovable } from '../public/shared/removable.js';

const ana = { id: 'p1', name: 'Ana' };
const eva = { id: 'p2', name: 'Eva' };
const view = {
  resumeChoice: false,
  matchPhase: 'preparation',
  players: [ana, eva],
  teams: [{ id: 't1', playerIds: ['p1'] }],
};

test('before the start, anyone can be removed', () => {
  assert.deepEqual(listRemovable(view), [ana, eva]);
});

test('during the Match, only who has no Team can be removed', () => {
  assert.deepEqual(listRemovable({ ...view, matchPhase: 'in-progress' }), [eva]);
});

test('nobody can be removed after the Match, or before the Host chooses to continue', () => {
  assert.deepEqual(listRemovable({ ...view, matchPhase: 'finished' }), []);
  assert.deepEqual(listRemovable({ ...view, resumeChoice: true }), []);
});
