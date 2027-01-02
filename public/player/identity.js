/** @file Keeps in this phone the token that proves which Player it is in each Room. */
import { roomCode } from '../common/room.js';
import { TOKEN_PREFIX } from '../common/saved-rooms.js';

function storageKey() {
  const code = roomCode();
  return code === null ? 'player-token' : TOKEN_PREFIX + code;
}

/** @returns {string | null} Null when this phone has never joined this Room. */
export function loadToken() {
  return localStorage.getItem(storageKey());
}

/** @param {string} token */
export function saveToken(token) {
  localStorage.setItem(storageKey(), token);
}
