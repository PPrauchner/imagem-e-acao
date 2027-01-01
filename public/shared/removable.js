/** @file Who the Host can remove now. */

/**
 * @param {import('../../src/server/view.js').View} view
 * @returns {{id: string, name: string}[]} Anyone before the Match; during it, who has no Team.
 */
export function listRemovable({ resumeChoice, matchPhase, players, teams }) {
  if (resumeChoice || matchPhase === 'finished') return [];
  if (matchPhase === 'preparation') return players;
  const placed = new Set(teams.flatMap(({ playerIds }) => playerIds));
  return players.filter(({ id }) => !placed.has(id));
}
