/** @file Questions about who is in which Team. */

/**
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').Player[]} Players in no Team, in order of arrival.
 */
export function listTeamless({ players, teams }) {
  const placed = new Set(teams.flatMap(({ playerIds }) => playerIds));
  return players.filter(({ id }) => !placed.has(id));
}
