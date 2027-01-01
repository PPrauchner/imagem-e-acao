/** @file The answers of a code without a Room. */

/** Repeated in `public/common/room-socket.js`. */
const NO_ROOM_CLOSE_CODE = 4404;

/** @returns {import('./room.js').ActionAnswer} */
export function refuseAction() {
  const message = 'Esta Sala não existe. Confira o código.';
  return { status: 404, body: { accepted: false, reason: 'no-room', message } };
}

/**
 * Opens the connection only to close it: a browser tells the page the code of a connection
 * that closed, but not the status of one that never opened.
 *
 * @returns {Response}
 */
export function refuseConnection() {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(NO_ROOM_CLOSE_CODE, 'no-room');
  return new Response(null, { status: 101, webSocket: client });
}
