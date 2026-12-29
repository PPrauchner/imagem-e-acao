/**
 * @file Player page: joins with just a name and keeps the identifier on the
 * phone, so reloading or reopening the page brings back the same Jogador.
 * A name in use offers "Sou eu", which takes the place back on this phone; the
 * Jogador can correct the own name until the Partida starts.
 */

import { keepConnected } from '/static/connection.js';
import { drawPlayers } from '/static/players-list.js';
import { drawTeams, whoseTurn } from '/static/teams-list.js';
import { secondsLeft } from '/static/countdown.js';

const ID_KEY = 'imagem-e-acao.playerId';
const form = document.getElementById('join');
const me = document.getElementById('me');
const renameForm = document.getElementById('rename');
let view = null;
/** `performance.now()` when the view arrived, to count down from its time left. */
let receivedAt = 0;
let connectedAs = null;
let lost = false;
/** Name refused as in use, offered to claim with "Sou eu". */
let takenName = null;
/** The roll whose Dado físico face is being chosen, e.g. `rollMovement`; `null` when none. */
let pickingFor = null;
/** Face chosen in the picker, sent only on "Confirmar". */
let chosenFace = null;
const DICE_ACTIONS = { rollCategory: 'roll', rollMovement: 'roll-movement' };

const connection = keepConnected({
  document,
  createSource: (url) => new EventSource(url),
  url: () => {
    connectedAs = localStorage.getItem(ID_KEY);
    return connectedAs ? `/events?playerId=${encodeURIComponent(connectedAs)}` : '/events';
  },
  onView: (received) => {
    view = received;
    receivedAt = performance.now();
    // An identifier the server doesn't know is useless: register again.
    if (connectedAs && !view.me) {
      localStorage.removeItem(ID_KEY);
      lost = true;
    }
    if (view.me) lost = false;
    draw();
  },
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = form.elements.name.value;
  const answer = await sendAction({ type: 'join', name });
  takenName = answer.nameInUse ? name.trim() : null;
  if (answer.accepted) becomePlayer(answer.playerId);
  draw();
});

document.getElementById('claim').addEventListener('click', async () => {
  const answer = await sendAction({ type: 'claim', name: takenName });
  takenName = null;
  if (answer.accepted) becomePlayer(answer.playerId);
  draw();
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-turn-action]');
  if (!button || !view?.me) return;
  const type = button.dataset.turnAction;
  // With the Dado físico, the roll button opens the choice of the face that came out on the table.
  if (view.physicalDice && DICE_ACTIONS[type]) {
    pickingFor = type;
    chosenFace = null;
    drawTurn();
    return;
  }
  sendAction({ type, playerId: view.me.id });
});

document.getElementById('dice-picker').addEventListener('click', (event) => {
  const face = event.target.closest('button[data-face]');
  if (!face) return;
  chosenFace = Number(face.dataset.face);
  drawTurn();
});
document.getElementById('confirm-face').addEventListener('click', () => {
  if (!pickingFor || chosenFace === null) return;
  sendAction({ type: pickingFor, playerId: view.me.id, face: chosenFace });
  pickingFor = null;
  drawTurn();
});
document.getElementById('cancel-face').addEventListener('click', () => {
  pickingFor = null;
  drawTurn();
});

// With the time running the Carta stays hidden; holding the finger shows it.
const holdCard = document.getElementById('hold-card');
const showCard = (shown) => {
  document.getElementById('card').hidden = !shown;
};
holdCard.addEventListener('pointerdown', () => showCard(true));
for (const type of ['pointerup', 'pointerleave', 'pointercancel']) holdCard.addEventListener(type, () => showCard(false));
holdCard.addEventListener('contextmenu', (event) => event.preventDefault());

setInterval(() => {
  if (view) drawTime();
}, 250);

renameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const answer = await sendAction({ type: 'rename', name: renameForm.elements.name.value, playerId: view.me.id });
  const error = document.getElementById('rename-error');
  error.hidden = !answer.nameInUse;
  error.textContent = answer.nameInUse ? 'Esse nome já está em uso.' : '';
});

/**
 * Sends an action drawn on the current view.
 *
 * @param {Record<string, unknown>} action - The action, without the stamp.
 * @returns {Promise<{ accepted: boolean, playerId?: string, nameInUse?: boolean }>} The server's answer.
 */
async function sendAction(action) {
  const response = await fetch('/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...action, ...view.stamp }),
  });
  return response.json();
}

/** Keeps the identifier on the phone and reconnects as that Jogador. */
function becomePlayer(playerId) {
  localStorage.setItem(ID_KEY, playerId);
  connection.reconnect();
}

