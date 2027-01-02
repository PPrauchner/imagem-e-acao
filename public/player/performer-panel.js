/** @file What only the Performer has: the category die, the secret Card and the result. */
import { drawCategory } from '/common/category-tag.js';
import { drawClock } from '/common/clock.js';
import { sendPlayerAction } from '/common/connection.js';
import { loadToken } from './identity.js';

const panel = document.querySelector('#performer-panel');
const category = document.querySelector('#performer-category');
const clock = document.querySelector('#performer-clock');
const timeUp = document.querySelector('#time-up');
const rollButton = document.querySelector('#roll-button');
const card = document.querySelector('#card');
const swapButton = document.querySelector('#swap-button');
const startButton = document.querySelector('#start-button');
const correctButton = document.querySelector('#correct-button');
const wrongButton = document.querySelector('#wrong-button');
const firstTeam = document.querySelector('#first-team');
const firstTeamButtons = document.querySelector('#first-team-buttons');
const error = document.querySelector('#performer-error');

let moment = null;
let secret = null;
let isHeld = false;

/** @param {import('../../src/server/view.js').View} view */
export function drawPerformerPanel(view) {
  const { turn, me } = view;
  const isPerformer = turn !== null && turn.performerId === me?.id;
  moment = view.moment;
  secret = isPerformer ? turn.card : null;
  // With the Dado físico, `side-picker.js` takes its place until there is a Card.
  const isRollingPhysicalDie = view.physicalDice && secret === null;
  panel.hidden =
    !isPerformer || moment.phase === 'awaiting-movement-roll' || isRollingPhysicalDie;
  error.textContent = '';

  const { phase } = moment;
  const isDealt = phase === 'card-dealt';
  const isRunning = phase === 'time-running';
  const isTimeUp = phase === 'awaiting-result';
  drawCategory(category, turn?.category ?? null, 'Sua vez de lançar o dado');
  drawClock(clock, view);
  timeUp.hidden = !isTimeUp;
  rollButton.hidden = secret !== null;
  card.hidden = secret === null;
  if (!isRunning && !isTimeUp) isHeld = false;
  drawCard();

  // Kept in place while not in use: no button may take the position another one had.
  setPresent(swapButton, isDealt && !turn.cardSwapped);
  setPresent(startButton, isDealt);
  setPresent(correctButton, isRunning || isTimeUp);
  setPresent(firstTeam, isRunning || isTimeUp);
  correctButton.hidden = moment.allPlay;
  firstTeam.hidden = !moment.allPlay;
  drawFirstTeamButtons(view.teams);
  setPresent(wrongButton, isTimeUp);
  correctButton.textContent = isTimeUp ? 'Acertou' : 'Acertaram!';
  wrongButton.textContent = moment.allPlay ? 'Ninguém acertou' : 'Errou';
}

/** In "Todos jogam", marking who got it right first takes the place of "Acertaram!". */
function drawFirstTeamButtons(teams) {
  // Replaced only when they change: a view that arrives during a tap must not undo it.
  const teamIds = teams.map(({ id }) => id).join();
  if (firstTeamButtons.dataset.teamIds === teamIds) return;
  firstTeamButtons.dataset.teamIds = teamIds;
  firstTeamButtons.replaceChildren(
    ...teams.map(({ id, name, color, icon }) => {
      const button = document.createElement('button');
      button.className = 'first-team__button';
      button.type = 'button';
      button.dataset.teamColor = color;
      button.textContent = `${icon} ${name}`;
      button.addEventListener('click', () => send('mark-correct', { teamId: id }));
      return button;
    }),
  );
}

export function listenToPerformerPanel() {
  rollButton.addEventListener('click', () => send('roll-category'));
  swapButton.addEventListener('click', () => send('swap-card'));
  startButton.addEventListener('click', () => send('start-time'));
  correctButton.addEventListener('click', () => send('mark-correct'));
  wrongButton.addEventListener('click', () => send('mark-wrong'));

  card.addEventListener('pointerdown', () => hold(true));
  card.addEventListener('keydown', ({ key }) => {
    if (key === ' ' || key === 'Enter') hold(true);
  });
  for (const release of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) {
    card.addEventListener(release, () => hold(false));
  }
  // A long press would open the phone's menu over the Card.
  card.addEventListener('contextmenu', (event) => event.preventDefault());
}

function hold(value) {
  isHeld = value;
  drawCard();
}

/** The Card is open until the time starts; from then on, only while it is held. */
function drawCard() {
  const isOpen = moment?.phase === 'card-dealt' || isHeld;
  card.textContent = isOpen ? (secret ?? '') : 'Segure para ver a Carta';
  card.classList.toggle('secret-card--open', isOpen);
}

function setPresent(element, isPresent) {
  element.classList.toggle('absent', !isPresent);
}

async function send(type, fields) {
  error.textContent = '';
  const answer = await sendPlayerAction(moment, { type, ...fields }, loadToken());
  // Stale: the game had already moved on, and the new view shows it.
  if (answer.accepted || answer.reason === 'stale') return;
  error.textContent = answer.message ?? 'Não deu certo. Toque de novo.';
}
