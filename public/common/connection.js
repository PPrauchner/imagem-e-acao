/** @file Talks to the server: receives views and sends actions. Used by both pages. */
import { askGame, findOutage } from './outage.js';
import { openRoomSocket } from './room-socket.js';
import { apiPath } from './room.js';

/** @typedef {import('../../src/server/view.js').View} View */

/** Two heartbeats (`room-socket.js`) and some slack. */
const SILENCE_LIMIT = 12_000;

/** How long after a drop the page tries again. */
const RETRY_DELAY = 3_000;

/** The same when only time solves it: each try spends the daily limit, which may be over. */
const LONG_RETRY_DELAY = 30_000;

/** Until the page finds out more. */
const DROPPED = 'Sem conexão com o jogo. Tentando de novo...';

/** How long an unlocked phone waits for the answer that shows the connection is alive. */
const CHECK_LIMIT = 3_000;

/** How far the date and the steady timer of the page may part without meaning a sleep. */
const SLEEP_TOLERANCE = 1_000;

/** Changes when the phone sleeps: the date goes on, and the steady timer may stop. */
const dateAhead = () => Date.now() - performance.now();

/**
 * Opens a connection that tells what happens to it.
 *
 * @typedef {(token: string | null, listeners: {
 *   onOpen: () => void,
 *   onDrop: () => void,
 *   onView: (view: View) => void,
 *   onSign: () => void,
 *   onMissing: (code: string) => void,
 *   onUpdated: () => void,
 *   onBlocked: (message: string) => void,
 * }) => {close: () => void, check: () => boolean}} OpenConnection `onSign` is a sign of life
 *   without news, `onMissing` says that the Room does not exist, `onUpdated` that a publication
 *   ended it and `onBlocked` that this network tried too many wrong codes. `close` is for good,
 *   and `check` asks for a sign of life, or returns false when only a new connection can tell.
 */

/**
 * Draws every view received. When the connection drops, or the silence gives away that it
 * did, it connects again. It also checks the connection as soon as the page is visible again,
 * because a locked phone may be left with a dead one. If the phone slept, it does not even ask:
 * the countdown (`clock.js`) may have stopped, and only a new view puts it right. At each new
 * connection, the server sends the complete state.
 *
 * Until it is back, a warning says why: the daily limit, the internet or the limit of the network.
 *
 * In a Room that does not exist, goes back to the start, which says so and asks for the code. If
 * the page had already received a view of it, the Room is over, and the page says so, as it does
 * when a publication ended the Room.
 *
 * If a publication went on with the Room, the page is of the version before and reloads itself.
 *
 * @param {string | null} token - The Player's token, or null for who is not a Player.
 * @param {(view: View) => void} draw
 * @returns {() => void} Closes the connection.
 */
export function receiveViews(token, draw) {
  const warning = document.querySelector('#connection-warning');
  let connection;
  let silence;
  let wasInRoom = false;
  /** Of the publication this page came from, as far as it knows. */
  let pageVersion;
  let dateAheadAtStart;
  /** Changes when what the page is finding out about a failure is no longer of use. */
  let failures = 0;

  const reconnectAfter = (delay) => {
    clearTimeout(silence);
    silence = setTimeout(reconnect, delay);
  };
  /** Only the silence still has to be explained: who was told of a drop already did it. */
  const expectSignWithin = (limit) => {
    clearTimeout(silence);
    silence = setTimeout(() => {
      explainFailure();
      reconnect();
    }, limit);
  };
  const waitForNext = () => expectSignWithin(SILENCE_LIMIT);
  const warn = (text) => {
    warning.textContent = text;
    warning.hidden = false;
  };
  const explainFailure = async () => {
    if (warning.hidden) warn(DROPPED);
    const failure = ++failures;
    const outage = await findOutage();
    if (failure !== failures) return;
    const isKnown = outage && outage.reason !== 'no-answer';
    warn(isKnown ? outage.message : DROPPED);
    if (outage?.reason === 'daily-limit') reconnectAfter(LONG_RETRY_DELAY);
  };
  const connect = () => {
    dateAheadAtStart = dateAhead();
    connection = openRoomSocket(token, {
      onOpen() {
        failures++;
        warning.hidden = true;
        waitForNext();
      },
      onDrop() {
        reconnectAfter(RETRY_DELAY);
        explainFailure();
      },
      onView(view) {
        if (wasInRoom && view.version !== pageVersion) {
          close();
          location.reload();
          return;
        }
        waitForNext();
        wasInRoom = true;
        pageVersion = view.version;
        draw(view);
      },
      onSign: waitForNext,
      onMissing(code) {
        close();
        if (wasInRoom) showRoomOver();
        else location.replace(`/?inexistente=${code}`);
      },
      onUpdated() {
        close();
        document.querySelector('#room-over-title').textContent = 'O jogo foi atualizado';
        document.querySelector('#room-over-reason').textContent = 'Crie uma nova Sala.';
        showRoomOver();
      },
      onBlocked(message) {
        warn(message);
        reconnectAfter(LONG_RETRY_DELAY);
      },
    });
    waitForNext();
  };
  const reconnect = () => {
    connection.close();
    connect();
  };
  const checkWhenVisible = () => {
    if (document.visibilityState !== 'visible') return;
    const slept = Math.abs(dateAhead() - dateAheadAtStart) > SLEEP_TOLERANCE;
    if (!slept && connection.check()) expectSignWithin(CHECK_LIMIT);
    else reconnect();
  };
  const close = () => {
    document.removeEventListener('visibilitychange', checkWhenVisible);
    clearTimeout(silence);
    failures++;
    connection.close();
  };

  connect();
  document.addEventListener('visibilitychange', checkWhenVisible);
  return close;
}

function showRoomOver() {
  document.querySelector('#connection-warning').hidden = true;
  document.querySelector('main').hidden = true;
  document.querySelector('#room-over').hidden = false;
}

/**
 * @typedef {Object} Answer
 * @property {boolean} accepted
 * @property {'stale' | 'forbidden' | 'invalid' | 'name-in-use' | 'no-room' | 'updated'
 *   | 'limited' | 'daily-limit' | 'offline' | 'no-answer'} [reason]
 * @property {string} [message] - Text to show to the person.
 * @property {string} [token] - Sent once, when a Player joins.
 */

/**
 * Sends an action from a phone.
 *
 * @param {View['moment']} moment - The one in the view the button was drawn from.
 * @param {{type: string}} action - The type and its own fields.
 * @param {string | null} token
 * @returns {Promise<Answer>}
 */
export function sendPlayerAction(moment, action, token) {
  return post(apiPath('/actions'), { ...action, ...moment }, token && { 'x-player-token': token });
}

/**
 * Sends an action of the Host; only works with the key of the Room.
 *
 * @param {View['moment']} moment - The one in the view the button was drawn from.
 * @param {{type: string}} action - The type and its own fields.
 * @param {string | null} hostKey
 * @returns {Promise<Answer>}
 */
export function sendHostAction(moment, action, hostKey) {
  const headers = hostKey && { 'x-host-key': hostKey };
  return post(apiPath('/host/actions'), { ...action, ...moment }, headers);
}

async function post(path, body, headers) {
  const { value, failure } = await askGame(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return value ?? failure;
}
