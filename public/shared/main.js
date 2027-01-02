/** @file The shared screen: connects to the game and hands each view to its parts. */
import { receiveViews } from '/common/connection.js';
import { drawCorrectionPanel } from '/common/correction-panel.js';
import { drawExitControls, listenToExitControls } from '/common/exit-controls.js';
import { drawRematch, listenToRematch } from '/common/rematch.js';
import { drawResultPanel, listenToResultPanel } from '/common/result-panel.js';
import { drawTeams } from '/common/teams.js';
import { drawTurnBanner } from '/common/turn-banner.js';
import { drawTurnControlPanel, listenToTurnControlPanel } from '/common/turn-control-panel.js';
import { drawVictory } from '/common/victory.js';
import { drawArrivals } from './arrivals.js';
import { drawBoard } from './board.js';
import { drawClaimNotice } from './claim-notice.js';
import { drawControlReminder, listenToControlReminder } from './control-reminder.js';
import { drawFreeChoice, listenToFreeChoice } from './free-choice.js';
import { drawHostControls, listenToHostControls } from './host-controls.js';
import { drawHostPanel, listenToHostPanel } from './host-panel.js';
import { drawPhysicalDice, listenToPhysicalDice } from './physical-dice.js';
import { drawPlayerMove, listenToPlayerMove } from './player-move.js';
import { drawRemoval, listenToRemoval } from './removal.js';
import { drawSound, listenToSound } from './sound.js';
import { drawTurnStage } from './turn-stage.js';

function draw(view) {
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
  drawControlReminder(view);
  drawRemoval(view);
  drawPhysicalDice(view);
  drawFreeChoice(view);
  drawCorrectionPanel(view);
  drawTurnControlPanel(view);
  drawPlayerMove(view);
  drawExitControls(view);
}

listenToHostPanel();
listenToHostControls();
listenToControlReminder();
listenToPhysicalDice();
listenToFreeChoice();
listenToRematch();
listenToResultPanel();
listenToTurnControlPanel();
listenToPlayerMove();
listenToRemoval();
listenToExitControls();
listenToSound();
receiveViews(null, draw);
