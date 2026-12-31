/** @file Which die this phone has to roll. No DOM here, so that it can be tested. */

/**
 * @param {import('../../src/server/view.js').View} view
 * @returns {'roll-category' | 'roll-movement' | null} The action to send; null when there is
 *   nothing for this Player to roll.
 */
export function findPendingRoll({ moment, turn, teams, lastResult, me }) {
  if (me === null) return null;
  if (moment.phase === 'awaiting-movement-roll') {
    const mover = teams.find(({ id }) => id === lastResult.teamId);
    return mover.playerIds.includes(me.id) ? 'roll-movement' : null;
  }
  const isCategoryRoll = ['awaiting-category-roll', 'turn-done'].includes(moment.phase);
  return isCategoryRoll && turn.performerId === me.id ? 'roll-category' : null;
}
