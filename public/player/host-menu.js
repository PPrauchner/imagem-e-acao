/** @file "Controles": the essential controls of the Host, on the phone that has the key. */
import { drawCorrectionPanel } from '../common/correction-panel.js';
import { drawExitControls, listenToExitControls } from '../common/exit-controls.js';
import { loadHostKey } from '../common/host-key.js';
import { drawRematch, listenToRematch } from '../common/rematch.js';
import { drawResultPanel, listenToResultPanel } from '../common/result-panel.js';
import { drawTurnControlPanel, listenToTurnControlPanel } from '../common/turn-control-panel.js';
import { drawHostStart, listenToHostStart } from './host-start.js';

const menu = document.querySelector('#host-menu');

let matchPhase = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawHostMenu(view) {
  menu.hidden = loadHostKey() === null;
  // "Iniciar Partida" may take the place of "Revanche", and a repeated tap must not reach it.
  if (matchPhase === 'finished' && view.matchPhase === 'preparation') menu.open = false;
  matchPhase = view.matchPhase;
  drawHostStart(view);
  drawResultPanel(view);
  drawCorrectionPanel(view);
  drawTurnControlPanel(view);
  drawExitControls(view);
  drawRematch(view);
}

export function listenToHostMenu() {
  listenToHostStart();
  listenToResultPanel();
  listenToTurnControlPanel();
  listenToExitControls();
  listenToRematch();
}
