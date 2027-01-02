/** @file Sends what the Host taps, on either page, and tells them when it does not work. */
import { sendHostAction } from './connection.js';
import { loadHostKey } from './host-key.js';

/**
 * @param {import('../../src/server/view.js').View['moment']} moment - The one in the view the
 *   button was drawn from.
 * @param {{type: string}} action - The type and its own fields.
 * @param {HTMLElement} error - Where to write what went wrong.
 * @returns {Promise<void>}
 */
export async function sendFromHost(moment, action, error) {
  // So that the same warning, for another tap, is seen as new.
  error.textContent = '';
  const answer = await sendHostAction(moment, action, loadHostKey());
  // Stale: the game had already moved on, and the new view shows it.
  if (answer.accepted || answer.reason === 'stale') return;
  error.textContent = answer.message ?? 'Não deu certo. Tente de novo.';
}
