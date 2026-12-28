/**
 * @file Servidor: holds the only true state, applies the actions it receives
 * through the Jogo and sends every connection its own view.
 */

import { createServer } from 'node:http';
import { networkInterfaces as systemInterfaces } from 'node:os';
import { randomUUID } from 'node:crypto';
import {
  createState, applyAction, isNameInUse, stampOf, recoverAfterRestart, TURN_DURATIONS,
} from './game.js';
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
 * @property {() => number} [random] - Luck of the draws and dice, like `Math.random` (the default).
 * @property {Record<string, string[]> | null} [cards] - The Baralho; without it no Carta is dealt.
 * @property {import('./game.js').Durations} [durations] - Full time of a Carta; short in tests.
 * @property {() => number} [now] - The clock, `Date.now` by default.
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
 * Starts the game server. A saved Partida whose time was running comes back to
 * the Carta dealt, with full time. Opening with a saved Partida, every action but the
 * Anfitrião's "Continuar" (`resume`) and "Começar do zero" (`restart`) waits
 * for that choice; meanwhile the phones already see their saved places.
 *
 * @param {ServerOptions} [options] - Port, initial state and identifier source.
 * @returns {Promise<RunningServer>} The running server.
 */
export async function startServer({
  port = 0, host, state = createState(), saveFile, newId = randomUUID, networkInterfaces = systemInterfaces,
  random = Math.random, cards = null, durations = TURN_DURATIONS, now = Date.now,
} = {}) {
  const saved = saveFile ? loadSaved(saveFile) : { state: null, notice: null };
  let current = saved.state ? recoverAfterRestart(saved.state) : state;
  let resumeChoice = saved.state !== null;
  const { notice } = saved;
  const hub = createEventHub((playerId) => viewFor(current, playerId, { resumeChoice, notice, now: now() }));
  let timer = null;

  // The end of the time is the server's to decide: one timer, armed while the time runs.
  const armTimer = () => {
    clearTimeout(timer);
    if (current.turn.phase !== 'timerRunning') return;
    const stamp = stampOf(current);
    timer = setTimeout(() => dispatch({ type: 'timeUp', ...stamp }), Math.max(0, current.turn.endsAt - now()));
  };

  const announce = () => {
    resumeChoice = false;
    hub.broadcast();
    return true;
  };
  const dispatch = (action) => {
    if (action.type === 'resume') return resumeChoice && announce();
    if (resumeChoice && action.type !== 'restart') return false;
    const next = applyAction(current, action, { random, cards, durations, now: now() });
    if (next === current) return false;
    current = next;
    if (saveFile) saveState(saveFile, current);
    armTimer();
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
      clearTimeout(timer);
      hub.closeAll();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
