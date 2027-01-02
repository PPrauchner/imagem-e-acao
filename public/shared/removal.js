/** @file The Host's buttons to remove a wrong registration; in the Match, of who has no Team. */
import { sendFromHost } from '/common/host-action.js';
import { createHostButton } from '/common/host-button.js';
import { listRemovable } from './removable.js';

const section = document.querySelector('#removal');
const buttons = document.querySelector('#removal-buttons');
const confirmation = document.querySelector('#removal-confirmation');
const question = document.querySelector('#removal-question');
const confirmButton = document.querySelector('#removal-confirm');
const cancelButton = document.querySelector('#removal-cancel');
const error = document.querySelector('#removal-error');

let view = null;
/** What the buttons were drawn from. */
let drawnFrom = null;
/** Id of the Player the confirmation asks about; null when it is closed. */
let askedId = null;

// During the Match it is at the bottom of the window, so it opens out of sight.
section.addEventListener('toggle', () => {
  if (!section.open) closeConfirmation();
  else if (view.matchPhase !== 'preparation') section.scrollIntoView({ block: 'nearest' });
});

/** @param {import('../../src/server/view.js').View} received */
export function drawRemoval(received) {
  view = received;
  const removable = listRemovable(view);
  section.hidden = removable.length === 0;
  // So that it comes back collapsed, with the next one who arrives late.
  if (section.hidden) section.open = false;
  error.textContent = '';
  // The question goes on with the Turn, unless who it is about left or got a Team.
  if (!removable.some(({ id }) => id === askedId)) closeConfirmation();

  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const source = JSON.stringify(removable);
  if (source === drawnFrom) return;
  drawnFrom = source;
  buttons.replaceChildren(...removable.map(createButton));
}

export function listenToRemoval() {
  cancelButton.addEventListener('click', closeConfirmation);
  confirmButton.addEventListener('click', () => {
    const playerId = askedId;
    closeConfirmation();
    remove(playerId);
  });
}

function createButton({ id, name }) {
  return createHostButton(`Remover ${name}`, () => {
    const text = `Remover o cadastro de ${name}?`;
    if (view.matchPhase !== 'preparation') ask(id, text);
    else if (confirm(text)) remove(id);
  });
}

/**
 * Not `confirm()` during the Match: it would stop the page, with the time on it, and the answer
 * would come with an old moment.
 */
function ask(playerId, text) {
  askedId = playerId;
  question.textContent = text;
  confirmation.hidden = false;
  confirmation.scrollIntoView({ block: 'nearest' });
}

function closeConfirmation() {
  askedId = null;
  confirmation.hidden = true;
}

function remove(playerId) {
  sendFromHost(view.moment, { type: 'remove-player', playerId }, error);
}
