/** @file The Player's page: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { drawVictory } from '/common/victory.js';
import { loadToken, saveToken } from './identity.js';
import { drawHostAccess, listenToHostAccess } from './host-access.js';
import { drawHostMenu, listenToHostMenu } from './host-menu.js';
import { drawJoinForm, listenToJoinForm } from './join-form.js';
import { drawLobby } from './lobby.js';
import { drawMatchStatus } from './match-status.js';
import { drawMovementPanel, listenToMovementPanel } from './movement-panel.js';
import { drawPerformerPanel, listenToPerformerPanel } from './performer-panel.js';
import { drawRenameForm, listenToRenameForm } from './rename-form.js';
import { createScreenKeeper } from './screen-keeper.js';
import { drawTeamChoice } from './team-choice.js';
import { drawSidePicker, listenToSidePicker } from './side-picker.js';

const screenTip = document.querySelector('#screen-tip');
const screenKeeper = createScreenKeeper(navigator.wakeLock, document, (isNeeded) => {
  screenTip.hidden = !isNeeded;
});

let token = loadToken();

function draw(view) {
  drawJoinForm(view, token !== null);
  drawVictory(view);
  drawTurnBanner(view);
  drawHostMenu(view);
  drawMovementPanel(view);
  drawSidePicker(view);
  drawPerformerPanel(view);
  drawMatchStatus(view);
  drawLobby(view);
  drawTeamChoice(view);
  drawRenameForm(view);
  drawHostAccess();
  drawTeams(view);
  screenKeeper.update(view.me !== null);
}

let disconnect = receiveViews(token, draw);

listenToHostMenu();
listenToMovementPanel();
listenToSidePicker();
listenToPerformerPanel();
listenToRenameForm();
listenToHostAccess();
listenToJoinForm((issuedToken) => {
  token = issuedToken;
  saveToken(token);
  disconnect();
  disconnect = receiveViews(token, draw);
});
