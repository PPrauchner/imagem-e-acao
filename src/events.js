/**
 * @file Server-Sent Events: keeps the open connections and sends each one its
 * own view, the full one first and again after every change.
 */

/**
 * @typedef {import('node:http').ServerResponse} ServerResponse
 * @typedef {import('./view.js').View} View
 */

/**
 * @typedef {Object} EventHub
 * @property {(response: ServerResponse, playerId: string | null) => void} open
 *   Starts a stream and sends the full view at once.
 * @property {() => void} broadcast - Sends every connection its new view.
 * @property {() => void} closeAll - Ends every stream.
 */

/**
 * Creates the set of open event streams.
 *
 * @param {(playerId: string | null) => View} render - Builds the current view of a recipient.
 * @returns {EventHub} The hub.
 */
export function createEventHub(render) {
  /** @type {Set<{ response: ServerResponse, playerId: string | null }>} */
  const connections = new Set();

  const send = ({ response, playerId }) => {
    response.write(`data: ${JSON.stringify(render(playerId))}\n\n`);
  };

  return {
    open(response, playerId) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        Connection: 'keep-alive',
      });
      const connection = { response, playerId };
      connections.add(connection);
      response.on('close', () => connections.delete(connection));
      send(connection);
    },
    broadcast() {
      for (const connection of connections) send(connection);
    },
    closeAll() {
      for (const { response } of connections) response.end();
      connections.clear();
    },
  };
}
