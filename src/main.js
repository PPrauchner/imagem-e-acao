/** @file `npm start`: opens the game on the local network and the shared screen. */
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';

import { loadDeck } from './deck.js';
import { openBrowser } from './open-browser.js';
import { startServer } from './server/server.js';

/** Fixed: browsers keep the Player's identity per address, so a new port loses everyone. */
const PORT = 4747;

/** At the root of the project, out of version control. */
const SAVE_FILE = join(import.meta.dirname, '..', 'partida.json');

/** @type {import('./game/game.js').Deck} */
let deck;
try {
  deck = loadDeck(new URL('../cartas.md', import.meta.url));
} catch (error) {
  console.error(`O jogo não pode abrir. ${error.message}`);
  process.exit(1);
}

try {
  await startServer({ port: PORT, deck, saveFile: SAVE_FILE });
} catch (error) {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`A porta ${PORT} já está em uso. O jogo já está aberto em outra janela?`);
  process.exit(1);
}

const sharedScreen = `http://localhost:${PORT}/tela`;
console.log(`Tela compartilhada: ${sharedScreen}`);
console.log('No celular, no mesmo Wi-Fi, abra:');
for (const [network, addresses] of Object.entries(networkInterfaces())) {
  for (const { family, internal, address } of addresses) {
    if (family === 'IPv4' && !internal) console.log(`  http://${address}:${PORT}  (${network})`);
  }
}
console.log('Para fechar o jogo, aperte Ctrl+C.');
openBrowser(sharedScreen);
