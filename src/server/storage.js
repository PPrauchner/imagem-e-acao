/** @file Keeps the state of the game on disk, so that it survives a restart of the server. */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

import { createInitialState } from '../game/state.js';

/**
 * @typedef {Object} Saved
 * @property {import('../game/state.js').GameState | null} state - Null when there is none.
 * @property {string | null} notice - Text for the Host when the file was unreadable.
 */

/**
 * Writes a temporary file and renames it over the real one, so that a crash in the middle
 * never leaves half a state.
 *
 * @param {string} filePath
 * @param {import('../game/state.js').GameState} state
 */
export function saveState(filePath, state) {
  const temporary = `${filePath}.tmp`;
  writeFileSync(temporary, JSON.stringify(state));
  renameSync(temporary, filePath);
}

/**
 * An unreadable file is kept under another name, so that nothing is lost.
 *
 * @param {string} filePath
 * @returns {Saved}
 */
export function loadSaved(filePath) {
  if (!existsSync(filePath)) return { state: null, notice: null };
  const state = parseState(readFileSync(filePath, 'utf8'));
  if (state) return { state, notice: null };

  const kept = `${filePath}.ilegivel-${Date.now()}`;
  renameSync(filePath, kept);
  return {
    state: null,
    notice:
      `A Partida salva estava ilegível e foi guardada como ${basename(kept)}. ` +
      'O jogo começou do zero.',
  };
}

function parseState(text) {
  try {
    const state = JSON.parse(text);
    return hasShapeOf(createInitialState(), state) ? state : null;
  } catch {
    return null;
  }
}

/**
 * Whether the value has every field of the model. A state saved by a version without one of
 * them would only break the game later.
 */
function hasShapeOf(model, value) {
  if (model === null) return value !== undefined;
  if (value === null || typeof value !== typeof model) return false;
  if (Array.isArray(value) !== Array.isArray(model)) return false;
  if (typeof model !== 'object') return true;
  return Object.entries(model).every(([key, field]) => hasShapeOf(field, value[key]));
}
