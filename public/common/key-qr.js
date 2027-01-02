/** @file The QR code that carries the key of the Room: shown only when asked, for a while. */
import { loadHostKey } from './host-key.js';
import { askGame } from './outage.js';
import { apiPath } from './room.js';

/** Enough to point a camera; the text of both pages says it too. */
const SHOWN_FOR = 15_000;

/**
 * @param {HTMLDialogElement} dialog - Takes the whole window while the QR code is in it.
 * @param {HTMLElement} picture - Where in the dialog the QR code goes.
 * @param {'phone-qr.svg' | 'screen-qr.svg'} resource - Which page the QR code leads to.
 * @returns {{show: () => Promise<string | null>, hide: () => void}} `show` resolves to what went
 *   wrong, as text, or to null once the QR code is on screen.
 */
export function createKeyQr(dialog, picture, resource) {
  let timer;
  dialog.addEventListener('close', () => {
    clearTimeout(timer);
    picture.innerHTML = '';
  });

  return {
    async show() {
      const { value: svg, failure } = await askGame(
        apiPath(`/host/${resource}`),
        { headers: { 'x-host-key': loadHostKey() } },
        (response) => response.text(),
      );
      if (failure) return failure.message;
      picture.innerHTML = svg;
      dialog.showModal();
      timer = setTimeout(() => dialog.close(), SHOWN_FOR);
      return null;
    },
    hide: () => dialog.close(),
  };
}
