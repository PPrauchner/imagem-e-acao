/** @file The Host's buttons to draw the Teams and start the Match. */
import { sendHostAction } from '/common/connection.js';

const controls = document.querySelector('#host-controls');
const drawButton = document.querySelector('#draw-button');
const startButton = document.querySelector('#start-button');
const obstacle = document.querySelector('#start-obstacle');
const error = document.querySelector('#host-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawHostControls(view) {
  moment = view.moment;
  controls.hidden = view.matchPhase !== 'preparation';
  drawButton.textContent = view.teams.length === 0 ? 'Sortear Equipes' : 'Sortear de novo';
  drawButton.disabled = view.players.length < 2;
  startButton.disabled = view.startObstacle !== null;
  obstacle.textContent = view.startObstacle ?? '';
  error.textContent = '';
}

export function listenToHostControls() {
  drawButton.addEventListener('click', () => send('draw-teams'));
  startButton.addEventListener('click', () => send('start-match'));
}

async function send(type) {
  const answer = await sendHostAction(moment, { type });
  // Stale: the game had already moved on, and the new view shows it.
  if (answer.accepted || answer.reason === 'stale') return;
  error.textContent =
    answer.reason === 'forbidden'
      ? 'Os controles só funcionam no notebook, na página que o jogo abriu.'
      : (answer.message ?? 'Não deu certo. Tente de novo.');
}
