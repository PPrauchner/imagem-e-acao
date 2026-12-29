/** @file Lets the Player choose their Team, before the Match, while the choice is free. */
import { sendPlayerAction } from '/common/connection.js';
import { loadToken } from './identity.js';

const section = document.querySelector('#team-choice');
const buttons = document.querySelector('#team-choice-buttons');
const error = document.querySelector('#team-choice-error');

let moment = null;
/** What the buttons were drawn from. */
let drawnFrom = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawTeamChoice(view) {
  const { teams, me } = view;
  moment = view.moment;
  error.textContent = '';
  section.hidden =
    view.resumeChoice ||
    !view.freeChoice ||
    view.matchPhase !== 'preparation' ||
    me === null ||
    teams.length === 0;
  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const choices = teams.map((team) => ({ ...team, isMine: team.playerIds.includes(me?.id) }));
  const source = JSON.stringify(choices);
  if (source === drawnFrom) return;
  drawnFrom = source;
  buttons.replaceChildren(...choices.map(createButton));
}

function createButton({ id, name, color, icon, playerIds, isMine }) {
  const button = document.createElement('button');
  button.className = 'first-team__button';
  button.type = 'button';
  button.dataset.teamColor = color;
  button.textContent = `${icon} ${name} (${playerIds.length})`;
  button.setAttribute('aria-pressed', isMine);
  button.addEventListener('click', () => choose(id));
  return button;
}

async function choose(teamId) {
  const answer = await sendPlayerAction(moment, { type: 'choose-team', teamId }, loadToken());
  // Stale: the Match has just started, and the new view shows it.
  if (answer.accepted || answer.reason === 'stale') return;
  error.textContent = answer.message ?? 'Não deu certo. Toque de novo.';
}
