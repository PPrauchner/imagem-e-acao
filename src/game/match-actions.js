/** @file Rules about the course of the Match. */
import { findBoard } from './board.js';
import { shuffle } from './luck.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES, TURN_PHASES, createIdleTurn, createInitialState } from './state.js';
import { settleTeams } from './team-actions.js';
import { MIN_TEAM_SIZE, findNextCalled, listTeamless } from './teams.js';

const MIN_TEAMS = 2;

/**
 * @param {import('./state.js').GameState} state - In preparation.
 * @returns {string | null} Why the Match cannot start yet, as text for the Host; null when
 *   it can.
 */
export function findStartObstacle(state) {
  const minPlayers = MIN_TEAMS * MIN_TEAM_SIZE;
  if (state.players.length < minPlayers) {
    return `Para iniciar, é preciso ter pelo menos ${minPlayers} Jogadores.`;
  }
  if (state.teams.length === 0) return 'Sorteie as Equipes para iniciar.';
  if (state.teams.length < MIN_TEAMS) {
    return `Para iniciar, é preciso ter pelo menos ${MIN_TEAMS} Equipes. Sorteie de novo.`;
  }

  const teamless = listTeamless(state);
  if (teamless.length > 0) {
    const names = teamless.map(({ name }) => name).join(', ');
    return state.freeChoice
      ? `Sem Equipe: ${names}. Falta escolher no celular.`
      : `Sem Equipe: ${names}. Sorteie de novo ou mova para uma Equipe.`;
  }
  const small = state.teams.find(({ playerIds }) => playerIds.length < MIN_TEAM_SIZE);
  if (small) {
    return state.freeChoice
      ? `A Equipe ${small.name} precisa de mais Jogadores. Alguém precisa trocar de Equipe.`
      : `A Equipe ${small.name} precisa de mais Jogadores. Sorteie de novo ou mova alguém.`;
  }
  return null;
}

/**
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started or there is no Board of that size.
 */
function chooseBoardSize(state, { size }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('O tamanho do Tabuleiro só pode ser escolhido antes do início.');
  }
  if (findBoard(size) === null) throw new Refusal('O Tabuleiro tem 20, 30 ou 40 Casas.');
  return { ...state, boardSize: size };
}

/**
 * Draws the playing order and opens the first Turn.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started or something is missing for it to start.
 */
function startMatch(state, action, { random }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('A Partida já foi iniciada.');
  }
  const obstacle = findStartObstacle(state);
  if (obstacle) throw new Refusal(obstacle);

  const teams = shuffle(state.teams, random);
  return {
    ...state,
    match: { ...state.match, phase: MATCH_PHASES.IN_PROGRESS },
    teams,
    turn: {
      number: state.turn.number + 1,
      phase: TURN_PHASES.AWAITING_CATEGORY_ROLL,
      allPlay: false,
      ...findNextCalled({ ...state, teams }, 0),
      category: null,
      card: null,
      cardSwapped: false,
      endsAt: null,
    },
  };
}

/**
 * Goes back to the preparation with the same Players, Teams and settings, all of which can
 * still change. The Cards already used stay used, and the order is drawn at the start. With the
 * free choice, who arrived during the Match may bring one more Team.
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match is not over.
 */
function startRematch(state) {
  if (state.match.phase !== MATCH_PHASES.FINISHED) {
    throw new Refusal('A revanche só começa depois do fim da Partida.');
  }
  return settleTeams({
    ...state,
    match: { phase: MATCH_PHASES.PREPARATION, winnerId: null },
    turn: createIdleTurn(state.turn.number),
    lastResult: null,
    correction: null,
    teams: state.teams.map((team) => ({ ...team, position: 0 })),
  });
}

/**
 * Ends the Match where it stands, with no winner. The last result stays on screen, but
 * correcting it would bring the Match back, so it no longer can be.
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If no Match is in progress.
 */
function endMatch(state) {
  if (state.match.phase !== MATCH_PHASES.IN_PROGRESS) {
    throw new Refusal('Só dá para encerrar uma Partida em andamento.');
  }
  return {
    ...state,
    match: { phase: MATCH_PHASES.FINISHED, winnerId: null },
    turn: createIdleTurn(state.turn.number),
    correction: null,
  };
}

/**
 * Forgets everything, Players and used Cards included. Only the Turn number goes on, so that
 * buttons drawn before no longer count.
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 */
function startOver(state) {
  return { ...createInitialState(), turn: createIdleTurn(state.turn.number + 1) };
}

/**
 * The Host goes on with a saved game, which is already the state. The server only takes it
 * while that choice is open. If the game fell with the time running, nobody knows how much of
 * it was played, so the Performer gets the same Card again and the full time at "Iniciar".
 *
 * @param {import('./state.js').GameState} state
 * @returns {import('./state.js').GameState}
 */
function resumeMatch(state) {
  if (state.turn.phase !== TURN_PHASES.TIME_RUNNING) return state;
  return { ...state, turn: { ...state.turn, phase: TURN_PHASES.CARD_DEALT, endsAt: null } };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const matchActions = {
  'choose-board-size': { by: 'host', apply: chooseBoardSize },
  'start-match': { by: 'host', apply: startMatch },
  'start-rematch': { by: 'host', apply: startRematch },
  'end-match': { by: 'host', apply: endMatch },
  'resume-match': { by: 'host', apply: resumeMatch },
  'start-over': { by: 'host', apply: startOver },
};
