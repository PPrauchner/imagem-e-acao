/** @file Tells the Host until when the server keeps the Room if nobody uses it. */

/**
 * The time is counted from what is left, so that it fits the clock of the device even when that
 * one is wrong. Every accepted action brings a new view, so it never needs to redraw by itself.
 *
 * @param {HTMLElement} element
 * @param {import('../../src/server/view.js').View} view
 */
export function drawRoomExpiry(element, { expiresIn }) {
  element.hidden = expiresIn === null;
  if (expiresIn === null) return;
  const time = new Date(Date.now() + expiresIn).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  element.textContent = `Sem uso, a Sala será apagada às ${time}.`;
}
