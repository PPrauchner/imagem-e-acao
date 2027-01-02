/** @file Keeps in this browser the key that proves who created the Room. */
import { roomCode } from './room.js';
import { HOST_KEY_PREFIX } from './saved-rooms.js';

const storageKey = () => HOST_KEY_PREFIX + roomCode();

/**
 * Keeps the key that came in the address, after the `#`, and takes it off the address bar,
 * which is in everyone's sight.
 */
export function keepHostKey() {
  const key = location.hash.slice(1);
  if (key === '' || roomCode() === null) return;
  localStorage.setItem(storageKey(), key);
  history.replaceState(null, '', location.pathname);
}

/** @returns {string | null} Null when this browser does not have the key of this Room. */
export function loadHostKey() {
  return localStorage.getItem(storageKey());
}

/** @returns {string} The link that opens the shared screen, with the controls, in any device. */
export function sharedScreenLink() {
  return new URL(`/tela/${roomCode()}#${loadHostKey()}`, location.href).href;
}
