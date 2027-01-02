/** @file Which Room the page is in. */

const ROOM_PAGE = /^\/(?:sala|tela)\/([^/]+)/;

/** @returns {string | null} The code in the address; null outside the pages of a Room. */
export function roomCode() {
  return ROOM_PAGE.exec(location.pathname)?.[1].toUpperCase() ?? null;
}

/** @param {string} path - After `/api`. @returns {string} Its address for the Room of this page. */
export function apiPath(path) {
  return `/api/rooms/${roomCode()}${path}`;
}
