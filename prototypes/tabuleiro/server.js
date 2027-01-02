/** @file Local file server of the prototype: browsers do not load modules straight from the disk. */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const PORT = 4750;
/** The models, the letters and the colors are in the other prototypes. */
const ROOT = join(import.meta.dirname, '..');
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/') return response.writeHead(302, { location: '/tabuleiro/' }).end();
  const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const contentType = CONTENT_TYPES[extname(file)];
  const content = contentType && (await readFile(join(ROOT, file)).catch(() => null));
  if (!content) return response.writeHead(404).end();

  response.writeHead(200, {
    'content-type': contentType,
    'cache-control': 'no-cache',
    // Makes the browser refuse anything from the internet, as in the game.
    'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'",
  });
  response.end(content);
}).listen(PORT, '127.0.0.1', () => console.log(`Protótipo do Tabuleiro: http://localhost:${PORT}`));
