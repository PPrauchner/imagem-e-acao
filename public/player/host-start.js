/** @file The button to start a Match already prepared, or what is missing for it to start. */
import { sendFromHost } from '../common/host-action.js';

const section = document.querySelector('#host-start');
const button = document.querySelector('#host-start-button');
const obstacle = document.querySelector('#host-start-obstacle');
const error = document.querySelector('#host-start-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawHostStart(view) {
  moment = view.moment;
  section.hidden = view.matchPhase !== 'preparation';
  button.hidden = view.startObstacle !== null;
  obstacle.textContent = view.startObstacle ?? '';
  error.textContent = '';
}

export function listenToHostStart() {
  button.addEventListener('click', () => sendFromHost(moment, { type: 'start-match' }, error));
}
