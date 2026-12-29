/** @file The Host's buttons to remove a wrong registration, until the Match starts. */
import { sendFromHost } from './host-action.js';

const section = document.querySelector('#removal');
const buttons = document.querySelector('#removal-buttons');
const error = document.querySelector('#removal-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawRemoval(view) {
  moment = view.moment;
  section.hidden =
    view.resumeChoice || view.matchPhase !== 'preparation' || view.players.length === 0;
  error.textContent = '';
  buttons.replaceChildren(...view.players.map(createButton));
}

function createButton({ id, name }) {
  const button = document.createElement('button');
  button.className = 'host-button';
  button.type = 'button';
  button.textContent = `Remover ${name}`;
  button.addEventListener('click', () => {
    if (!confirm(`Remover o cadastro de ${name}?`)) return;
    sendFromHost(moment, { type: 'remove-player', playerId: id }, error);
  });
  return button;
}
