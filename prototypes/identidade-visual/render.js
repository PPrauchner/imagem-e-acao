/**
 * @file Makes the images of the figures and of the 3D scenes from the models of
 * `prototypes/figuras/`. Opens Edge with no window, where `render-page.js` draws each image and
 * sends it back. Run: node render.js
 */
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const EDGE = process.env.EDGE ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const MODELS = join(import.meta.dirname, '../figuras');
const IMAGES = join(import.meta.dirname, 'figures');
const CONTENT_TYPES = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png' };
const LONGEST_RUN = 50_000;

const PAGE = '<!doctype html><script type="module" src="render-page.js"></script>';

const profile = await mkdtemp(join(tmpdir(), 'figures-'));
let count = 0;
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (request.method === 'POST') {
    const body = Buffer.concat(await request.toArray());
    response.end();
    if (pathname === '/done') return finish(`${count} arquivos em ${IMAGES}`);
    await writeFile(join(IMAGES, pathname), body);
    count += 1;
    return;
  }
  if (pathname === '/') return response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  const folder = pathname === '/render-page.js' ? import.meta.dirname : MODELS;
  const content = await readFile(join(folder, pathname)).catch(() => null);
  if (!content) return response.writeHead(404).end();
  response.writeHead(200, { 'content-type': CONTENT_TYPES[extname(pathname)] }).end(content);
}).listen(0, '127.0.0.1', () => {
  browser = spawn(EDGE, ['--headless=new', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`]);
});
let browser;
const timer = setTimeout(() => finish(`Parou no tempo limite, com ${count} arquivos`, 1), LONGEST_RUN);

async function finish(message, code = 0) {
  clearTimeout(timer);
  console.log(message);
  const closed = new Promise((done) => browser.once('exit', done));
  browser.kill();
  await closed;
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
  process.exit(code);
}
