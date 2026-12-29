/**
 * @file Tells the Player their name and Team, who has joined until there are Teams, and
 * when the game waits for the Host.
 */
import { drawPlayerList } from '/common/player-list.js';

const resumeWait = document.querySelector('#resume-wait');
const lobby = document.querySelector('#lobby');
const myName = document.querySelector('#my-name');
const myTeam = document.querySelector('#my-team');
const arrivals = document.querySelector('#arrivals');
const playerCount = document.querySelector('#player-count');
const playerList = document.querySelector('#player-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawLobby(view) {
  resumeWait.hidden = !view.resumeChoice;
  lobby.hidden = view.me === null;
  myName.textContent = view.me?.name ?? '';
  myTeam.textContent = describeMyTeam(view);
  arrivals.hidden = view.teams.length > 0;
  playerCount.textContent = view.players.length;
  drawPlayerList(playerList, view);
}

function describeMyTeam({ teams, turn, me }) {
  if (me === null || teams.length === 0) return '';
  const team = teams.find(({ playerIds }) => playerIds.includes(me.id));
  if (team) return `Sua Equipe: ${team.name}`;
  return turn
    ? 'Você está sem Equipe. Por enquanto, só assiste.'
    : 'Você ainda está sem Equipe. Aguarde o próximo sorteio.';
}
