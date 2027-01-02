/** @file Reminds the Host, before the Match, to keep the control of the Room in the phone. */
import { loadHostKey } from '/common/host-key.js';
import { createKeyQr } from '/common/key-qr.js';

const reminder = document.querySelector('#control-reminder');
const button = document.querySelector('#control-button');
const error = document.querySelector('#control-error');

const keyQr = createKeyQr(
  document.querySelector('#key-qr'),
  document.querySelector('#key-qr-picture'),
  'phone-qr.svg',
);

/** @param {import('../../src/server/view.js').View} view */
export function drawControlReminder({ matchPhase }) {
  reminder.hidden = matchPhase !== 'preparation' || loadHostKey() === null;
  // The Match may have been started from the other device.
  if (reminder.hidden) keyQr.hide();
}

export function listenToControlReminder() {
  button.addEventListener('click', async () => {
    button.disabled = true;
    error.textContent = await keyQr.show();
    button.disabled = false;
  });
}
