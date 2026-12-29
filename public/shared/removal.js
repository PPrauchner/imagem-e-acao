/** @file The Host's buttons to remove a wrong registration, until the Match starts. */
import { sendFromHost } from './host-action.js';
import { createHostButton } from './host-button.js';

const section = document.querySelector('#removal');
const buttons = document.querySelector('#removal-buttons');
const error = document.querySelector('#removal-error');

let moment = null;
/** What the buttons were drawn from. */
let drawnFrom = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawRemoval(view) {
  moment = view.moment;
  section.hidden =
    view.resumeChoice || view.matchPhase !== 'preparation' || view.players.length === 0;
  error.textContent = '';
  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const source = JSON.stringify(view.players);
  if (source === drawnFrom) return;
  drawnFrom = source;
  buttons.replaceChildren(...view.players.map(createButton));
}

function createButton({ id, name }) {
  return createHostButton(`Remover ${name}`, () => {
    if (!confirm(`Remover o cadastro de ${name}?`)) return;
    sendFromHost(moment, { type: 'remove-player', playerId: id }, error);
  });
}
