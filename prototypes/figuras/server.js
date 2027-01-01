/** @file Local file server of the test: browsers do not load modules straight from the disk. */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const PORT = 4749;
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = pathname === '/' ? '/index.html' : pathname;
  const contentType = CONTENT_TYPES[extname(file)];
  const content = contentType && (await readFile(join(import.meta.dirname, file)).catch(() => null));
  if (!content) return response.writeHead(404).end();

  response.writeHead(200, {
    'content-type': contentType,
    // Compressed, as the game will be when published.
    'content-encoding': 'gzip',
    'cache-control': 'no-cache',
    // Makes the browser refuse anything from the internet, as in the game.
    'content-security-policy': "default-src 'self'",
  });
  response.end(gzipSync(content));
}).listen(PORT, '127.0.0.1', () => console.log(`Teste das figuras: http://localhost:${PORT}`));
