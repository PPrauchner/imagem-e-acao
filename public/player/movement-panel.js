/** @file The movement die, for everyone in the Team that got it right. */
import { sendPlayerAction } from '/common/connection.js';
import { loadToken } from './identity.js';

const panel = document.querySelector('#movement-panel');
const button = document.querySelector('#movement-button');
const error = document.querySelector('#movement-error');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawMovementPanel(view) {
  const { teams, lastResult, me } = view;
  moment = view.moment;
  const team = teams.find(({ id }) => id === lastResult?.teamId);
  panel.hidden =
    moment.phase !== 'awaiting-movement-roll' || me === null || !team.playerIds.includes(me.id);
  // With the Dado físico, the number is told in `side-picker.js` instead.
  button.hidden = view.physicalDice;
  error.textContent = '';
}

export function listenToMovementPanel() {
  button.addEventListener('click', async () => {
    error.textContent = '';
    const answer = await sendPlayerAction(moment, { type: 'roll-movement' }, loadToken());
    // Stale: someone else in the Team rolled first, and the new view shows it.
    if (answer.accepted || answer.reason === 'stale') return;
    error.textContent = answer.message ?? 'Não deu certo. Toque de novo.';
  });
}
