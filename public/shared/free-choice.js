/** @file The Host's choice, before the Match, between drawing the Teams and letting people choose. */
import { sendFromHost } from '/common/host-action.js';

const buttons = document.querySelectorAll('[data-free-choice]');
const drawButton = document.querySelector('#draw-button');
const error = document.querySelector('#host-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawFreeChoice(view) {
  moment = view.moment;
  for (const button of buttons) {
    button.setAttribute('aria-pressed', isOn(button) === view.freeChoice);
  }
  drawButton.hidden = view.freeChoice;
}

export function listenToFreeChoice() {
  for (const button of buttons) {
    button.addEventListener('click', () =>
      sendFromHost(moment, { type: 'set-free-choice', enabled: isOn(button) }, error),
    );
  }
}

function isOn(button) {
  return button.dataset.freeChoice === 'on';
}
