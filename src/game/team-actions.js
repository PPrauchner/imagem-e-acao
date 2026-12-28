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

/**
 * Puts everyone in pairs, plus one trio when the number is odd, replacing previous Teams.
 *
 * @param {import('./state.js').GameState} state
 * @param {import('./game.js').Action} action
 * @param {import('./game.js').Context} context
 * @returns {import('./state.js').GameState}
 * @throws {Refusal} If the Match has started or there are not two Players.
 */
function drawTeams(state, action, { random }) {
  if (state.match.phase !== MATCH_PHASES.PREPARATION) {
    throw new Refusal('As Equipes só podem ser sorteadas antes do início.');
  }
  if (state.players.length < 2) {
    throw new Refusal('Espere mais Jogadores entrarem para sortear.');
  }

  const teams = Array.from({ length: Math.floor(state.players.length / 2) }, (_, index) => ({
    id: `t${index + 1}`,
    ...lookOf(index),
    playerIds: [],
    position: 0,
  }));
  shuffle(state.players, random).forEach(({ id }, index) => {
    teams[index % teams.length].playerIds.push(id);
  });
  return { ...state, teams };
}

/** @type {Record<string, import('./game.js').ActionRule>} */
export const teamActions = {
  'draw-teams': { by: 'host', apply: drawTeams },
};
