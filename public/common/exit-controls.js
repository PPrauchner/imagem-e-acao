/**
 * @file The Host's buttons to end the Match or start over, both only after a confirmation. The phone
 * does not have the second one.
 */
import { sendFromHost } from './host-action.js';

const panel = document.querySelector('#exit');
const endButton = document.querySelector('#end-button');
const startOverButton = document.querySelector('#start-over-button');
const confirmation = document.querySelector('#exit-confirmation');
const question = document.querySelector('#exit-question');
const confirmButton = document.querySelector('#exit-confirm');
const cancelButton = document.querySelector('#exit-cancel');
const error = document.querySelector('#exit-error');

let moment = null;
let matchPhase = null;
/** The type of the action waiting for the confirmation. */
let asked = null;

// It is at the bottom of the window, so it opens out of sight.
panel.addEventListener('toggle', () => {
  if (panel.open) panel.scrollIntoView({ block: 'nearest' });
  else closeConfirmation();
});

/** @param {import('../../src/server/view.js').View} view */
export function drawExitControls(view) {
  moment = view.moment;
  error.textContent = '';
  endButton.hidden = view.matchPhase !== 'in-progress';
  panel.hidden = endButton.hidden && startOverButton === null;
  // The game goes on during the question, which only loses its sense with the Match.
  if (view.matchPhase !== matchPhase) panel.open = false;
  matchPhase = view.matchPhase;
}

export function listenToExitControls() {
  endButton.addEventListener('click', () =>
    ask('end-match', 'Encerrar a Partida agora, sem vencedora?', 'Sim, encerrar'),
  );
  startOverButton?.addEventListener('click', () =>
    ask('start-over', 'Apagar tudo? Todos terão de entrar de novo.', 'Sim, começar do zero'),
  );
  cancelButton.addEventListener('click', closeConfirmation);
  // Not `confirm()`: it would stop the page, and the answer would come with an old moment.
  confirmButton.addEventListener('click', () => {
    const type = asked;
    closeConfirmation();
    sendFromHost(moment, { type }, error);
  });
}

function ask(type, text, confirmLabel) {
  asked = type;
  question.textContent = text;
  confirmButton.textContent = confirmLabel;
  confirmation.hidden = false;
  confirmation.scrollIntoView({ block: 'nearest' });
}

function closeConfirmation() {
  asked = null;
  confirmation.hidden = true;
}
