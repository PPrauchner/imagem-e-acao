/**
 * @file Shared screen: shows who has joined, always up to date, and holds the
 * controls of the Anfitrião. The server only accepts those from this page open
 * on the notebook itself.
 */

import { keepConnected } from '/static/connection.js';
import { drawPlayers } from '/static/players-list.js';
import { chooseLink } from '/static/address-choice.js';
import { drawTeams, whoseTurn } from '/static/teams-list.js';
import { secondsLeft, timeRanOut } from '/static/countdown.js';
import { createAlarm } from '/static/alarm.js';
import { drawBoard, finalStandings } from '/static/board.js';

const CHOSEN_LINK_KEY = 'chosenLink';

let view = null;
const alarm = createAlarm(window.AudioContext);
const enableSound = document.getElementById('enable-sound');
enableSound.addEventListener('click', async () => {
  await alarm.enable();
  enableSound.hidden = alarm.enabled();
});
/** `performance.now()` when the view arrived, to count down from its time left. */
let receivedAt = 0;

/** @type {import('/static/address-choice.js').PlayerLink[]} */
let links = [];

drawAddress();
refreshLinks();
// Reread on opening the panel, in case the notebook changed networks.
document.getElementById('host-panel').addEventListener('toggle', (event) => {
  if (event.target.open) refreshLinks();
});
document.getElementById('address-choice').addEventListener('change', (event) => {
  localStorage.setItem(CHOSEN_LINK_KEY, event.target.value);
  drawAddress();
});

keepConnected({
  document,
  createSource: (url) => new EventSource(url),
  url: () => '/events',
  onView: (received) => {
    if (timeRanOut(view, received)) alarm.ring();
    view = received;
    receivedAt = performance.now();
    draw();
  },
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !view) return;
  if (button.dataset.confirm && !confirm(button.dataset.confirm)) return;
  fetch('/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: button.dataset.action, playerId: button.dataset.playerId, ...view.stamp }),
  });
});

document.getElementById('physical-dice').addEventListener('change', (event) => {
  if (!view) return;
  fetch('/actions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'setPhysicalDice', enabled: event.target.checked, ...view.stamp }),
  });
});

setInterval(() => {
  if (view) drawTime();
}, 250);

async function refreshLinks() {
  try {
    ({ links } = await (await fetch('/network')).json());
  } catch {
    return; // the event stream already shows the server is unreachable
  }
  drawAddress();
}

