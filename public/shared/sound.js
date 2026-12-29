/** @file Rings the alarm when the time is up, and offers "Ativar som" while it cannot. */
import { createAlarm, hasTimeRunOut } from './alarm.js';

const button = document.querySelector('#sound-button');

const alarm = createAlarm(AudioContext, drawButton);

/** @type {import('../../src/server/view.js').View | null} */
let previousView = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawSound(view) {
  if (hasTimeRunOut(previousView, view)) alarm.ring();
  previousView = view;
  drawButton();
}

export function listenToSound() {
  button.addEventListener('click', () => alarm.turnOn());
}

function drawButton() {
  button.hidden = alarm.isOn();
}
