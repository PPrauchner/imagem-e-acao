/**
 * @file Tells the Player their name and Team, and who has joined until there are Teams.
 */
import { drawPlayerList } from '/common/player-list.js';

const lobby = document.querySelector('#lobby');
const myName = document.querySelector('#my-name');
const myTeam = document.querySelector('#my-team');
const arrivals = document.querySelector('#arrivals');
const playerCount = document.querySelector('#player-count');
const playerList = document.querySelector('#player-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawLobby(view) {
  lobby.hidden = view.me === null;
  myName.textContent = view.me?.name ?? '';
  myTeam.textContent = describeMyTeam(view);
  arrivals.hidden = view.teams.length > 0;
  playerCount.textContent = view.players.length;
  drawPlayerList(playerList, view);
}

function describeMyTeam({ teams, turn, freeChoice, me }) {
  if (me === null || teams.length === 0) return '';
  const team = teams.find(({ playerIds }) => playerIds.includes(me.id));
  if (team) return `Sua Equipe: ${team.name}`;
  if (turn) return 'Você está sem Equipe. Só assiste até o Anfitrião incluir você em uma.';
  return freeChoice
    ? 'Você ainda está sem Equipe.'
    : 'Você ainda está sem Equipe. Aguarde o Anfitrião.';
}
