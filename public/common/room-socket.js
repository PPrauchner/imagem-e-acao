/** @file Receives views from a Room, through a WebSocket. */
import { loadHostKey } from './host-key.js';
import { apiPath, roomCode } from './room.js';

/** Well under the silence a page tolerates (`SILENCE_LIMIT` in `connection.js`). */
const HEARTBEAT_INTERVAL = 5_000;

/** Repeated from `src/server/missing-room.js`. */
const NO_ROOM_CLOSE_CODE = 4404;

/** Repeated from `src/server/missing-room.js`. */
const UPDATED_CLOSE_CODE = 4410;

/** Repeated from `src/server/origin.js`. */
const BLOCKED_CLOSE_CODE = 4429;

/**
 * The key goes along so that the limit of the network does not stop who controls the Room.
 *
 * The signs of life start here because the server answers them without waking the Room.
 *
 * @type {import('./connection.js').OpenConnection}
 */
export function openRoomSocket(token, listeners) {
  const { onOpen, onDrop, onView, onSign, onMissing, onUpdated, onBlocked } = listeners;
  const url = new URL(apiPath('/connection'), location.href);
  url.protocol = url.protocol.replace('http', 'ws');
  if (token !== null) url.searchParams.set('token', token);
  const hostKey = loadHostKey();
  if (hostKey !== null) url.searchParams.set('hostKey', hostKey);

  const socket = new WebSocket(url);
  const askForSign = () => {
    if (socket.readyState !== WebSocket.OPEN) return false;
    socket.send('ping');
    return true;
  };
  const heartbeat = setInterval(askForSign, HEARTBEAT_INTERVAL);
  socket.onopen = onOpen;
  socket.onmessage = ({ data }) => (data === 'pong' ? onSign() : onView(JSON.parse(data)));
  socket.onclose = ({ code, reason }) => {
    clearInterval(heartbeat);
    if (code === NO_ROOM_CLOSE_CODE) onMissing(roomCode());
    else if (code === UPDATED_CLOSE_CODE) onUpdated();
    else if (code === BLOCKED_CLOSE_CODE) onBlocked(reason);
    else onDrop();
  };
  return {
    close() {
      clearInterval(heartbeat);
      // What is still on the way belongs to a connection the page has already replaced.
      socket.onopen = socket.onmessage = socket.onclose = null;
      socket.close();
    },
    check: askForSign,
  };
}
