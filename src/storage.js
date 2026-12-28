/**
 * @file Gravação: keeps the state of the Partida on disk so it survives a
 * restart of the server.
 */

import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

/**
 * @typedef {import('./game.js').GameState} GameState
 */

/**
 * What was found on disk when opening.
 *
 * @typedef {Object} SavedMatch
 * @property {GameState | null} state - The saved state; `null` when there is none to continue.
 * @property {string | null} notice - Warning for the Anfitrião, when the file was unreadable.
 */

/**
 * Saves the whole state. Writes a temporary file and renames it over the real
 * one, so a crash mid-write never leaves a half-written Partida.
 *
 * @param {string} filePath - Where the Partida is kept.
 * @param {GameState} state - The state to save.
 */
export function saveState(filePath, state) {
  const temporary = `${filePath}.tmp`;
  writeFileSync(temporary, JSON.stringify(state));
  renameSync(temporary, filePath);
}

/**
 * Reads the saved Partida. An unreadable file is kept under another name, so
 * nothing is lost, and the game starts from scratch.
 *
 * @param {string} filePath - Where the Partida is kept.
 * @param {() => number} [now] - Clock, used to name the kept file.
 * @returns {SavedMatch} The saved state, or the notice of why there is none.
 */
export function loadSaved(filePath, now = Date.now) {
  if (!existsSync(filePath)) return { state: null, notice: null };
  const state = parse(readFileSync(filePath, 'utf8'));
  if (state) return { state, notice: null };
  const kept = `${filePath}.ilegivel-${now()}`;
  renameSync(filePath, kept);
  return {
    state: null,
    notice: `A Partida salva estava ilegível e foi guardada como ${basename(kept)}. O jogo começou do zero.`,
  };
}

/**
 * @param {string} text - Contents of the saved file.
 * @returns {GameState | null} The state, or `null` if it doesn't look like a Partida.
 */
function parse(text) {
  try {
    const state = JSON.parse(text);
    const looksLikeMatch = state?.match && state.turn && Array.isArray(state.players) && Array.isArray(state.teams);
    return looksLikeMatch ? state : null;
  } catch {
    return null;
  }
}
