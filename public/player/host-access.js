/**
 * @file For the phone that keeps the control of the Room: opens the shared screen, with the
 * controls, in another device.
 */
import { loadHostKey, sharedScreenLink } from '/common/host-key.js';
import { createKeyQr } from '/common/key-qr.js';

const section = document.querySelector('#host-access');
const qrButton = document.querySelector('#host-access-qr');
const sendButton = document.querySelector('#host-access-send');
const linkField = document.querySelector('#host-access-link');
const status = document.querySelector('#host-access-status');

const keyQr = createKeyQr(
  document.querySelector('#key-qr'),
  document.querySelector('#key-qr-picture'),
  'screen-qr.svg',
);

export function drawHostAccess() {
  section.hidden = loadHostKey() === null;
}

export function listenToHostAccess() {
  qrButton.addEventListener('click', async () => {
    qrButton.disabled = true;
    status.textContent = await keyQr.show();
    qrButton.disabled = false;
  });
  sendButton.addEventListener('click', sendLink);
}

/** By the apps of the phone; where the browser does not offer them, leaves the link to paste. */
async function sendLink() {
  const url = sharedScreenLink();
  status.textContent = '';
  try {
    if (navigator.share) {
      await navigator.share({ url });
    } else {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copiado. Cole no outro aparelho.';
    }
  } catch (error) {
    // The person gave up.
    if (error.name === 'AbortError') return;
    linkField.value = url;
    linkField.hidden = false;
    linkField.select();
    status.textContent = 'Copie o link e abra no outro aparelho.';
  }
}
