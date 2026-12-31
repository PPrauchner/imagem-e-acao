/** @file Which die the phone has to roll now. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findPendingRoll } from '../public/player/pending-roll.js';

/** t1 is Ana (p1) and Bia (p2), who acts; t2 is Caio (p3). */
function viewAt(phase, meId, { resultTeamId = null } = {}) {
  return {
    moment: { turn: 1, phase, allPlay: false },
    turn: { teamId: 't1', performerId: 'p2' },
    teams: [{ id: 't1', playerIds: ['p2', 'p1'] }, { id: 't2', playerIds: ['p3'] }],
    lastResult: resultTeamId && { teamId: resultTeamId },
    me: meId && { id: meId },
  };
}

test('only the Performer rolls for the Category, when a Turn begins', () => {
  for (const phase of ['awaiting-category-roll', 'turn-done']) {
    assert.equal(findPendingRoll(viewAt(phase, 'p2')), 'roll-category');
    assert.equal(findPendingRoll(viewAt(phase, 'p1')), null);
    assert.equal(findPendingRoll(viewAt(phase, null)), null);
  }
});

test('everyone in the Team that got it right rolls for movement, even if another is acting', () => {
  const at = (meId) => viewAt('awaiting-movement-roll', meId, { resultTeamId: 't2' });
  assert.equal(findPendingRoll(at('p3')), 'roll-movement');
  assert.equal(findPendingRoll(at('p2')), null);
  assert.equal(findPendingRoll(at(null)), null);
});

test('there is nothing to roll in the other phases, nor without a Match', () => {
  for (const phase of ['card-dealt', 'time-running', 'awaiting-result']) {
    assert.equal(findPendingRoll(viewAt(phase, 'p2')), null);
  }
  assert.equal(findPendingRoll({ ...viewAt('finished', 'p2'), turn: null }), null);
});
