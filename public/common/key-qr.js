/** @file The QR code that carries the key of the Room: shown only when asked, for a while. */
import { loadHostKey } from './host-key.js';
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
      try {
        const headers = { 'x-host-key': loadHostKey() };
        const response = await fetch(apiPath(`/host/${resource}`), { headers });
        if (!response.ok) return (await response.json()).message;
        picture.innerHTML = await response.text();
      } catch {
        return 'Sem conexão com o jogo. Confira a rede.';
      }
      dialog.showModal();
      timer = setTimeout(() => dialog.close(), SHOWN_FOR);
      return null;
    },
    hide: () => dialog.close(),
  };
}
