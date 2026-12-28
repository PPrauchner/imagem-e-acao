/**
 * @file Brings a running server to a started Partida, as the pages would.
 */

import { connect, send, sendAsHost } from './client.js';

/**
 * Reads views until one satisfies the predicate.
 *
 * @param {import('./client.js').SimulatedConnection} connection - The open connection.
 * @param {(view: Record<string, any>) => boolean} predicate - What the view awaited looks like.
 * @returns {Promise<Record<string, any>>} The first view that satisfies it.
 */
export async function until(connection, predicate) {
  for (;;) {
    const view = await connection.next();
    if (predicate(view)) return view;
  }
}

/**
 * Lets Ana, Bia, Caio and Davi join, draws the Equipes and starts the Partida.
 *
 * @param {string} baseUrl - Server address.
 * @returns {Promise<{ screen: import('./client.js').SimulatedConnection, ids: string[],
 *   view: Record<string, any> }>} The shared screen, the Jogadores' identifiers and the
 *   view of the started Partida, with every earlier view already read.
 */
export async function startedMatch(baseUrl) {
  const screen = await connect(baseUrl);
  let view = await screen.next();
  const ids = [];
  for (const name of ['Ana', 'Bia', 'Caio', 'Davi']) {
    ids.push((await send(baseUrl, { type: 'join', name, ...view.stamp })).playerId);
    view = await screen.next();
  }
  await sendAsHost(baseUrl, { type: 'drawTeams', ...view.stamp });
  view = await screen.next();
  await sendAsHost(baseUrl, { type: 'start', ...view.stamp });
  view = await screen.next();
  return { screen, ids, view };
}
