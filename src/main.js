/**
 * @file `npm start`: starts the server on the fixed port and opens the shared
 * screen on this machine. The port is fixed because each phone keeps its
 * identifier per address; changing it would disconnect everybody. The Partida
 * is saved in `partida.json`, at the root, so it survives a restart. The Cartas
 * come from `cartas.md`, read only now: a missing or empty Categoria stops the
 * opening, saying which.
 */

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.js';
import { loadCards } from './deck.js';

const PORT = 3000;
const SAVE_FILE = fileURLToPath(new URL('../partida.json', import.meta.url));
const CARDS_FILE = fileURLToPath(new URL('../cartas.md', import.meta.url));

let cards;
try {
  cards = loadCards(CARDS_FILE);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const server = await startServer({ port: PORT, saveFile: SAVE_FILE, cards });
console.log(`Tela compartilhada: ${server.url}`);
for (const link of server.links()) console.log(`Jogadores (${link.name}): ${link.url}`);

const opener = { win32: ['cmd', ['/c', 'start', '', server.url]], darwin: ['open', [server.url]] }[process.platform]
  ?? ['xdg-open', [server.url]];
spawn(opener[0], opener[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
