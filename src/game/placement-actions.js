/** @file Rules about who goes to which Team, one Player at a time. */
import { Refusal } from './refusal.js';
import { MATCH_PHASES } from './state.js';

/**
 * With the free choice on, a Player goes to the Team they want.
 *
 * @param {import('./state.js').GameState} state
 * @param {{teamId: unknown, actor: {playerId: string}}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started, the choice is not free or there is no such Team.
 */
function chooseTeam(state, { teamId, actor }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('A Equipe só pode ser escolhida antes do início.');
  }
  if (!state.freeChoice) throw new Refusal('A escolha livre está desligada.');
  return placePlayer(state, actor.playerId, teamId);
}

/** Puts the Player at the end of the order of the Team, unless they are already in it. */
function placePlayer(state, playerId, teamId) {
  const target = state.teams.find(({ id }) => id === teamId);
  if (!target) throw new Refusal('Essa Equipe não existe mais. Escolha outra.');
  if (target.playerIds.includes(playerId)) return state;
  return {
    ...state,
    teams: state.teams.map((team) => {
      const others = team.playerIds.filter((id) => id !== playerId);
      return { ...team, playerIds: team === target ? [...others, playerId] : others };
    }),
  };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const placementActions = {
  'choose-team': { by: 'player', apply: chooseTeam },
};
