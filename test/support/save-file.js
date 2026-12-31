/** @file A place to save the game that goes away when the test ends. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** @param {import('node:test').TestContext} t @returns {string} A path with no file yet. */
export function tempSaveFile(t) {
  const directory = mkdtempSync(join(tmpdir(), 'imagem-e-acao-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return join(directory, 'partida.json');
}
