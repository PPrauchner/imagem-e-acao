/** @file Lets the Player correct their own name until the Match starts. */
import { sendPlayerAction } from '/common/connection.js';
import { loadToken } from './identity.js';

const section = document.querySelector('#rename');
const form = document.querySelector('#rename-form');
const nameInput = document.querySelector('#rename-name');
const error = document.querySelector('#rename-error');

let moment = null;
let currentName = '';

/** @param {import('../../src/server/view.js').View} view */
export function drawRenameForm(view) {
  moment = view.moment;
  currentName = view.me?.name ?? '';
  section.hidden =
    view.resumeChoice || view.me === null || view.matchPhase !== 'preparation';
  if (section.hidden) section.open = false;
}

export function listenToRenameForm() {
  section.addEventListener('toggle', () => {
    nameInput.value = currentName;
    error.textContent = '';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    const action = { type: 'rename', name: nameInput.value };
    const answer = await sendPlayerAction(moment, action, loadToken());
    if (answer.accepted) section.open = false;
    else error.textContent = answer.message ?? 'Não deu certo. Tente de novo.';
  });
}
