/** @file The Host's collapsible panel: link and QR code for the phones, around the controls. */
import { apiPath, roomCode } from '/common/room.js';
import { drawRoomExpiry } from './room-expiry.js';

const panel = document.querySelector('#host-panel');
const qrCode = document.querySelector('#qr-code');
const playerLink = document.querySelector('#player-link');
const roomCodeText = document.querySelector('#room-code');
const roomExpiry = document.querySelector('#room-expiry');

let isPreparation = null;

/**
 * Open while people join, collapsed once there are turn and time to watch. Only the change
 * moves it: in between, the Host opens and closes it at will.
 *
 * @param {import('../../src/server/view.js').View} view
 */
export function drawHostPanel(view) {
  drawRoomExpiry(roomExpiry, view);
  const wasPreparation = isPreparation;
  isPreparation = view.matchPhase === 'preparation';
  if (isPreparation !== wasPreparation) panel.open = isPreparation;
}

export function listenToHostPanel() {
  panel.addEventListener('toggle', async () => {
    if (!panel.open) return;
    await drawInvitation();
    // During the Match it is at the bottom of the window, so it opens out of sight.
    if (!isPreparation) panel.scrollIntoView({ block: 'nearest' });
  });
}

async function drawInvitation() {
  roomCodeText.textContent = roomCode();
  qrCode.src = apiPath('/qr.svg');
  try {
    // Only the server knows it: on the notebook, the address of this page is of no use to a phone.
    const response = await fetch(apiPath('/link'));
    const { host, pathname } = new URL((await response.json()).link);
    playerLink.textContent = host + pathname;
  } catch {
    // The page already warns when the game does not answer.
  }
}
