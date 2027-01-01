/**
 * @file Connection proof of issue #51: the smallest Room that shows whether the hosting of
 * ADR 0001 serves. It has no game rules and is discarded once the proof is done.
 */
import { DurableObject } from 'cloudflare:workers';

const ROOM_ROUTE = /^\/api\/rooms\/([A-Z]{4})\/(connection|alarm)$/;

const MAX_ALARM_SECONDS = 3_600;

/**
 * @typedef {Object} RoomState
 * @property {number} starts - Times the Room came to memory. When it goes up and the
 *   connection is still the same, the Room hibernated in between.
 * @property {string} startedAt - When the Room last came to memory.
 * @property {number} connections
 * @property {{id: string, since: string}} connection - The one that receives this state.
 * @property {{dueAt: string, firedAt: string | null} | null} alarm - The last one set.
 */

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const { kv } = ctx.storage;
    kv.put('starts', (kv.get('starts') ?? 0) + 1);
    this.startedAt = new Date().toISOString();
    // Answered by the platform, without waking the Room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    // Attached to the connection, and not in memory, to survive hibernation.
    server.serializeAttachment({
      id: crypto.randomUUID().slice(0, 8),
      since: new Date().toISOString(),
    });
    this.#sendStateToAll();
    return new Response(null, { status: 101, webSocket: client });
  }

  /** @param {number} seconds - From now. Replaces the alarm already set, if any. */
  async setAlarm(seconds) {
    const dueAt = Date.now() + seconds * 1_000;
    this.ctx.storage.kv.put('alarm', { dueAt: new Date(dueAt).toISOString(), firedAt: null });
    await this.ctx.storage.setAlarm(dueAt);
    this.#sendStateToAll();
  }

  alarm() {
    const { kv } = this.ctx.storage;
    kv.put('alarm', { ...kv.get('alarm'), firedAt: new Date().toISOString() });
    this.#sendStateToAll();
  }

  webSocketMessage(socket, message) {
    if (message === 'state') this.#sendState(socket);
  }

  webSocketClose() {
    this.#sendStateToAll();
  }

  /** Without the connections that are still closing. */
  #openConnections() {
    return this.ctx.getWebSockets().filter(({ readyState }) => readyState === WebSocket.OPEN);
  }

  #sendStateToAll() {
    for (const socket of this.#openConnections()) this.#sendState(socket);
  }

  #sendState(socket) {
    /** @type {RoomState} */
    const state = {
      starts: this.ctx.storage.kv.get('starts'),
      startedAt: this.startedAt,
      connections: this.#openConnections().length,
      connection: socket.deserializeAttachment(),
      alarm: this.ctx.storage.kv.get('alarm') ?? null,
    };
    socket.send(JSON.stringify(state));
  }
}

export default {
  async fetch(request, env) {
    const route = ROOM_ROUTE.exec(new URL(request.url).pathname);
    if (!route) return new Response('Não encontrado', { status: 404 });
    const [, code, resource] = route;
    const room = env.ROOMS.getByName(code);

    if (resource === 'connection') {
      if (request.headers.get('upgrade') !== 'websocket') {
        return new Response('Esperava um WebSocket', { status: 426 });
      }
      return room.fetch(request);
    }

    if (request.method !== 'POST') return new Response('Use POST', { status: 405 });
    const seconds = (await request.json().catch(() => null))?.seconds;
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_ALARM_SECONDS) {
      return new Response('Tempo inválido', { status: 400 });
    }
    await room.setAlarm(seconds);
    return new Response(null, { status: 204 });
  },
};
