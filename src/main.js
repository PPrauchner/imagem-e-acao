/**
 * @file `npm start`: starts the server on the fixed port and opens the shared
 * screen on this machine. The port is fixed because each phone keeps its
 * identifier per address; changing it would disconnect everybody.
 */

import { spawn } from 'node:child_process';
import { startServer } from './server.js';

const PORT = 3000;

const server = await startServer({ port: PORT });
console.log(`Tela compartilhada: ${server.url}`);
console.log(`Jogadores: http://<endereço do Wi-Fi>:${PORT}/jogador`);

const opener = { win32: ['cmd', ['/c', 'start', '', server.url]], darwin: ['open', [server.url]] }[process.platform]
  ?? ['xdg-open', [server.url]];
spawn(opener[0], opener[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
