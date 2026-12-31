/** @file Rules about forming the Teams before the Match. */
import { shuffle } from './luck.js';
import { Refusal } from './refusal.js';
import { MATCH_PHASES } from './state.js';

/**
 * Colors by the name shown to people. `public/common/teams.css` paints each one. The icons
 * are plain symbols, not emoji: every device draws them in the color of the text.
 */
const TEAM_LOOKS = [
  { name: 'Laranja', color: 'orange', icon: '★' },
  { name: 'Azul', color: 'blue', icon: '●' },
  { name: 'Verde', color: 'green', icon: '▲' },
  { name: 'Rosa', color: 'pink', icon: '◆' },
  { name: 'Amarela', color: 'yellow', icon: '■' },
  { name: 'Turquesa', color: 'turquoise', icon: '♪' },
  { name: 'Vermelha', color: 'red', icon: '✚' },
  { name: 'Cinza', color: 'gray', icon: '☾' },
];

/** Past the last color they start over, numbered so that names and icons stay unique. */
function lookOf(index) {
  const { name, color, icon } = TEAM_LOOKS[index % TEAM_LOOKS.length];
  const lap = Math.floor(index / TEAM_LOOKS.length) + 1;
  return lap === 1
    ? { name, color, icon }
    : { name: `${name} ${lap}`, color, icon: `${icon}${lap}` };
}

/** @returns {import('./state.js').Team} The Team with the id and the look of this index. */
function createTeam(index) {
  return { id: `t${index + 1}`, ...lookOf(index), playerIds: [], position: 0 };
}

/**
 * Puts everyone in pairs, plus one trio when the number is odd, replacing previous Teams.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started, the choice is free or there are not two Players.
 */
function drawTeams(state, action, { random }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('As Equipes só podem ser sorteadas antes do início.');
  }
  if (state.freeChoice) throw new Refusal('Desligue a escolha livre para sortear.');
  if (state.players.length < 2) {
    throw new Refusal('Espere mais Jogadores entrarem para sortear.');
  }

  const teams = Array.from({ length: Math.floor(state.players.length / 2) }, (_, index) =>
    createTeam(index),
  );
  shuffle(state.players, random).forEach(({ id }, index) => {
    teams[index % teams.length].playerIds.push(id);
  });
  return { ...state, teams };
}

/**
 * Turns the free choice on, which leaves everyone without a Team to choose one, or off, which
 * keeps the Teams already chosen.
 *
 * @param {import('./state.js').GameState} state
 * @param {{enabled: unknown}} action
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started or the action does not say on or off.
 */
function setFreeChoice(state, { enabled }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('A escolha livre só pode mudar antes do início.');
  }
  if (typeof enabled !== 'boolean') throw new Refusal('Diga se a escolha é livre ou não.');
  if (enabled === state.freeChoice) return state;
  return settleTeams({ ...state, freeChoice: enabled, teams: enabled ? [] : state.teams });
}

/**
 * Brings the Teams back to what the preparation asks for, after Players came, went or moved.
 *
 * @param {import('./state.js').GameState} state - In preparation.
 * @returns {import('./state.js').GameState} With the free choice, one Team for every 2 Players;
 *   otherwise, no Team with nobody in it.
 */
export function settleTeams(state) {
  if (!state.freeChoice) {
    return { ...state, teams: state.teams.filter(({ playerIds }) => playerIds.length > 0) };
  }
  const teams = [...state.teams];
  const count = Math.floor(state.players.length / 2);
  while (teams.length > count) teams.splice(findSmallest(teams), 1);
  for (let index = 0; teams.length < count; index++) {
    const team = createTeam(index);
    if (!teams.some(({ id }) => id === team.id)) teams.push(team);
  }
  return { ...state, teams };
}

/** The last of the smallest ones, so that as few people as possible lose their Team. */
function findSmallest(teams) {
  const smallest = Math.min(...teams.map(({ playerIds }) => playerIds.length));
  return teams.findLastIndex(({ playerIds }) => playerIds.length === smallest);
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const teamActions = {
  'draw-teams': { by: 'host', apply: drawTeams },
  'set-free-choice': { by: 'host', apply: setFreeChoice },
};
