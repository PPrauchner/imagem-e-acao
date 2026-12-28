/**
 * @file Server-Sent Events: keeps the open connections and sends each one its
 * own view, the full one first and again after every change.
 */

import { viewFor } from './view.js';

/**
 * @typedef {import('node:http').ServerResponse} ServerResponse
 * @typedef {import('./game.js').GameState} GameState
 */

/**
 * @typedef {Object} EventHub
 * @property {(response: ServerResponse, playerId: string | null, state: GameState) => void} open
 *   Starts a stream and sends the full view at once.
 * @property {(state: GameState) => void} broadcast - Sends every connection its new view.
 * @property {() => void} closeAll - Ends every stream.
 */

/**
 * Creates the set of open event streams.
 *
 * @returns {EventHub} The hub.
 */
export function createEventHub() {
  /** @type {Set<{ response: ServerResponse, playerId: string | null }>} */
  const connections = new Set();

  const send = ({ response, playerId }, state) => {
    response.write(`data: ${JSON.stringify(viewFor(state, playerId))}\n\n`);
  };

  return {
    open(response, playerId, state) {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
        Connection: 'keep-alive',
      });
      const connection = { response, playerId };
      connections.add(connection);
      response.on('close', () => connections.delete(connection));
      send(connection, state);
    },
    broadcast(state) {
      for (const connection of connections) send(connection, state);
    },
    closeAll() {
      for (const { response } of connections) response.end();
      connections.clear();
    },
  };
}
