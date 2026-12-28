/** @file The Player's page: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { drawVictory } from '/common/victory.js';
import { loadToken, saveToken } from './identity.js';
import { drawJoinForm, listenToJoinForm } from './join-form.js';
import { drawLobby } from './lobby.js';
import { drawMovementPanel, listenToMovementPanel } from './movement-panel.js';
import { drawPerformerPanel, listenToPerformerPanel } from './performer-panel.js';

function draw(view) {
  drawJoinForm(view);
  drawVictory(view);
  drawTurnBanner(view);
  drawMovementPanel(view);
  drawPerformerPanel(view);
  drawLobby(view);
  drawTeams(view);
}

let disconnect = receiveViews(loadToken(), draw);

listenToMovementPanel();
listenToPerformerPanel();
listenToJoinForm((token) => {
  saveToken(token);
  disconnect();
  disconnect = receiveViews(token, draw);
});
