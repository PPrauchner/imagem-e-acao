/** @file Which Room the page is in. */

const ROOM_PAGE = /^\/(?:sala|tela)\/([^/]+)/;

/**
 * @returns {string | null} The code in the address; null on the server of the local network,
 *   which has a single game.
 */
export function roomCode() {
  return ROOM_PAGE.exec(location.pathname)?.[1].toUpperCase() ?? null;
}

/** @param {string} path - After `/api`. @returns {string} Its address for the game of this page. */
export function apiPath(path) {
  const code = roomCode();
  return code === null ? `/api${path}` : `/api/rooms/${code}${path}`;
}
