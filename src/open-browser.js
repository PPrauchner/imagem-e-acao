/** @file Opens an address in the computer's default browser. */
import { spawn } from 'node:child_process';

const OPENERS = {
  win32: ['rundll32', 'url.dll,FileProtocolHandler'],
  darwin: ['open'],
};

/** @param {string} url */
export function openBrowser(url) {
  const [command, ...args] = OPENERS[process.platform] ?? ['xdg-open'];
  const opener = spawn(command, [...args, url], { stdio: 'ignore', detached: true });
  opener.on('error', () => console.error('Abra a tela compartilhada pelo endereço acima.'));
  opener.unref();
}
