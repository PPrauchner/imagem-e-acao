/**
 * @file Servidor: holds the only true state, applies the actions it receives
 * through the Jogo and sends every connection its own view.
 */

import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { createState, applyAction } from './game.js';
import { createEventHub } from './events.js';
import { createRoutes } from './routes.js';

/**
 * @typedef {Object} ServerOptions
 * @property {number} [port] - Port to listen on; `0` picks a free one (tests).
 * @property {string} [host] - Interface to listen on; all of them by default.
 * @property {import('./game.js').GameState} [state] - Initial state; a new Partida by default.
 * @property {() => string} [newId] - Issues Jogador identifiers; random by default.
 */

/**
 * @typedef {Object} RunningServer
 * @property {string} url - Address on this machine, e.g. `http://localhost:3000`.
 * @property {() => Promise<void>} close - Ends every connection and stops listening.
 */

/**
 * Starts the game server.
 *
 * @param {ServerOptions} [options] - Port, initial state and identifier source.
 * @returns {Promise<RunningServer>} The running server.
 */
export async function startServer({ port = 0, host, state = createState(), newId = randomUUID } = {}) {
  let current = state;
  const hub = createEventHub();
  const dispatch = (action) => {
    const next = applyAction(current, action);
    if (next === current) return false;
    current = next;
    hub.broadcast(current);
    return true;
  };
  const server = createServer(createRoutes({ hub, getState: () => current, dispatch, newId }));
  await new Promise((resolve) => server.listen(port, host, resolve));
  return {
    url: `http://localhost:${server.address().port}`,
    close: () => {
      hub.closeAll();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
