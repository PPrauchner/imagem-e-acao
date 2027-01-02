/** @file The Host's collapsible panel: link and QR code for the phones, around the controls. */
import { apiPath, roomCode } from '/common/room.js';
import { chooseLink } from './address-choice.js';
import { drawRoomExpiry } from './room-expiry.js';

/** The Host's last choice, kept in the browser. */
const CHOSEN_URL_KEY = 'chosenAddress';

const panel = document.querySelector('#host-panel');
const invitation = document.querySelector('#invitation');
const noNetwork = document.querySelector('#no-network');
const howToEnter = document.querySelector('#how-to-enter');
const qrCode = document.querySelector('#qr-code');
const playerLink = document.querySelector('#player-link');
const codeField = document.querySelector('#code-field');
const roomCodeText = document.querySelector('#room-code');
const roomExpiry = document.querySelector('#room-expiry');
const addressField = document.querySelector('#address-field');
const addressChoice = document.querySelector('#address-choice');

let links = [];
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
    if (roomCode() !== null) drawRoomInvitation();
    // Read again on each opening: the notebook may have changed networks.
    else await loadLinks();
    // During the Match it is at the bottom of the window, so it opens out of sight.
    if (!isPreparation) panel.scrollIntoView({ block: 'nearest' });
  });
  addressChoice.addEventListener('change', () => {
    localStorage.setItem(CHOSEN_URL_KEY, addressChoice.value);
    drawInvitation();
  });
}

async function loadLinks() {
  try {
    const response = await fetch('/api/network');
    ({ links } = await response.json());
  } catch {
    return; // The page already warns when the game does not answer.
  }
  addressChoice.replaceChildren(
    ...links.map(({ network, url }) => new Option(`${network}: ${new URL(url).hostname}`, url)),
  );
  drawInvitation();
}

/** A Room has a single link, which goes with its code. */
function drawRoomInvitation() {
  const link = new URL(`/sala/${roomCode()}`, location.href);
  howToEnter.textContent = 'No celular, leia o QR code ou abra:';
  playerLink.textContent = link.host + link.pathname;
  roomCodeText.textContent = roomCode();
  qrCode.src = apiPath('/qr.svg');
  codeField.hidden = false;
  invitation.hidden = false;
}

/** Link and QR code always change together. */
function drawInvitation() {
  const link = chooseLink(links, localStorage.getItem(CHOSEN_URL_KEY));
  invitation.hidden = link === null;
  noNetwork.hidden = link !== null;
  addressField.hidden = links.length < 2;
  if (link === null) return;

  playerLink.textContent = new URL(link.url).host;
  qrCode.src = `/api/qr.svg?url=${encodeURIComponent(link.url)}`;
  addressChoice.value = link.url;
}