function draw() {
  form.hidden = Boolean(view.me);
  me.hidden = !view.me;
  me.textContent = view.me ? `Você é ${view.me.name}` : '';
  document.getElementById('lost').hidden = !lost || Boolean(view.me);
  const nameInUse = document.getElementById('name-in-use');
  nameInUse.hidden = !takenName || Boolean(view.me);
  document.getElementById('name-in-use-text').textContent = takenName
    ? `O nome ${takenName} já está em uso. Se é você, em outro aparelho, toque em "Sou eu"; senão, escolha outro nome.` : '';
  const wasHidden = renameForm.hidden;
  renameForm.hidden = !view.me || view.match.phase !== 'setup';
  if (wasHidden && !renameForm.hidden) renameForm.elements.name.value = view.me.name;
  const status = document.getElementById('status');
  status.textContent = view.resumeChoice ? 'Aguardando o Anfitrião continuar a Partida.'
    : view.match.phase === 'finished' ? finishedText() : '';
  status.hidden = !status.textContent;
  drawPlayers(document.getElementById('players'), view.players);
  drawTeams(document.getElementById('teams'), view);
  drawMyTeamAndTurn();
  drawTurn();
}

/** @returns {string} How the Partida ended, with the winner when an Equipe reached the chegada. */
function finishedText() {
  const winner = view.teams.find(({ id }) => id === view.match.winnerId);
  return winner ? `Partida encerrada: a Equipe ${winner.name} venceu!` : 'Partida encerrada.';
}

/** Shows the Turno: the Atuante's buttons and Carta, the Categoria and the time to everybody. */
function drawTurn() {
  const { turn, stamp } = view;
  const section = document.getElementById('turn');
  section.hidden = !turn || view.match.phase !== 'playing';
  if (section.hidden) return;
  const acting = view.me?.id === turn.performerId;
  const phase = stamp.phase;
  const show = (id, shown) => {
    document.getElementById(id).hidden = !shown;
  };
  document.getElementById('category').textContent = turn.category ? `Categoria: ${turn.category}` : '';
  show('roll', acting && (phase === 'awaitingCategoryRoll' || phase === 'turnDone'));
  show('start-timer', acting && phase === 'cardDealt');
  show('swap-card', acting && phase === 'cardDealt' && !turn.cardSwapped);
  show('rules', acting && phase === 'cardDealt');
  document.getElementById('card').textContent = turn.card ?? '';
  show('card', acting && (phase === 'cardDealt' || phase === 'awaitingResult'));
  show('hold-card', acting && phase === 'timerRunning');
  const markCorrect = document.getElementById('mark-correct');
  markCorrect.hidden = !acting || (phase !== 'timerRunning' && phase !== 'awaitingResult');
  markCorrect.textContent = phase === 'awaitingResult' ? 'Acertou' : 'Acertaram!';
  show('mark-wrong', acting && phase === 'awaitingResult');
  show('time-up', acting && phase === 'awaitingResult');
  show('roll-movement', view.me?.teamId === turn.teamId && phase === 'awaitingMovementRoll');
  drawDicePicker();
  drawTime();
}

/**
 * Shows the choice of the Dado físico face in place of the roll button, while that
 * roll is still this Jogador's to make. The face counts only after "Confirmar".
 */
function drawDicePicker() {
  const rollButton = pickingFor && document.getElementById(DICE_ACTIONS[pickingFor]);
  if (!view.physicalDice || !rollButton || rollButton.hidden) pickingFor = null;
  document.getElementById('dice-picker').hidden = !pickingFor;
  if (!pickingFor) return;
  rollButton.hidden = true;
  const die = pickingFor === 'rollCategory' ? 'Dado de categoria' : 'Dado de movimento';
  document.getElementById('dice-picker-title').textContent = `Que número saiu no ${die}?`;
  for (const face of document.querySelectorAll('#dice-picker button[data-face]')) {
    face.classList.toggle('chosen', Number(face.dataset.face) === chosenFace);
  }
  const confirmButton = document.getElementById('confirm-face');
  confirmButton.disabled = chosenFace === null;
  confirmButton.textContent = chosenFace === null ? 'Confirmar' : `Confirmar ${chosenFace}`;
}

/** Counts down from the time left received, by this page's own elapsed time. */
function drawTime() {
  const time = document.getElementById('time');
  const seconds = secondsLeft(view, performance.now() - receivedAt);
  time.hidden = seconds === null;
  time.textContent = seconds === null ? '' : `${seconds} s`;
}

/** Tells the Jogador's own Equipe and whose Turno it is. */
function drawMyTeamAndTurn() {
  const team = view.teams.find(({ id }) => id === view.me?.teamId);
  const myTeam = document.getElementById('my-team');
  myTeam.hidden = !view.me || view.teams.length === 0;
  myTeam.textContent = team ? `Sua Equipe: ${team.name}` : 'Você está sem Equipe e só assiste por enquanto.';
  myTeam.style.color = team?.color ?? '';
  const turn = whoseTurn(view);
  const line = document.getElementById('whose-turn');
  line.hidden = !turn;
  line.textContent = turn?.text ?? '';
  line.style.borderColor = turn?.color ?? '';
}
