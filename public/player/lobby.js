/** @file What the phone shows before the Match: who has joined. */
import { drawPlayerList } from '/common/player-list.js';

const lobby = document.querySelector('#lobby');
const myName = document.querySelector('#my-name');
const playerCount = document.querySelector('#player-count');
const playerList = document.querySelector('#player-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawLobby(view) {
  lobby.hidden = view.me === null;
  myName.textContent = view.me?.name ?? '';
  playerCount.textContent = view.players.length;
  drawPlayerList(playerList, view);
}
