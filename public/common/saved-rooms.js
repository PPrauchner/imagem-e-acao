/** @file What this browser keeps about the Rooms it has been in, each under its own code. */

/** Before the code, in the key of the token that proves which Player this browser is. */
export const TOKEN_PREFIX = 'player-token:';

/** Before the code, in the key of what proves that this browser controls the Room. */
export const HOST_KEY_PREFIX = 'host-key:';

/**
 * @typedef {Object} SavedRoom
 * @property {string} code
 * @property {string | null} token
 * @property {string | null} hostKey
 */

/** @returns {SavedRoom[]} In the order of the codes. */
export function listSavedRooms() {
  const codes = Object.keys(localStorage).flatMap((key) => {
    const prefix = [TOKEN_PREFIX, HOST_KEY_PREFIX].find((known) => key.startsWith(known));
    return prefix ? [key.slice(prefix.length)] : [];
  });
  return [...new Set(codes)].sort().map((code) => ({
    code,
    token: localStorage.getItem(TOKEN_PREFIX + code),
    hostKey: localStorage.getItem(HOST_KEY_PREFIX + code),
  }));
}

/** @param {string} code */
export function forgetRoom(code) {
  localStorage.removeItem(TOKEN_PREFIX + code);
  localStorage.removeItem(HOST_KEY_PREFIX + code);
}
