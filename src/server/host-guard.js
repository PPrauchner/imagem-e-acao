/** @file Tells the Host apart: whoever uses the game's own page on the notebook. */

const LOOPBACK_ADDRESS = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/;

/**
 * The connection alone is not enough: any site open on the notebook could send requests to
 * the game. The browser fills `Origin` in, so it gives such a site away. It is compared
 * with a fixed address, not with the `Host` header, which a site can influence.
 *
 * @param {import('node:http').IncomingMessage} request
 * @returns {boolean}
 */
export function isFromHost({ socket, headers }) {
  return (
    LOOPBACK_ADDRESS.test(socket.remoteAddress) &&
    headers.origin === `http://localhost:${socket.localPort}`
  );
}
