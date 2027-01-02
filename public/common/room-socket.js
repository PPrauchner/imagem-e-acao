/** @file Receives views from a Room, through a WebSocket. */
import { apiPath, roomCode } from './room.js';

/** Well under the silence a page tolerates (`SILENCE_LIMIT` in `connection.js`). */
const HEARTBEAT_INTERVAL = 5_000;

/** Repeated from `src/server/missing-room.js`. */
const NO_ROOM_CLOSE_CODE = 4404;

/**
 * The signs of life start here because the server answers them without waking the Room.
 *
 * @type {import('./connection.js').OpenConnection}
 */
export function openRoomSocket(token, { onOpen, onDrop, onView, onSign, onMissing }) {
  const url = new URL(apiPath('/connection'), location.href);
  url.protocol = url.protocol.replace('http', 'ws');
  if (token !== null) url.searchParams.set('token', token);

  const socket = new WebSocket(url);
  const askForSign = () => {
    if (socket.readyState !== WebSocket.OPEN) return false;
    socket.send('ping');
    return true;
  };
  const heartbeat = setInterval(askForSign, HEARTBEAT_INTERVAL);
  socket.onopen = onOpen;
  socket.onmessage = ({ data }) => (data === 'pong' ? onSign() : onView(JSON.parse(data)));
  socket.onclose = ({ code }) => {
    clearInterval(heartbeat);
    if (code === NO_ROOM_CLOSE_CODE) onMissing(roomCode());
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
