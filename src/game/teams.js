/** @file Questions about who is in which Team, and who is called to play. */

/** Who mimes and who guesses. */
export const MIN_TEAM_SIZE = 2;

/**
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').Player[]} Players in no Team, in order of arrival.
 */
export function listTeamless({ players, teams }) {
  const placed = new Set(teams.flatMap(({ playerIds }) => playerIds));
  return players.filter(({ id }) => !placed.has(id));
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./state.js').Team} team
 * @returns {string[]} Ids of its Players who are not absent, in the order they act.
 */
export function listPresent({ absentPlayerIds }, { playerIds }) {
  return playerIds.filter((id) => !absentPlayerIds.includes(id));
}

/**
 * The first Team, in playing order, with enough Players present, and the first of them. When
 * no Team has enough, one with anybody present is called, so that the Host can still go on.
 *
 * @param {import('./state.js').GameState} state
 * @param {number} from - Index of the first Team to try. Past the last one, it starts over.
 * @returns {{teamId: string, performerId: string}}
 */
export function findNextCalled(state, from) {
  const start = from % state.teams.length;
  const candidates = [...state.teams.slice(start), ...state.teams.slice(0, start)];
  const team =
    candidates.find((candidate) => listPresent(state, candidate).length >= MIN_TEAM_SIZE) ??
    candidates.find((candidate) => listPresent(state, candidate).length > 0) ??
    candidates[0];
  return { teamId: team.id, performerId: findPerformer(state, team) };
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./state.js').Team} team
 * @returns {string} Who acts next in the Team; with nobody present, the first in its order.
 */
export function findPerformer(state, team) {
  return listPresent(state, team)[0] ?? team.playerIds[0];
}
