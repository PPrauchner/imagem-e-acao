/** @file The shared screen: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { drawVictory } from '/common/victory.js';
import { drawArrivals } from './arrivals.js';
import { drawBoard } from './board.js';
import { drawClaimNotice } from './claim-notice.js';
import { drawCorrectionPanel } from './correction-panel.js';
import { drawExitControls, listenToExitControls } from './exit-controls.js';
import { drawHostControls, listenToHostControls } from './host-controls.js';
import { drawHostPanel, listenToHostPanel } from './host-panel.js';
import { drawPhysicalDice, listenToPhysicalDice } from './physical-dice.js';
import { drawRematch, listenToRematch } from './rematch.js';
import { drawRemoval } from './removal.js';
import { drawResultPanel, listenToResultPanel } from './result-panel.js';
import { drawResumeChoice, listenToResumeChoice } from './resume-choice.js';
import { drawSound, listenToSound } from './sound.js';
import { drawTurnControlPanel, listenToTurnControlPanel } from './turn-control-panel.js';
import { drawTurnStage } from './turn-stage.js';

function draw(view) {
  drawResumeChoice(view);
  drawClaimNotice(view);
  drawVictory(view);
  drawRematch(view);
  drawBoard(view);
  drawTurnBanner(view);
  drawTurnStage(view);
  drawResultPanel(view);
  drawSound(view);
  drawArrivals(view);
  drawTeams(view);
  drawHostPanel(view);
  drawHostControls(view);
  drawRemoval(view);
  drawPhysicalDice(view);
  drawCorrectionPanel(view);
  drawTurnControlPanel(view);
  drawExitControls(view);
}

listenToResumeChoice();
listenToHostPanel();
listenToHostControls();
listenToPhysicalDice();
listenToRematch();
listenToResultPanel();
listenToTurnControlPanel();
listenToExitControls();
listenToSound();
receiveViews(null, draw);
