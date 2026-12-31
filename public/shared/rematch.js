/** @file The Host's button to begin the rematch, once the Match is over. */
import { sendFromHost } from './host-action.js';

const section = document.querySelector('#rematch');
const button = document.querySelector('#rematch-button');
const error = document.querySelector('#rematch-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawRematch(view) {
  moment = view.moment;
  section.hidden = view.resumeChoice || view.matchPhase !== 'finished';
  error.textContent = '';
}

export function listenToRematch() {
  button.addEventListener('click', () => sendFromHost(moment, { type: 'start-rematch' }, error));
}
