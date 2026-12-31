/** @file The Host's buttons to mark the result, without depending on the Performer's phone. */
import { sendFromHost } from './host-action.js';
import { createTeamButton } from './host-button.js';

const panel = document.querySelector('#result-panel');
const correctButton = document.querySelector('#host-correct-button');
const firstTeam = document.querySelector('#host-first-team');
const firstTeamButtons = document.querySelector('#host-first-team-buttons');
const wrongButton = document.querySelector('#host-wrong-button');
const error = document.querySelector('#result-error');

let moment = null;
/** The Teams the buttons were drawn from. */
let drawnTeamIds = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawResultPanel(view) {
  moment = view.moment;
  const { phase, allPlay } = moment;
  const isTimeUp = phase === 'awaiting-result';
  panel.hidden = view.resumeChoice || (phase !== 'time-running' && !isTimeUp);
  error.textContent = '';

  correctButton.hidden = allPlay;
  correctButton.textContent = isTimeUp ? 'Acertou' : 'Acertaram!';
  firstTeam.hidden = !allPlay;
  drawFirstTeamButtons(view.teams);
  if (isTimeUp) wrongButton.textContent = allPlay ? 'Ninguém acertou' : 'Errou';
  else wrongButton.textContent = allPlay ? 'Encerrar sem acerto' : 'Encerrar como erro';
}

/** In "Todos jogam", marking who got it right first takes the place of "Acertaram!". */
function drawFirstTeamButtons(teams) {
  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const teamIds = teams.map(({ id }) => id).join();
  if (teamIds === drawnTeamIds) return;
  drawnTeamIds = teamIds;
  firstTeamButtons.replaceChildren(
    ...teams.map((team) =>
      createTeamButton(team, () => mark('host-mark-correct', { teamId: team.id })),
    ),
  );
}

export function listenToResultPanel() {
  correctButton.addEventListener('click', () => mark('host-mark-correct'));
  wrongButton.addEventListener('click', () => mark('host-mark-wrong'));
}

function mark(type, fields) {
  sendFromHost(moment, { type, ...fields }, error);
}
