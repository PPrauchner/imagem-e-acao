/** @file Sends what the Host taps and tells them when it does not work. */
import { sendHostAction } from '/common/connection.js';
import { loadHostKey } from '/common/host-key.js';

/**
 * @param {import('../../src/server/view.js').View['moment']} moment - The one in the view the
 *   button was drawn from.
 * @param {{type: string}} action - The type and its own fields.
 * @param {HTMLElement} error - Where to write what went wrong.
 * @returns {Promise<void>}
 */
export async function sendFromHost(moment, action, error) {
  const answer = await sendHostAction(moment, action, loadHostKey());
  // Stale: the game had already moved on, and the new view shows it.
  if (answer.accepted || answer.reason === 'stale') return;
  error.textContent =
    answer.message ??
    (answer.reason === 'forbidden'
      ? 'Os controles só funcionam no notebook, na página que o jogo abriu.'
      : 'Não deu certo. Tente de novo.');
}
