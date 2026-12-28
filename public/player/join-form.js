/** @file The form a person joins with. */
import { sendPlayerAction } from '/common/connection.js';

const form = document.querySelector('#join-form');
const nameInput = document.querySelector('#join-name');
const button = document.querySelector('#join-button');
const error = document.querySelector('#join-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawJoinForm(view) {
  form.hidden = view.me !== null;
  moment = view.moment;
}

/** @param {(token: string) => void} onJoined - Receives the token issued to this phone. */
export function listenToJoinForm(onJoined) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (moment === null) return;
    // A second tap would join twice.
    button.disabled = true;
    error.textContent = '';
    const answer = await sendPlayerAction(moment, { type: 'join', name: nameInput.value }, null);
    button.disabled = false;
    if (answer.accepted) onJoined(answer.token);
    else error.textContent = answer.message ?? 'Não deu certo. Toque em Entrar de novo.';
  });
}
