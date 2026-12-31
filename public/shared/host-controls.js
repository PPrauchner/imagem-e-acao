/** @file The Host's buttons to choose the Board, draw the Teams and start the Match. */
import { sendFromHost } from './host-action.js';

const controls = document.querySelector('#host-controls');
const sizeButtons = document.querySelectorAll('[data-board-size]');
const drawButton = document.querySelector('#draw-button');
const startButton = document.querySelector('#start-button');
const obstacle = document.querySelector('#start-obstacle');
const error = document.querySelector('#host-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawHostControls(view) {
  moment = view.moment;
  controls.hidden = view.resumeChoice || view.matchPhase !== 'preparation';
  for (const button of sizeButtons) {
    button.setAttribute('aria-pressed', Number(button.dataset.boardSize) === view.boardSize);
  }
  drawButton.textContent = view.teams.length === 0 ? 'Sortear Equipes' : 'Sortear de novo';
  drawButton.disabled = view.players.length < 2;
  startButton.disabled = view.startObstacle !== null;
  obstacle.textContent = view.startObstacle ?? '';
  error.textContent = '';
}

export function listenToHostControls() {
  for (const button of sizeButtons) {
    const size = Number(button.dataset.boardSize);
    button.addEventListener('click', () =>
      sendFromHost(moment, { type: 'choose-board-size', size }, error),
    );
  }
  drawButton.addEventListener('click', () =>
    sendFromHost(moment, { type: 'draw-teams' }, error),
  );
  startButton.addEventListener('click', () =>
    sendFromHost(moment, { type: 'start-match' }, error),
  );
}
