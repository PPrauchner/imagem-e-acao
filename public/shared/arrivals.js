/** @file Shows on the shared screen who has joined. */
import { drawPlayerList } from '/common/player-list.js';

const playerCount = document.querySelector('#player-count');
const nobodyYet = document.querySelector('#nobody-yet');
const playerList = document.querySelector('#player-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawArrivals(view) {
  playerCount.textContent = view.players.length;
  nobodyYet.hidden = view.players.length > 0;
  drawPlayerList(playerList, view);
}
