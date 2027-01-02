/** @file The answers of a code without a Room, because nobody created it or because it expired. */

/** Repeated in `public/common/room-socket.js`. */
export const NO_ROOM_CLOSE_CODE = 4404;

/** @returns {import('./room.js').ActionAnswer} */
export function refuseAction() {
  const message = 'Esta Sala não existe ou já acabou. Confira o código.';
  return { status: 404, body: { accepted: false, reason: 'no-room', message } };
}

/** @returns {Response} */
export function refuseConnection() {
  return closeAtOnce(NO_ROOM_CLOSE_CODE, 'no-room');
}

/**
 * Opens the connection only to close it: a browser tells the page the code of a connection
 * that closed, but not the status of one that never opened.
 *
 * @param {number} code
 * @param {string} reason - At most 123 bytes.
 * @returns {Response}
 */
export function closeAtOnce(code, reason) {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(code, reason);
  return new Response(null, { status: 101, webSocket: client });
}
