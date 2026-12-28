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
  // Ready in case the form comes back: a restarted game no longer knows this phone.
  if (form.hidden) button.disabled = false;
  moment = view.moment;
}

/** @param {(token: string) => void} onJoined - Receives the token issued to this phone. */
export function listenToJoinForm(onJoined) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (moment === null) return;
    // A second tap would join twice, even after the answer: the form only leaves the page
    // with the first view of the new connection.
    button.disabled = true;
    error.textContent = '';
    const answer = await sendPlayerAction(moment, { type: 'join', name: nameInput.value }, null);
    if (answer.accepted) return onJoined(answer.token);
    button.disabled = false;
    error.textContent = answer.message ?? 'Não deu certo. Toque em Entrar de novo.';
  });
}
