/**
 * @file Servidor: holds the only true state, applies the actions it receives
 * through the Jogo and sends every connection its own view.
 */

import { createServer } from 'node:http';
import { networkInterfaces as systemInterfaces } from 'node:os';
import { randomUUID } from 'node:crypto';
import { createState, applyAction, isNameInUse } from './game.js';
import { viewFor } from './view.js';
import { createEventHub } from './events.js';
import { createRoutes } from './routes.js';
import { loadSaved, saveState } from './storage.js';
import { playerLinks } from './network.js';

/**
 * @typedef {Object} ServerOptions
 * @property {number} [port] - Port to listen on; `0` picks a free one (tests).
 * @property {string} [host] - Interface to listen on; all of them by default.
 * @property {import('./game.js').GameState} [state] - Initial state; a new Partida by default.
 *   A Partida saved in `saveFile` takes its place, pending the Anfitrião's choice.
 * @property {string} [saveFile] - Where the state is saved after every accepted
 *   action; nothing is saved without it (tests).
 * @property {() => string} [newId] - Issues Jogador identifiers; random by default.
 * @property {() => number} [random] - Luck of the draws, like `Math.random` (the default).
 * @property {() => NodeJS.Dict<import('node:os').NetworkInterfaceInfo[]>} [networkInterfaces]
 *   Network addresses of this machine, read on every request; the system's by default.
 */

/**
 * @typedef {Object} RunningServer
 * @property {string} url - Address on this machine, e.g. `http://localhost:3000`.
 * @property {() => import('./network.js').PlayerLink[]} links - Links of the page of the
 *   Jogador, one per network address, Wi-Fi first.
 * @property {() => Promise<void>} close - Ends every connection and stops listening.
 */

/**
 * Starts the game server. Opening with a saved Partida, every action but the
 * Anfitrião's "Continuar" (`resume`) and "Começar do zero" (`restart`) waits
 * for that choice; meanwhile the phones already see their saved places.
 *
 * @param {ServerOptions} [options] - Port, initial state and identifier source.
 * @returns {Promise<RunningServer>} The running server.
 */
export async function startServer({
  port = 0, host, state = createState(), saveFile, newId = randomUUID, networkInterfaces = systemInterfaces,
  random = Math.random,
} = {}) {
  const saved = saveFile ? loadSaved(saveFile) : { state: null, notice: null };
  let current = saved.state ?? state;
  let resumeChoice = saved.state !== null;
  const { notice } = saved;
  const hub = createEventHub((playerId) => viewFor(current, playerId, { resumeChoice, notice }));

  const announce = () => {
    resumeChoice = false;
    hub.broadcast();
    return true;
  };
  const dispatch = (action) => {
    if (action.type === 'resume') return resumeChoice && announce();
    if (resumeChoice && action.type !== 'restart') return false;
    const next = applyAction(current, action, { random });
    if (next === current) return false;
    current = next;
    if (saveFile) saveState(saveFile, current);
    return announce();
  };
  const links = () => playerLinks(networkInterfaces(), server.address().port);
  const server = createServer(createRoutes({
    hub, dispatch, newId, links, nameInUse: (name, exceptId) => isNameInUse(current, name, exceptId),
  }));
  await new Promise((resolve) => server.listen(port, host, resolve));
  return {
    url: `http://localhost:${server.address().port}`,
    links,
    close: () => {
      hub.closeAll();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
