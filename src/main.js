/** @file `npm start`: runs the Worker on the notebook, open to the local network. */
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { connect } from 'node:net';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';

import { createDeck } from './deck.js';
import { listPlayerLinks } from './network.js';
import { openBrowser } from './open-browser.js';

/** Fixed: browsers keep the Player's identity per address, so a new port loses everyone. */
const PORT = 4747;

const WRANGLER_CONFIG = join(import.meta.dirname, '..', 'wrangler.jsonc');

// The Worker would refuse them too, but not in words for who edits the file.
try {
  createDeck(readFileSync(new URL('../cartas.md', import.meta.url), 'utf8'));
} catch (error) {
  giveUp(`O jogo não pode abrir. ${error.message}`);
}
const startWorker = await loadWrangler();
// The local runtime may share the port with another program, without an error.
if (await isPortTaken()) {
  giveUp(`A porta ${PORT} já está em uso. O jogo já está aberto em outra janela?`);
}

const links = listPlayerLinks(networkInterfaces(), PORT);
const lanAddress = links.length > 0 && new URL(links[0].url).hostname;
const worker = await startWorker({
  config: WRANGLER_CONFIG,
  bindings: lanAddress ? { LAN_ADDRESS: { type: 'plain_text', value: lanAddress } } : {},
  dev: { server: { hostname: '0.0.0.0', port: PORT }, inspector: false, logLevel: 'warn' },
});
await worker.ready;

const home = `http://localhost:${PORT}/`;
console.log(`Neste computador: ${home}`);
if (links.length === 0) {
  console.log('Sem rede: os celulares não vão entrar. Conecte o notebook ao Wi-Fi e abra o jogo de novo.');
} else {
  console.log('No celular, no mesmo Wi-Fi, leia o QR code da Sala ou abra:');
  for (const { network, url } of links) console.log(`  ${url}  (${network})`);
}
console.log('Para fechar o jogo, aperte Ctrl+C.');
openBrowser(home);

async function loadWrangler() {
  try {
    return (await import('wrangler')).unstable_startWorker;
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    return giveUp('O jogo não pode abrir. Rode `npm install` antes do `npm start`.');
  }
}

/** @returns {Promise<boolean>} Whether someone answers at the port. */
async function isPortTaken() {
  const socket = connect(PORT, 'localhost');
  try {
    await once(socket, 'connect');
    return true;
  } catch {
    return false;
  } finally {
    socket.destroy();
  }
}

/** @param {string} message - For the person at the terminal. */
function giveUp(message) {
  console.error(message);
  process.exit(1);
}
