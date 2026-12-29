/** @file Starts the HTTP server and hands each request to its route. */
import { once } from 'node:events';
import { createServer } from 'node:http';
import { networkInterfaces as systemInterfaces } from 'node:os';

import { TURN_DURATIONS } from '../game/turn-actions.js';
import { listPlayerLinks } from '../network.js';
import { handleHostAction, handlePlayerAction } from './action-routes.js';
import { handleEvents } from './event-routes.js';
import { sendJson } from './http.js';
import { LiveGame } from './live-game.js';
import { handleNetwork, handleQrCode } from './network-routes.js';
import { sendStaticFile } from './static-files.js';

/** Route handlers by method and path; all take (request, response, game, url, links). */
const ROUTES = new Map([
  ['GET /api/events', handleEvents],
  ['GET /api/network', handleNetwork],
  ['GET /api/qr.svg', handleQrCode],
  ['POST /api/actions', handlePlayerAction],
  ['POST /api/host/actions', handleHostAction],
]);

/**
 * @typedef {Object} ServerOptions
 * @property {number} port - 0 picks a free one, for tests.
 * @property {import('../game/game.js').Deck | null} deck - Without one, people can join and
 *   form Teams, but the category roll is refused.
 * @property {import('../game/turn-actions.js').TurnDurations} [turnDurations] - Shorter in
 *   tests.
 * @property {string | null} [saveFile] - Where the game is saved after every accepted action,
 *   and read from now. Without one, it is lost when the server stops.
 * @property {typeof systemInterfaces} [networkInterfaces] - Read on every request, because the
 *   notebook may change networks; made up in tests.
 */

/**
 * @param {ServerOptions} options
 * @returns {Promise<{
 *   port: number,
 *   links: () => import('../network.js').PlayerLink[],
 *   close: () => Promise<void>,
 * }>}
 * @throws {Error} With code `EADDRINUSE` when the port is taken.
 */
export async function startServer({
  port,
  deck,
  turnDurations = TURN_DURATIONS,
  saveFile = null,
  networkInterfaces = systemInterfaces,
}) {
  const game = new LiveGame({ deck, turnDurations }, saveFile);
  const links = () => listPlayerLinks(networkInterfaces(), server.address().port);
  const server = createServer((request, response) => {
    handleRequest(request, response, game, links).catch((error) => {
      console.error(error);
      if (response.headersSent) response.destroy();
      else sendJson(response, 500, { accepted: false });
    });
  });

  server.listen(port);
  await once(server, 'listening');
  return {
    port: server.address().port,
    links,
    async close() {
      game.close();
      server.close();
      // Event streams never end by themselves.
      server.closeAllConnections();
      await once(server, 'close');
    },
  };
}

async function handleRequest(request, response, game, links) {
  const url = URL.parse(request.url, 'http://localhost');
  const route = url && ROUTES.get(`${request.method} ${url.pathname}`);
  if (route) return route(request, response, game, url, links);
  if (url && request.method === 'GET' && (await sendStaticFile(url.pathname, response))) return;
  sendJson(response, 404, {});
}
