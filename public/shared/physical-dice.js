/** @file The Host's choice, before the Match, between the game's dice and a real one. */
import { sendFromHost } from '/common/host-action.js';

const buttons = document.querySelectorAll('[data-physical-dice]');
const error = document.querySelector('#host-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawPhysicalDice(view) {
  moment = view.moment;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', isOn(button) === view.physicalDice);
  }
}

export function listenToPhysicalDice() {
  for (const button of buttons) {
    button.addEventListener('click', () =>
      sendFromHost(moment, { type: 'set-physical-dice', enabled: isOn(button) }, error),
    );
  }
}

function isOn(button) {
  return button.dataset.physicalDice === 'on';
}
