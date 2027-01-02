/** @file Talks to the server: receives views and sends actions. Used by both pages. */
import { openEventStream } from './event-stream.js';
import { openRoomSocket } from './room-socket.js';
import { apiPath, roomCode } from './room.js';

/** @typedef {import('../../src/server/view.js').View} View */

/** Two heartbeats (`event-stream.js` and `room-socket.js`) and some slack. */
const SILENCE_LIMIT = 12_000;

/** How long after a drop the page tries again. */
const RETRY_DELAY = 3_000;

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
 * }) => {close: () => void, check: () => boolean}} OpenConnection `onSign` is a sign of life
 *   without news and `onMissing` says that the Room does not exist. `close` is for good, and
 *   `check` asks for a sign of life, or returns false when only a new connection can tell.
 */

/**
 * Draws every view received. When the connection drops, or the silence gives away that it
 * did, it connects again. It also checks the connection as soon as the page is visible again,
 * because a locked phone may be left with a dead one. If the phone slept, it does not even ask:
 * the countdown (`clock.js`) may have stopped, and only a new view puts it right. At each new
 * connection, the server sends the complete state.
 *
 * In a Room that does not exist, goes back to the start, which says so and asks for the code. If
 * the page had already received a view of it, the Room is over, and the page says so.
 *
 * @param {string | null} token - The Player's token, or null for who is not a Player.
 * @param {(view: View) => void} draw
 * @returns {() => void} Closes the connection.
 */
export function receiveViews(token, draw) {
  const warning = document.querySelector('#connection-warning');
  const open = roomCode() === null ? openEventStream : openRoomSocket;
  let connection;
  let silence;
  let wasInRoom = false;
  let dateAheadAtStart;

  const reconnectAfter = (delay) => {
    clearTimeout(silence);
    silence = setTimeout(() => {
      warning.hidden = false;
      reconnect();
    }, delay);
  };
  const waitForNext = () => reconnectAfter(SILENCE_LIMIT);
  const connect = () => {
    dateAheadAtStart = dateAhead();
    connection = open(token, {
      onOpen() {
        warning.hidden = true;
        waitForNext();
      },
      onDrop() {
        warning.hidden = false;
        reconnectAfter(RETRY_DELAY);
      },
      onView(view) {
        waitForNext();
        wasInRoom = true;
        draw(view);
      },
      onSign: waitForNext,
      onMissing(code) {
        close();
        if (wasInRoom) showRoomOver();
        else location.replace(`/?inexistente=${code}`);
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
    if (!slept && connection.check()) reconnectAfter(CHECK_LIMIT);
    else reconnect();
  };
  const close = () => {
    document.removeEventListener('visibilitychange', checkWhenVisible);
    clearTimeout(silence);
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
 * @property {'stale' | 'forbidden' | 'invalid' | 'name-in-use' | 'no-room' | 'offline'} [reason]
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
 * Sends an action from the shared screen; only works with the key of the Room or, on the server of the
 * local network, on the notebook.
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
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
    return await response.json();
  } catch {
    const message = 'Sem conexão com o jogo. Confira a rede.';
    return { accepted: false, reason: 'offline', message };
  }
}
