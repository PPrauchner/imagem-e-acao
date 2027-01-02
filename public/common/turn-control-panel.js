/**
 * @file The Host's panel for when somebody leaves: Performer, skipped Turn and absences. The phone
 * does not have the change of Performer.
 */
import { sendFromHost } from './host-action.js';
import { createHostButton } from './host-button.js';

/** Until the time is up, the Performer can still be changed. */
const SWAP_PHASES = ['awaiting-category-roll', 'card-dealt', 'time-running', 'turn-done'];

const panel = document.querySelector('#turn-control');
const swap = document.querySelector('#swap-performer');
const swapButtons = document.querySelector('#swap-performer-buttons');
const skipButton = document.querySelector('#skip-button');
const confirmation = document.querySelector('#skip-confirmation');
const question = document.querySelector('#skip-question');
const confirmButton = document.querySelector('#skip-confirm');
const cancelButton = document.querySelector('#skip-cancel');
const absenceButtons = document.querySelector('#absence-buttons');
const error = document.querySelector('#turn-control-error');

let view = null;
/** Whose turn the confirmation asks about; null when it is closed. */
let asked = null;

// It is at the bottom of the window, so it opens out of sight.
panel.addEventListener('toggle', () => {
  if (panel.open) panel.scrollIntoView({ block: 'nearest' });
  else closeConfirmation();
});

/** @param {import('../../src/server/view.js').View} received */
export function drawTurnControlPanel(received) {
  view = received;
  const { turn, teams, players, absentPlayerIds } = view;
  error.textContent = '';
  // An absence outlives the Match, so it can be undone outside of one too.
  panel.hidden = turn === null && absentPlayerIds.length === 0;
  skipButton.hidden = turn === null;
  // The question stays while the time runs, but must not end up skipping someone else.
  if (asked !== null && asked !== describeCalled()) closeConfirmation();

  const listPlayers = (ids) => players.filter(({ id }) => ids.includes(id));
  const isAbsent = ({ id }) => absentPlayerIds.includes(id);
  if (swap !== null) drawSwap(listPlayers, isAbsent);
  drawButtons(
    absenceButtons,
    listPlayers(teams.flatMap(({ playerIds }) => playerIds)).map((player) => ({
      label: `${player.name} ${isAbsent(player) ? 'voltou' : 'saiu'}`,
      type: isAbsent(player) ? 'mark-present' : 'mark-absent',
      playerId: player.id,
    })),
  );
}

function drawSwap(listPlayers, isAbsent) {
  const { turn, teams, moment } = view;
  const team = teams.find(({ id }) => id === turn?.teamId);
  const substitutes = SWAP_PHASES.includes(moment.phase)
    ? listPlayers(team.playerIds).filter(
        (player) => player.id !== turn.performerId && !isAbsent(player),
      )
    : [];
  swap.hidden = substitutes.length === 0;
  drawButtons(
    swapButtons,
    substitutes.map(({ id, name }) => ({ label: name, type: 'swap-performer', playerId: id })),
  );
}

export function listenToTurnControlPanel() {
  skipButton.addEventListener('click', () => {
    const { players, turn, correction, moment } = view;
    asked = describeCalled();
    const { name } = players.find(({ id }) => id === turn.performerId);
    const what = moment.allPlay ? 'o desafio' : 'a vez';
    const closes = correction ? ' O último resultado não poderá mais ser corrigido.' : '';
    question.textContent = `Pular ${what} de ${name}? Ninguém avança.${closes}`;
    confirmation.hidden = false;
    confirmation.scrollIntoView({ block: 'nearest' });
  });
  cancelButton.addEventListener('click', closeConfirmation);
  // Not `confirm()`: it would stop the page, and the answer would come with an old moment.
  confirmButton.addEventListener('click', () => {
    closeConfirmation();
    sendFromHost(view.moment, { type: 'skip-turn' }, error);
  });
}

function describeCalled() {
  return JSON.stringify([view.turn?.performerId, view.moment.allPlay]);
}

function closeConfirmation() {
  asked = null;
  confirmation.hidden = true;
}

/** Replaced only when they change: a view that arrives during a tap must not undo it. */
function drawButtons(container, actions) {
  const source = JSON.stringify(actions);
  if (container.dataset.source === source) return;
  container.dataset.source = source;
  container.replaceChildren(
    ...actions.map(({ label, ...action }) =>
      createHostButton(label, () => sendFromHost(view.moment, action, error)),
    ),
  );
}
