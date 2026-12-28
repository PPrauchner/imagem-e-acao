/** @file Serves the pages and their files, all local. */
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const PUBLIC_DIRECTORY = join(import.meta.dirname, '..', '..', 'public');

/** Short addresses: phones type the first one by hand. */
const PAGES = new Map([
  ['/', '/player/index.html'],
  ['/tela', '/shared/index.html'],
]);

const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);

/**
 * @param {string} pathname - Path already normalized by `URL`, so it has no `..` left. It
 *   is deliberately not decoded: an encoded separator stays part of a file name.
 * @param {import('node:http').ServerResponse} response
 * @returns {Promise<boolean>} False when there is no such file.
 */
export async function sendStaticFile(pathname, response) {
  const file = PAGES.get(pathname) ?? pathname;
  const contentType = CONTENT_TYPES.get(extname(file));
  if (!contentType) return false;

  let content;
  try {
    content = await readFile(join(PUBLIC_DIRECTORY, file));
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
  response.writeHead(200, {
    'content-type': contentType,
    // A phone must not keep an old page after the game is updated.
    'cache-control': 'no-store',
    // Makes the browser refuse anything from the internet: the game is played without it.
    'content-security-policy': "default-src 'self'",
  });
  response.end(content);
  return true;
}
