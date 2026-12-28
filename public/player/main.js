/** @file The Player's page: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { loadToken, saveToken } from './identity.js';
import { drawJoinForm, listenToJoinForm } from './join-form.js';
import { drawLobby } from './lobby.js';

function draw(view) {
  drawJoinForm(view);
  drawTurnBanner(view);
  drawLobby(view);
  drawTeams(view);
}

let disconnect = receiveViews(loadToken(), draw);

listenToJoinForm((token) => {
  saveToken(token);
  disconnect();
  disconnect = receiveViews(token, draw);
});
