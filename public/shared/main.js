/** @file The shared screen: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { drawArrivals } from './arrivals.js';
import { drawHostControls, listenToHostControls } from './host-controls.js';
import { drawTurnStage } from './turn-stage.js';

function draw(view) {
  drawTurnBanner(view);
  drawTurnStage(view);
  drawArrivals(view);
  drawTeams(view);
  drawHostControls(view);
}

listenToHostControls();
receiveViews(null, draw);
