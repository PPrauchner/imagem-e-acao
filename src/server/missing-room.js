/**
 * @file The answers of a code without a Room: nobody created it, it expired or a publication
 * ended it.
 */

/** Repeated in `public/common/room-socket.js`. */
export const NO_ROOM_CLOSE_CODE = 4404;

/** Repeated in `public/common/room-socket.js`. */
export const UPDATED_CLOSE_CODE = 4410;

/**
 * @param {boolean} [wasUpdated] - Whether it was a publication that ended the Room.
 * @returns {import('./room.js').ActionAnswer}
 */
export function refuseAction(wasUpdated = false) {
  if (wasUpdated) {
    const message = 'O jogo foi atualizado. Crie uma nova Sala.';
    return { status: 410, body: { accepted: false, reason: 'updated', message } };
  }
  const message = 'Esta Sala não existe ou já acabou. Confira o código.';
  return { status: 404, body: { accepted: false, reason: 'no-room', message } };
}

/** @param {boolean} [wasUpdated] - Like in `refuseAction`. @returns {Response} */
export function refuseConnection(wasUpdated = false) {
  return wasUpdated
    ? closeAtOnce(UPDATED_CLOSE_CODE, 'updated')
    : closeAtOnce(NO_ROOM_CLOSE_CODE, 'no-room');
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
