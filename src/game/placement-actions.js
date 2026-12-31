/** @file Rules about who goes to which Team, one Player at a time. */
import { callAgain } from './absence-actions.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES, TURN_PHASES } from './state.js';
import { settleTeams } from './team-actions.js';
import { MIN_TEAM_SIZE } from './teams.js';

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

/**
 * The Host moves a Player to another Team, or gives one to who has none: before the Match
 * starts, or between Turns, when the next one was announced but has not begun.
 *
 * @param {import('./state.js').GameState} state
 * @param {{playerId: unknown, teamId: unknown}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If it is not the time, there is no such Player or Team, or the Team they
 *   leave would be too small to go on with the Match.
 */
function movePlayer(state, { playerId, teamId }) {
  const isPreparing = state.match.phase === MATCH_PHASES.PREPARATION;
  if (!isPreparing && state.turn.phase !== TURN_PHASES.TURN_DONE) {
    throw new Refusal('Jogadores só mudam de Equipe antes do início ou entre Turnos.');
  }
  if (!state.players.some(({ id }) => id === playerId)) {
    throw new Refusal('Esse Jogador já não está no jogo.');
  }
  const placed = placePlayer(state, playerId, teamId);
  if (placed === state) return state;
  if (isPreparing) return settleTeams(placed);

  const left = state.teams.find(({ playerIds }) => playerIds.includes(playerId));
  if (left && left.playerIds.length <= MIN_TEAM_SIZE) {
    throw new Refusal(`A Equipe ${left.name} ficaria com menos de ${MIN_TEAM_SIZE} Jogadores.`);
  }
  return continueMatch(placed);
}

/** Goes on with the Match after a move: who was called to act next may have left the Team. */
function continueMatch(state) {
  const { teams, correction } = state;
  return callAgain({ ...state, correction: correction && keepPlacement(correction, teams) });
}

/**
 * Correcting the result must not undo the move. The Teams to go back to get the people and the
 * order of now, in which who acted has already gone to the end.
 */
function keepPlacement(correction, teams) {
  const playerIdsByTeam = new Map(teams.map(({ id, playerIds }) => [id, playerIds]));
  return {
    ...correction,
    teams: correction.teams.map((team) => ({ ...team, playerIds: playerIdsByTeam.get(team.id) })),
    spentPerformerId: correction.turn.performerId,
  };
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
  'move-player': { by: 'host', apply: movePlayer },
};
