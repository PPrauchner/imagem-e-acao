/** @file Keeps in this phone the token that proves which Player it is. */

const STORAGE_KEY = 'player-token';

/** @returns {string | null} Null when this phone has never joined. */
export function loadToken() {
  return localStorage.getItem(STORAGE_KEY);
}

/** @param {string} token */
export function saveToken(token) {
  localStorage.setItem(STORAGE_KEY, token);
}
