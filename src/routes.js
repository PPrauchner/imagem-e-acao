/**
 * @file Rotas HTTP: pages and their files, the event stream and the actions.
 */

import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { qrSvg } from './qrcode.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const MAX_BODY_BYTES = 10_000;

const HOST_ACTIONS = new Set(['end', 'restart', 'resume', 'remove', 'drawTeams', 'setPhysicalDice', 'start', 'hostMarkCorrect', 'hostMarkWrong',
  'swapPerformer', 'skipTurn', 'markAbsent', 'markPresent']);
/** Actions only the server itself takes, never accepted from a page. */
const SERVER_ACTIONS = new Set(['timeUp']);
const NAMED_ACTIONS = new Set(['join', 'rename']);
const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const LOCAL_NAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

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
 * @property {(action: Record<string, unknown>) => boolean} dispatch
 *   Applies an action; tells whether it changed the state.
 * @property {() => string} newId - Issues a new Jogador identifier.
 * @property {(name: unknown, exceptId: string | null) => boolean} nameInUse - Tells whether
 *   a Jogador other than `exceptId` already uses the name.
 * @property {() => import('./network.js').PlayerLink[]} links - Links of the page of
 *   the Jogador, one per network address, the preferred first.
 */

/**
 * Creates the request handler.
 *
 * @param {RouteContext} context - Event hub, actions and identifiers.
 * @returns {(request: IncomingMessage, response: ServerResponse) => Promise<void>} The handler.
 */
export function createRoutes(context) {
  return async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    try {
      if (request.method === 'GET' && url.pathname === '/events') {
        context.hub.open(response, url.searchParams.get('playerId'));
      } else if (request.method === 'POST' && url.pathname === '/actions') {
        await handleAction(request, response, context);
      } else if (request.method === 'GET' && url.pathname === '/network') {
        respond(response, 200, { links: context.links() });
      } else if (request.method === 'GET' && url.pathname === '/qr.svg') {
        serveQr(response, url.searchParams.get('url'), context);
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
 * Receives an action. A control of the Anfitrião is refused unless it comes
 * from the game page on this machine. A `join` gets a new identifier unless
 * the phone already has one, and "Sou eu" (`claim`) always a new one, so a phone
 * can never pick the identifier it takes over; any other action keeps the
 * `playerId` the phone sent. A refused `join` or `rename` tells whether the
 * name is in use, so the phone can warn and offer "Sou eu".
 *
 * @param {IncomingMessage} request - The POST request.
 * @param {ServerResponse} response - Answered with `{ accepted, playerId?, nameInUse? }`.
 * @param {RouteContext} context - Actions and identifiers.
 * @returns {Promise<void>}
 */
async function handleAction(request, response, context) {
  const action = JSON.parse(await readBody(request));
  if (SERVER_ACTIONS.has(action.type) || (HOST_ACTIONS.has(action.type) && !isFromHostPage(request))) {
    respond(response, 403, { accepted: false });
    return;
  }
  if ((action.type === 'join' && !action.playerId) || action.type === 'claim') action.playerId = context.newId();
  const accepted = context.dispatch(action);
  const answer = { accepted };
  if (action.type === 'join' || action.type === 'claim') answer.playerId = action.playerId;
  if (!accepted && NAMED_ACTIONS.has(action.type)) answer.nameInUse = context.nameInUse(action.name, action.playerId ?? null);
  respond(response, 200, answer);
}

/**
 * Tells whether a request comes from the game page open on this machine: a
 * local connection whose `Origin` is this very server reached by a local name.
 * Checking the name too keeps out a foreign page that points its own name at
 * this machine.
 *
 * @param {IncomingMessage} request - The request.
 * @returns {boolean} Whether the controls of the Anfitrião may be used.
 */
function isFromHostPage(request) {
  const origin = request.headers.origin;
  if (!LOOPBACK_ADDRESSES.has(request.socket.remoteAddress) || !origin) return false;
  if (origin !== `http://${request.headers.host}`) return false;
  return LOCAL_NAMES.has(new URL(origin).hostname);
}

/**
 * Draws the QR code of a link of the Jogador. Only links of this server are
 * drawn, so the shared screen never shows a code pointing elsewhere.
 *
 * @param {ServerResponse} response - Answered with the SVG, or 404.
 * @param {string | null} link - The link asked for.
 * @param {RouteContext} context - Knows the links.
 */
function serveQr(response, link, context) {
  if (!context.links().some(({ url }) => url === link)) {
    respond(response, 404, { error: 'not a link of this server' });
    return;
  }
  response.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(qrSvg(link));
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
