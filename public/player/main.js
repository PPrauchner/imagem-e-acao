/** @file The Player's page: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { loadToken, saveToken } from './identity.js';
import { drawJoinForm, listenToJoinForm } from './join-form.js';
import { drawLobby } from './lobby.js';

function draw(view) {
  drawJoinForm(view);
  drawLobby(view);
}

let disconnect = receiveViews(loadToken(), draw);

listenToJoinForm((token) => {
  saveToken(token);
  disconnect();
  disconnect = receiveViews(token, draw);
});
