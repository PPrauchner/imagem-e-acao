/** @file Talks to the server: receives views and sends actions. Used by both pages. */

/** @typedef {import('../../src/server/view.js').View} View */

/** Two heartbeats of the server (`src/server/event-routes.js`) and some slack. */
const SILENCE_LIMIT = 12_000;

/**
 * Draws every view received. The browser reconnects by itself when it notices that the
 * stream dropped; when it does not, the silence gives it away and this reconnects. It also
 * reconnects as soon as the page is visible again, because a locked phone may be left with a
 * dead stream. In every case, the server then sends the complete state again.
 *
 * @param {string | null} token - The Player's token, or null for who is not a Player.
 * @param {(view: View) => void} draw
 * @returns {() => void} Closes the connection.
 */
export function receiveViews(token, draw) {
  const warning = document.querySelector('#connection-warning');
  const query = token === null ? '' : `?token=${encodeURIComponent(token)}`;
  let events;
  let silence;

  const waitForNext = () => {
    clearTimeout(silence);
    silence = setTimeout(() => {
      warning.hidden = false;
      reconnect();
    }, SILENCE_LIMIT);
  };
  const connect = () => {
    events = new EventSource(`/api/events${query}`);
    events.onopen = () => {
      warning.hidden = true;
      waitForNext();
    };
    events.onerror = () => {
      warning.hidden = false;
    };
    events.onmessage = ({ data }) => {
      waitForNext();
      draw(JSON.parse(data));
    };
    events.addEventListener('heartbeat', waitForNext);
    waitForNext();
  };
  const reconnect = () => {
    events.close();
    connect();
  };
  const reconnectWhenVisible = () => {
    if (document.visibilityState === 'visible') reconnect();
  };

  connect();
  document.addEventListener('visibilitychange', reconnectWhenVisible);
  return () => {
    document.removeEventListener('visibilitychange', reconnectWhenVisible);
    clearTimeout(silence);
    events.close();
  };
}

/**
 * @typedef {Object} Answer
 * @property {boolean} accepted
 * @property {'stale' | 'forbidden' | 'invalid' | 'offline'} [reason]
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
  return post('/api/actions', { ...action, ...moment }, token && { 'x-player-token': token });
}

/**
 * Sends an action from the shared screen; only works on the notebook.
 *
 * @param {View['moment']} moment - The one in the view the button was drawn from.
 * @param {{type: string}} action - The type and its own fields.
 * @returns {Promise<Answer>}
 */
export function sendHostAction(moment, action) {
  return post('/api/host/actions', { ...action, ...moment });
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
    const message = 'Sem conexão com o jogo. Confira o Wi-Fi.';
    return { accepted: false, reason: 'offline', message };
  }
}
