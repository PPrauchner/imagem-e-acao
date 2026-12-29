/** @file The Host's panel to correct the last result. */
import { sendFromHost } from './host-action.js';

const DIE_SIDES = [1, 2, 3, 4, 5, 6];

const panel = document.querySelector('#correction');
const outcomeLabel = document.querySelector('#correction-outcome-label');
const outcomes = document.querySelector('#correction-outcomes');
const roll = document.querySelector('#correction-roll');
const rollSides = document.querySelector('#correction-roll-sides');
const error = document.querySelector('#correction-error');

let moment = null;
/** What the buttons were drawn from. */
let drawnFrom = null;

// It is at the bottom of the window, so it opens out of sight.
panel.addEventListener('toggle', () => {
  if (panel.open) panel.scrollIntoView({ block: 'nearest' });
});

/** @param {import('../../src/server/view.js').View} view */
export function drawCorrectionPanel(view) {
  const { correction, lastResult, teams } = view;
  moment = view.moment;
  error.textContent = '';
  panel.hidden = view.resumeChoice || correction === null;
  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const source = JSON.stringify([correction, lastResult, teams.map(({ id }) => id)]);
  if (source === drawnFrom) return;
  drawnFrom = source;
  if (correction === null) {
    panel.open = false;
    return;
  }

  const { correct, teamId, movementRoll } = lastResult;
  outcomeLabel.textContent = correction.allPlay ? 'Quem acertou primeiro?' : 'A Equipe acertou?';
  outcomes.replaceChildren(
    ...(correction.allPlay
      ? teams.map(({ id, name, color, icon }) => {
          const isMarked = id === teamId;
          const button = createButton(`${icon} ${name}`, isMarked, { correct: true, teamId: id });
          button.dataset.teamColor = color;
          return button;
        })
      : [createButton('Acertou', correct, { correct: true })]),
    createButton(correction.allPlay ? 'Ninguém acertou' : 'Errou', !correct, { correct: false }),
  );
  roll.hidden = movementRoll === null;
  rollSides.replaceChildren(
    ...DIE_SIDES.map((side) =>
      createButton(side, side === movementRoll, { correct: true, teamId, movementRoll: side }),
    ),
  );
}

/** What is marked now is shown too, but there is nothing to correct in it. */
function createButton(label, isMarked, right) {
  const button = document.createElement('button');
  button.className = 'host-button';
  button.type = 'button';
  button.textContent = label;
  button.disabled = isMarked;
  button.addEventListener('click', () =>
    sendFromHost(moment, { type: 'correct-result', ...right }, error),
  );
  return button;
}