/** Shows the chosen link in text and as a QR code, always together. */
function drawAddress() {
  const link = chooseLink(links, localStorage.getItem(CHOSEN_LINK_KEY));
  document.getElementById('address').textContent = link ? link.url.replace(/^http:\/\//, '') : `${location.host}/jogador`;
  const qr = document.getElementById('qr');
  qr.hidden = !link;
  if (link) qr.src = `/qr.svg?url=${encodeURIComponent(link.url)}`;
  document.getElementById('no-network').hidden = Boolean(link);

  const choice = document.getElementById('address-choice');
  document.getElementById('address-label').hidden = links.length < 2;
  choice.replaceChildren(...links.map(({ name, url }) => new Option(`${name}: ${url.replace(/^http:\/\//, '')}`, url)));
  if (link) choice.value = link.url;
}

function draw() {
  const notice = document.getElementById('notice');
  notice.hidden = !view.notice;
  notice.textContent = view.notice ?? '';
  document.getElementById('resume').hidden = !view.resumeChoice;
  document.getElementById('host-panel').hidden = view.resumeChoice;
  document.getElementById('finished').hidden = view.match.phase !== 'finished';
  drawPlayers(document.getElementById('players'), view.players);
  const reclaimed = document.getElementById('reclaimed');
  reclaimed.hidden = !view.reclaimed;
  reclaimed.textContent = view.reclaimed
    ? `${view.reclaimed.name} disse "Sou eu" em outro aparelho; o aparelho anterior foi desconectado.` : '';
  drawRemoveButtons();
  drawTeamsAndTurn();
  drawTurn();
  drawResultControls();
  drawTurnControls();
  drawBoardAndWinner();
}

/** Shows the Tabuleiro once the Partida started and, when an Equipe reached the chegada, the winner. */
function drawBoardAndWinner() {
  const board = document.getElementById('board');
  board.hidden = view.match.phase === 'setup';
  if (!board.hidden) drawBoard(board, view);
  const waiting = document.getElementById('awaiting-movement');
  const team = view.teams.find(({ id }) => id === view.turn?.teamId);
  waiting.hidden = view.match.phase !== 'playing' || view.stamp.phase !== 'awaitingMovementRoll';
  waiting.textContent = team ? `Equipe ${team.name}: lancem o Dado de movimento` : '';
  waiting.style.borderColor = team?.color ?? '';
  const winner = view.teams.find(({ id }) => id === view.match.winnerId);
  document.getElementById('winner').hidden = !winner;
  if (!winner) return;
  const name = document.getElementById('winner-name');
  name.textContent = `A Equipe ${winner.name} venceu!`;
  name.style.borderColor = winner.color;
  document.getElementById('standings').replaceChildren(...finalStandings(view).map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
}

/**
 * Lets the Anfitrião keep the Partida going when somebody leaves: pass the Atuante
 * role to another Jogador present of the Equipe (until the time is up), skip the
 * Turno, and mark each Jogador as absent or back.
 */
function drawTurnControls() {
  const playing = view.match.phase === 'playing' && Boolean(view.turn);
  document.getElementById('turn-controls').hidden = !playing;
  if (!playing) return;
  const team = view.teams.find(({ id }) => id === view.turn.teamId);
  const playerOf = (id) => view.players.find((player) => player.id === id);
  const substitutes = view.stamp.phase === 'awaitingResult' ? []
    : team.playerIds.map(playerOf).filter((player) => player && player.id !== view.turn.performerId && !player.absent);
  document.getElementById('swap-list').replaceChildren(...substitutes.map(({ id, name }) => listedButton({
    action: 'swapPerformer', playerId: id, text: `Passar a vez de atuar para ${name}`,
    confirm: `Passar a vez de atuar para ${name}?`,
  })));
  const inTeams = view.players.filter((player) => player.teamId !== null);
  document.getElementById('absence-list').replaceChildren(...inTeams.map(({ id, name, absent }) => listedButton({
    action: absent ? 'markPresent' : 'markAbsent', playerId: id, text: absent ? `${name} voltou` : `${name} saiu`,
  })));
}

/**
 * @param {{ action: string, playerId: string, text: string, confirm?: string }} button - What it does and says.
 * @returns {HTMLLIElement} A list item holding the button.
 */
function listedButton({ action, playerId, text, confirm: question }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.playerId = playerId;
  if (question) button.dataset.confirm = question;
  button.textContent = text;
  const item = document.createElement('li');
  item.append(button);
  return item;
}

/**
 * Lets the Anfitrião mark from the notebook: "Acertaram!" or end as wrong while the
 * time runs, "Acertou" or "Errou" once it is up. "Errou" sits apart from "Acertaram!",
 * so a late tap doesn't mark an error.
 */
function drawResultControls() {
  const { phase } = view.stamp;
  const timeUp = phase === 'awaitingResult';
  document.getElementById('result-controls').hidden = view.match.phase !== 'playing' || (phase !== 'timerRunning' && !timeUp);
  document.getElementById('host-mark-correct').textContent = timeUp ? 'Acertou' : 'Acertaram!';
  document.getElementById('host-mark-wrong').textContent = timeUp ? 'Errou' : 'Encerrar como erro';
}

/** Shows the Categoria, the time and the Carta revealed after the result. */
function drawTurn() {
  const { turn, lastResult } = view;
  document.getElementById('turn').hidden = !turn || view.match.phase !== 'playing';
  document.getElementById('category').textContent = turn?.category ? `Categoria: ${turn.category}` : '';
  document.getElementById('time-up').hidden = view.stamp.phase !== 'awaitingResult';
  // Until a click unlocks it, the browser keeps the alarm silent: offer the button in
  // setup and whenever the page was reloaded.
  enableSound.hidden = alarm.enabled();
  const result = document.getElementById('last-result');
  result.hidden = !lastResult;
  const roll = lastResult?.roll ? ` Dado de movimento: ${lastResult.roll}.` : '';
  result.textContent = lastResult ? `A Carta era: ${lastResult.card} — ${lastResult.correct ? 'acertaram!' : 'erraram.'}${roll}` : '';
  drawTime();
}

/** Counts down from the time left received, by this page's own elapsed time. */
function drawTime() {
  const time = document.getElementById('time');
  const seconds = secondsLeft(view, performance.now() - receivedAt);
  time.hidden = seconds === null;
  time.textContent = seconds === null ? '' : `${seconds} s`;
}

/** Shows the Equipes, the controls to draw and start, and whose Turno it is. */
function drawTeamsAndTurn() {
  document.getElementById('teams-title').hidden = view.teams.length === 0;
  drawTeams(document.getElementById('teams'), view);
  document.getElementById('setup-controls').hidden = view.match.phase !== 'setup';
  document.getElementById('start').disabled = Boolean(view.startBlocker);
  document.getElementById('physical-dice').checked = view.physicalDice;
  document.getElementById('physical-dice-on').hidden = !view.physicalDice || view.match.phase === 'finished';
  document.getElementById('start-blocker').textContent = view.startBlocker ?? '';
  const turn = whoseTurn(view);
  const line = document.getElementById('whose-turn');
  line.hidden = !turn;
  line.textContent = turn?.text ?? '';
  line.style.borderColor = turn?.color ?? '';
}

/** Lists a "Remover" button per registration while the Partida hasn't started. */
function drawRemoveButtons() {
  const players = view.match.phase === 'setup' ? view.players : [];
  document.getElementById('remove-list').replaceChildren(...players.map(({ id, name }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = 'remove';
    button.dataset.playerId = id;
    button.dataset.confirm = `Remover o cadastro de ${name}?`;
    button.textContent = `Remover ${name}`;
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}
