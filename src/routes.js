/**
 * @file Rotas HTTP: pages and their files, the event stream and the actions.
 */

import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const MAX_BODY_BYTES = 10_000;

const PAGES = { '/': 'shared.html', '/jogador': 'player.html' };
const STATIC_FILE = /^\/static\/([\w-]+\.(?:js|css))$/;
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

/**
 * @typedef {import('node:http').IncomingMessage} IncomingMessage
 * @typedef {import('node:http').ServerResponse} ServerResponse
 */

/**
 * What the routes need from the server.
 *
 * @typedef {Object} RouteContext
 * @property {import('./events.js').EventHub} hub
 * @property {() => import('./game.js').GameState} getState
 * @property {(action: Record<string, unknown>) => boolean} dispatch
 *   Applies an action; tells whether it changed the state.
 * @property {() => string} newId - Issues a new Jogador identifier.
 */

/**
 * Creates the request handler.
 *
 * @param {RouteContext} context - State access and event hub.
 * @returns {(request: IncomingMessage, response: ServerResponse) => Promise<void>} The handler.
 */
export function createRoutes(context) {
  return async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    try {
      if (request.method === 'GET' && url.pathname === '/events') {
        context.hub.open(response, url.searchParams.get('playerId'), context.getState());
      } else if (request.method === 'POST' && url.pathname === '/actions') {
        await handleAction(request, response, context);
      } else if (request.method === 'GET' && PAGES[url.pathname]) {
        await serveFile(response, PAGES[url.pathname]);
      } else if (request.method === 'GET' && STATIC_FILE.test(url.pathname)) {
        await serveFile(response, url.pathname.match(STATIC_FILE)[1]);
      } else {
        respond(response, 404, { error: 'not found' });
      }
    } catch (error) {
      respond(response, error instanceof SyntaxError ? 400 : 500, { error: error.message });
    }
  };
}

/**
 * Receives an action. A `join` gets a new identifier unless the phone already
 * has one; any other action keeps the `playerId` the phone sent.
 *
 * @param {IncomingMessage} request - The POST request.
 * @param {ServerResponse} response - Answered with `{ accepted, playerId? }`.
 * @param {RouteContext} context - State access.
 * @returns {Promise<void>}
 */
async function handleAction(request, response, context) {
  const action = JSON.parse(await readBody(request));
  if (action.type === 'join' && !action.playerId) action.playerId = context.newId();
  const accepted = context.dispatch(action);
  respond(response, 200, action.type === 'join' ? { accepted, playerId: action.playerId } : { accepted });
}

/**
 * @param {IncomingMessage} request - The request to read.
 * @returns {Promise<string>} The body as text.
 * @throws {SyntaxError} If the body is too large.
 */
async function readBody(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > MAX_BODY_BYTES) throw new SyntaxError('body too large');
  }
  return body;
}

/**
 * @param {ServerResponse} response - Where to answer.
 * @param {string} fileName - File inside `public/`.
 * @returns {Promise<void>}
 */
async function serveFile(response, fileName) {
  const content = await readFile(join(PUBLIC_DIR, fileName));
  response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(fileName)], 'Cache-Control': 'no-store' });
  response.end(content);
}

/**
 * @param {ServerResponse} response - Where to answer.
 * @param {number} status - HTTP status.
 * @param {Record<string, unknown>} body - Sent as JSON.
 */
function respond(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}
