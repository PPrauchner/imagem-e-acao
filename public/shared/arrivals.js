/** @file Shows on the shared screen who has joined, until the Teams take its place. */
import { drawPlayerList } from '/common/player-list.js';

const arrivals = document.querySelector('#arrivals');
const playerCount = document.querySelector('#player-count');
const nobodyYet = document.querySelector('#nobody-yet');
const playerList = document.querySelector('#player-list');

/** @param {import('../../src/server/view.js').View} view */
export function drawArrivals(view) {
  arrivals.hidden = view.teams.length > 0;
  playerCount.textContent = view.players.length;
  nobodyYet.hidden = view.players.length > 0;
  drawPlayerList(playerList, view);
}
