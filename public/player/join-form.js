/** @file The form a person joins with, or takes their place back with "Sou eu". */
import { sendPlayerAction } from '/common/connection.js';

const form = document.querySelector('#join-form');
const nameInput = document.querySelector('#join-name');
const button = document.querySelector('#join-button');
const error = document.querySelector('#join-error');
const lostPlace = document.querySelector('#lost-place');
const claimOffer = document.querySelector('#claim-offer');
const claimButton = document.querySelector('#claim-button');

let moment = null;

/**
 * @param {import('../../src/server/view.js').View} view
 * @param {boolean} hadPlace - Whether this phone has been a Player's: if it no longer is, the
 *   place went to another phone or the registration is gone.
 */
export function drawJoinForm(view, hadPlace) {
  form.hidden = view.me !== null;
  // Ready in case the form comes back: a restarted game no longer knows this phone.
  if (form.hidden) {
    setBusy(false);
    claimOffer.hidden = true;
  }
  lostPlace.hidden = !hadPlace;
  moment = view.moment;
}

/** @param {(token: string) => void} onJoined - Receives the token issued to this phone. */
export function listenToJoinForm(onJoined) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    enter('join', onJoined);
  });
  claimButton.addEventListener('click', () => enter('claim', onJoined));
  // The offer is about the name that was refused.
  nameInput.addEventListener('input', () => {
    claimOffer.hidden = true;
  });
}

/** @param {'join' | 'claim'} type @param {(token: string) => void} onJoined */
async function enter(type, onJoined) {
  if (moment === null) return;
  // A second tap would send it twice, even after the answer: the form only leaves the page
  // with the first view of the new connection.
  setBusy(true);
  error.textContent = '';
  const answer = await sendPlayerAction(moment, { type, name: nameInput.value }, null);
  if (answer.accepted) return onJoined(answer.token);
  setBusy(false);
  claimOffer.hidden = answer.reason !== 'name-in-use';
  error.textContent = answer.message ?? 'Não deu certo. Toque em Entrar de novo.';
}

function setBusy(busy) {
  button.disabled = busy;
  claimButton.disabled = busy;
  nameInput.readOnly = busy;
}
