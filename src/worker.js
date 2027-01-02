/** @file The server of the Rooms: hands each request to its Room. The pages are static files. */
import { qrSvg } from './qrcode.js';
import { refuseAction, refuseConnection } from './server/missing-room.js';
import { drawRoomCode, isRoomCode } from './server/room-code.js';

export { Room } from './server/room.js';

/** Header where a phone proves which Player it is. */
const TOKEN_HEADER = 'x-player-token';

/** Header where a browser proves that it created the Room. */
const HOST_KEY_HEADER = 'x-host-key';

/** Impossible to guess, and short enough for a QR code along with the address. */
const HOST_KEY_BYTES = 16;

/** Far above any action. */
const MAX_BODY_LENGTH = 10_000;

const ROOM_ROUTE = /^(\w+) \/api\/rooms\/([^/]+)\/(.+)$/;

/** Handlers by method and what comes after the code; all take (request, room, code). */
const ROOM_ROUTES = new Map([
  ['GET connection', handleConnection],
  ['GET identity', handleIdentity],
  ['GET qr.svg', handleQrCode],
  ['POST actions', handlePlayerAction],
  ['POST host/actions', handleHostAction],
  ['GET host/phone-qr.svg', handleKeyQrCode('sala')],
  ['GET host/screen-qr.svg', handleKeyQrCode('tela')],
]);

/** @typedef {DurableObjectStub<import('./server/room.js').Room> | null} RoomStub */

export default {
  /**
   * @param {Request} request
   * @param {{ROOMS: DurableObjectNamespace<import('./server/room.js').Room>}} env
   * @returns {Promise<Response>}
   */
  async fetch(request, { ROOMS }) {
    const route = `${request.method} ${new URL(request.url).pathname}`;
    if (route === 'POST /api/rooms') return createRoom(ROOMS);

    const [, method, code, resource] = ROOM_ROUTE.exec(route) ?? [];
    const handle = ROOM_ROUTES.get(`${method} ${resource}`);
    if (!handle) return new Response('Não encontrado', { status: 404 });
    return handle(request, isRoomCode(code) ? ROOMS.getByName(code) : null, code);
  },
};

/** `POST /api/rooms`: `{code, hostKey}` of a new Room. Nobody else is told the key. */
async function createRoom(ROOMS) {
  const hostKey = crypto.getRandomValues(new Uint8Array(HOST_KEY_BYTES)).toHex();
  let code;
  do code = drawRoomCode();
  while (!(await ROOMS.getByName(code).create(hostKey)));
  return Response.json({ code, hostKey }, { status: 201 });
}

/**
 * `GET /api/rooms/:code/connection?token=...`: a WebSocket that only the server sends views
 * through, starting with the current one. The page sends `ping` and hears `pong`.
 *
 * @param {Request} request
 * @param {RoomStub} room - Null when no Room could have that code.
 */
function handleConnection(request, room) {
  if (request.headers.get('upgrade') !== 'websocket') {
    return new Response('Esperava um WebSocket', { status: 426 });
  }
  return room ? room.fetch(request) : refuseConnection();
}

/**
 * `GET /api/rooms/:code/identity`: `{player, host}`, whether the token is of a Player of the
 * Room and whether the key is its own. This is how the home page knows where to go back to.
 */
async function handleIdentity({ headers }, room) {
  const identity = await room?.identify(headers.get(TOKEN_HEADER), headers.get(HOST_KEY_HEADER));
  if (identity) return Response.json(identity);
  const { status, body } = refuseAction();
  return Response.json(body, { status });
}

/**
 * `GET /api/rooms/:code/qr.svg`: the QR code of the link that enters the Room.
 *
 * @param {Request} request
 * @param {RoomStub} _room
 * @param {string} code
 */
function handleQrCode({ url }, _room, code) {
  return sendQrCode(new URL(`/sala/${code}`, url).href);
}

/**
 * `GET /api/rooms/:code/host/phone-qr.svg` and `.../host/screen-qr.svg`: the QR code that takes
 * the key to the phone of the Host, or from it to another device. Only for who already has it.
 *
 * @param {'sala' | 'tela'} page - Where the link leads to.
 * @returns {(request: Request, room: RoomStub, code: string) => Promise<Response>}
 */
function handleKeyQrCode(page) {
  return async (request, room, code) => {
    const hostKey = request.headers.get(HOST_KEY_HEADER);
    const refusal = room ? await room.refuseHostKey(hostKey) : refuseAction();
    if (refusal) return Response.json(refusal.body, { status: refusal.status });
    // After the `#`, which the browser does not send to the server.
    const link = new URL(`/${page}/${code}#${hostKey}`, request.url).href;
    return sendQrCode(link, { 'cache-control': 'no-store' });
  };
}

/** @param {string} link @param {Record<string, string>} [headers] @returns {Response} */
function sendQrCode(link, headers) {
  return new Response(qrSvg(link), { headers: { 'content-type': 'image/svg+xml', ...headers } });
}

/**
 * `POST /api/rooms/:code/actions`: actions sent by phones. Answers
 * `{accepted, reason?, message?}`, plus the `token` the phone must keep when it joins or says
 * "Sou eu".
 */
function handlePlayerAction(request, room) {
  return handleAction(request, room, (action) =>
    room.actAsPlayer(action, request.headers.get(TOKEN_HEADER)),
  );
}

/** `POST /api/rooms/:code/host/actions`: actions sent with the key of the Host. */
function handleHostAction(request, room) {
  return handleAction(request, room, (action) =>
    room.actAsHost(action, request.headers.get(HOST_KEY_HEADER)),
  );
}

async function handleAction(request, room, act) {
  const action = await readJsonObject(request);
  if (!action) return Response.json({ accepted: false, reason: 'invalid' }, { status: 400 });
  const { status, body } = room ? await act(action) : refuseAction();
  return Response.json(body, { status });
}

/** @returns {Promise<Record<string, unknown> | null>} Null when the body is anything else. */
async function readJsonObject(request) {
  const text = await request.text();
  if (text.length > MAX_BODY_LENGTH) return null;
  try {
    const body = JSON.parse(text);
    return typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}
