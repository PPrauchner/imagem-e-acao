/** @file Finds the Rooms this browser can go back to. */
import { askGame } from '../common/outage.js';
import { forgetRoom, listSavedRooms } from '../common/saved-rooms.js';

/**
 * @typedef {Object} OpenRoom
 * @property {string} code
 * @property {boolean} player - Whether this browser has a place as a Player in it.
 * @property {boolean} host - Whether this browser controls it.
 */

/**
 * Asks each Room what this browser still is in it, and forgets those where it is nothing: the
 * Room is over, its code may already belong to another group, or the place was lost.
 *
 * @returns {Promise<OpenRoom[]>}
 */
export async function findOpenRooms() {
  const rooms = await Promise.all(listSavedRooms().map(askRoom));
  for (const { code, player, host } of rooms) {
    if (!player && !host) forgetRoom(code);
  }
  return rooms.filter(({ player, host }) => player || host);
}

/** @param {import('../common/saved-rooms.js').SavedRoom} saved @returns {Promise<OpenRoom>} */
async function askRoom({ code, token, hostKey }) {
  const headers = {
    ...(token && { 'x-player-token': token }),
    ...(hostKey && { 'x-host-key': hostKey }),
  };
  const options = { headers, cache: 'no-store' };
  const { value, failure } = await askGame(`/api/rooms/${code}/identity`, options);
  // Without an answer, the Room may well be open.
  if (failure) return { code, player: token !== null, host: hostKey !== null };
  return { code, player: value.player, host: value.host };
}
