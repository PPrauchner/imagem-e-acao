/**
 * @file The Dado físico: in place of both roll buttons, whoever rolls picks the number that
 * came out on the table, which only counts once confirmed.
 */
import { sendPlayerAction } from '/common/connection.js';
import { loadToken } from './identity.js';
import { findPendingRoll } from './pending-roll.js';

const QUESTIONS = {
  'roll-category': 'Sua vez! Quanto saiu no Dado de categoria?',
  'roll-movement': 'Quanto saiu no Dado de movimento?',
};

const picker = document.querySelector('#side-picker');
const question = document.querySelector('#side-question');
const sideButtons = document.querySelectorAll('[data-side]');
const confirmButton = document.querySelector('#side-confirm');
const error = document.querySelector('#side-error');

let moment = null;
let roll = null;
let pickedSide = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawSidePicker(view) {
  // Another roll starts with nothing picked; a view that arrives during this one keeps it.
  if (JSON.stringify(view.moment) !== JSON.stringify(moment)) pickedSide = null;
  moment = view.moment;
  roll = view.physicalDice ? findPendingRoll(view) : null;
  picker.hidden = roll === null;
  question.textContent = QUESTIONS[roll] ?? '';
  error.textContent = '';
  drawPickedSide();
}

export function listenToSidePicker() {
  for (const button of sideButtons) {
    button.addEventListener('click', () => {
      pickedSide = Number(button.dataset.side);
      drawPickedSide();
    });
  }
  confirmButton.addEventListener('click', async () => {
    error.textContent = '';
    const answer = await sendPlayerAction(moment, { type: roll, side: pickedSide }, loadToken());
    // Stale: someone else in the Team confirmed first, and the new view shows it.
    if (answer.accepted || answer.reason === 'stale') return;
    error.textContent = answer.message ?? 'Não deu certo. Toque de novo.';
  });
}

function drawPickedSide() {
  for (const button of sideButtons) {
    button.setAttribute('aria-pressed', Number(button.dataset.side) === pickedSide);
  }
  confirmButton.disabled = pickedSide === null;
  confirmButton.textContent = pickedSide === null ? 'Escolha o número' : `Confirmar ${pickedSide}`;
}
