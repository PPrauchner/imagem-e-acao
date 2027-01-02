/** @file A Room (Sala): keeps the game of one group and sends its views to who is connected. */
import { DurableObject } from 'cloudflare:workers';

import cards from '../../cartas.md';
import { createDeck } from '../deck.js';
import { applyAction } from '../game/game.js';
import { createInitialState, currentMoment } from '../game/state.js';
import { TURN_DURATIONS } from '../game/turn-actions.js';
import {
  NO_ROOM_CLOSE_CODE,
  UPDATED_CLOSE_CODE,
  refuseAction,
  refuseConnection,
} from './missing-room.js';
import { addressOf, refuseBlockedConnection, refuseCode } from './origin.js';
import { buildView } from './view.js';

/** Actions that make this phone the one of a Player, so it gets a new token. */
const TOKEN_ACTIONS = new Set(['join', 'claim']);

/** HTTP status by the reason of the refusal. */
const STATUS_BY_REASON = { stale: 409, forbidden: 403, invalid: 422, 'name-in-use': 422 };

/** How long a Room lasts without any accepted action, in milliseconds. */
export const IDLE_LIMIT = 6 * 60 * 60 * 1000;

/**
 * Version of the format of the state. Goes up whenever this code would misread a state kept by
 * the one before: the Rooms open then are ended, and not converted.
 */
export const STATE_FORMAT = 1;

/** Unreadable Cards stop the publication, and not a Match. */
const SETTINGS = {
  deck: createDeck(cards),
  turnDurations: TURN_DURATIONS,
  idleLimit: IDLE_LIMIT,
  stateFormat: STATE_FORMAT,
};

/**
 * What the game takes, plus how long the Room lasts without use and the format it understands.
 *
 * @typedef {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>
 *   & {idleLimit: number, stateFormat: number}} Settings
 */

/**
 * @typedef {Object} ActionAnswer
 * @property {number} status - HTTP status.
 * @property {{accepted: boolean, reason?: string, message?: string, token?: string}} body
 */

/**
 * Nothing is kept in memory, because the Room leaves it whenever it is idle: the state is in
 * the storage, and whose each connection is goes attached to it.
 */
export class Room extends DurableObject {
  /** @type {Settings} */
  #settings;

  /**
   * @param {DurableObjectState} ctx
   * @param {object} env
   * @param {Settings} [settings] - The platform never sends it; made up in tests.
   */
  constructor(ctx, env, settings = SETTINGS) {
    super(ctx, env);
    this.#settings = settings;
    // Answered by the platform, without waking the Room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  /**
   * @param {string} hostKey - Secret that proves who the Host is. Apart from the state, so that
   *   no view can carry it.
   * @returns {boolean} False when the code of this Room is already in use, or was until a
   *   publication: the pages still open would end up in the Room of another group.
   */
  create(hostKey) {
    if (this.#findState() || this.#wasUpdated()) return false;
    const { kv } = this.ctx.storage;
    kv.put('hostKey', hostKey);
    const state = createInitialState();
    kv.put('state', state);
    kv.put('stateFormat', this.#settings.stateFormat);
    this.#postponeExpiry();
    this.#scheduleAlarm(state);
    return true;
  }

  /**
   * Takes a connection that receives the complete view now and again after every change.
   *
   * @param {Request} request - With the `token` of the Player in the address, because browsers
   *   cannot send headers with a WebSocket. Without it, it is a phone that has not joined or
   *   the shared screen. The `hostKey` goes there too, from the browser that has it.
   * @returns {Promise<Response>}
   */
  async fetch(request) {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const refusal = await this.#refuseStranger(
      addressOf(request),
      token,
      searchParams.get('hostKey'),
    );
    if (refusal) return refuseBlockedConnection(refusal);
    const state = this.#findState();
    if (!state) return refuseConnection(this.#wasUpdated());

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ token });
    this.#sendView(server, state);
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * @param {string | null} token - The one the browser sent.
   * @param {string | null} hostKey - The one the browser sent.
   * @returns {{player: boolean, host: boolean} | null} What who sent them is in this Room; null
   *   when it does not exist.
   */
  identify(token, hostKey) {
    const state = this.#findState();
    if (!state) return null;
    return { player: findPlayerId(state, token) !== null, host: this.#isHostKey(hostKey) };
  }

  /**
   * @param {Record<string, unknown>} action - As the phone sent it.
   * @param {string | null} token - The one the phone sent.
   * @param {string} address - Of the network it came from.
   * @returns {Promise<ActionAnswer>} With a new `token` when the phone joins or says "Sou eu".
   */
  async actAsPlayer(action, token, address) {
    const refusal = await this.#refuseStranger(address, token, null);
    if (refusal) return refusal;
    const state = this.#findState();
    if (!state) return refuseAction(this.#wasUpdated());

    const playerId = findPlayerId(state, token);
    const actor = playerId ? { kind: 'player', playerId } : { kind: 'guest' };
    if (!TOKEN_ACTIONS.has(action.type)) return this.#act(state, { ...action, actor });

    const issued = crypto.randomUUID();
    const answer = this.#act(state, { ...action, actor, token: issued });
    if (answer.body.accepted) answer.body.token = issued;
    return answer;
  }

  /**
   * @param {Record<string, unknown>} action - As the browser sent it.
   * @param {string | null} hostKey - The one the browser sent.
   * @param {string} address - Of the network it came from.
   * @returns {Promise<ActionAnswer>}
   */
  async actAsHost(action, hostKey, address) {
    const refusal = await this.refuseHostKey(hostKey, address);
    if (refusal) return refusal;
    return this.#act(this.#findState(), { ...action, actor: { kind: 'host' } });
  }

  /**
   * @param {string | null} hostKey - The one the browser sent.
   * @param {string} address - Of the network it came from.
   * @returns {Promise<ActionAnswer | null>} Null when it is the key of this Room.
   */
  async refuseHostKey(hostKey, address) {
    const refusal = await this.#refuseStranger(address, null, hostKey);
    if (refusal) return refusal;
    if (!this.#findState()) return refuseAction(this.#wasUpdated());
    if (this.#isHostKey(hostKey)) return null;
    const message = 'Só quem criou a Sala controla o jogo.';
    return { status: 403, body: { accepted: false, reason: 'forbidden', message } };
  }

  /**
   * The limit of the origin is only for who is not in the Room yet: who is goes on playing.
   *
   * @param {string} address - Of the network they came from.
   * @param {string | null} token - The one the browser sent.
   * @param {string | null} hostKey - The one the browser sent.
   * @returns {Promise<ActionAnswer | null>} Null when they may go on. The state may have changed
   *   meanwhile.
   */
  async #refuseStranger(address, token, hostKey) {
    const identity = this.identify(token, hostKey);
    if (identity?.player || identity?.host) return null;
    return refuseCode(this.env, address, this.ctx.id.name, identity !== null);
  }

  /** Called by the platform at the time scheduled, even with nobody connected. */
  alarm() {
    const state = this.#findState();
    if (!state) return;
    const { endsAt } = state.turn;
    if (endsAt === null || endsAt > Date.now()) this.#scheduleAlarm(state);
    else this.#act(state, { type: 'end-time', actor: { kind: 'clock' }, ...currentMoment(state) });
  }

  /**
   * Erases the Room if it is due: the alarm may ring late, and the platform gives up on one that
   * keeps failing. Also ends it if it comes from a version with another format.
   *
   * @returns {import('../game/state.js').GameState | undefined} Undefined until created and
   *   after the Room is over.
   */
  #findState() {
    const { kv } = this.ctx.storage;
    if (kv.get('expiresAt') <= Date.now()) this.#erase(NO_ROOM_CLOSE_CODE, 'no-room');
    const state = kv.get('state');
    if (!state || kv.get('stateFormat') === this.#settings.stateFormat) return state;
    this.#endByUpdate();
    return undefined;
  }

  /** Keeps only why it is over, for the pages that connect again later, and for a limited time. */
  #endByUpdate() {
    this.#erase(UPDATED_CLOSE_CODE, 'updated');
    const { kv } = this.ctx.storage;
    kv.put('wasUpdated', true);
    this.#postponeExpiry();
    this.ctx.storage.setAlarm(kv.get('expiresAt'));
  }

  /** @returns {boolean} Whether a publication ended the Room. Only after `#findState`. */
  #wasUpdated() {
    return this.ctx.storage.kv.get('wasUpdated') ?? false;
  }

  #isHostKey(hostKey) {
    return hostKey === this.ctx.storage.kv.get('hostKey');
  }

  /**
   * @param {import('../game/state.js').GameState} before
   * @param {import('../game/game.js').Action} action
   * @returns {ActionAnswer}
   */
  #act(before, action) {
    const context = { ...this.#settings, random: Math.random, now: Date.now() };
    const { accepted, state, reason, message } = applyAction(before, action, context);
    if (!accepted) return { status: STATUS_BY_REASON[reason], body: { accepted, reason, message } };

    this.ctx.storage.kv.put('state', state);
    if (action.actor.kind !== 'clock') this.#postponeExpiry();
    // Each scheduling spends the daily quota of writes, so postponing the expiry does not
    // schedule: the alarm rings at the earlier time, finds nothing due and is scheduled again.
    if (state.turn.endsAt !== before.turn.endsAt) this.#scheduleAlarm(state);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === WebSocket.OPEN) this.#sendView(socket, state);
    }
    return { status: 200, body: { accepted } };
  }

  /**
   * The state keeps when things are due, and the Room has a single alarm, for the nearest one.
   * Two are possible: the end of the time and the expiry of the Room.
   */
  #scheduleAlarm({ turn: { endsAt } }) {
    const expiresAt = this.ctx.storage.kv.get('expiresAt');
    this.ctx.storage.setAlarm(endsAt === null ? expiresAt : Math.min(endsAt, expiresAt));
  }

  #postponeExpiry() {
    this.ctx.storage.kv.put('expiresAt', Date.now() + this.#settings.idleLimit);
  }

  /** Leaves nothing of the Room, whose code can then be drawn again, and tells its pages why. */
  #erase(closeCode, reason) {
    for (const socket of this.ctx.getWebSockets()) socket.close(closeCode, reason);
    this.ctx.storage.deleteAll();
  }

  // The token is resolved at each send: a Player may leave while the phone is connected.
  #sendView(socket, state) {
    const { token } = socket.deserializeAttachment();
    const now = Date.now();
    const expiresIn = this.ctx.storage.kv.get('expiresAt') - now;
    const playerId = findPlayerId(state, token);
    const view = buildView(state, playerId, now, expiresIn, this.env.VERSION.id);
    socket.send(JSON.stringify(view));
  }
}

/** @returns {string | null} Id of the Player who holds the token. */
function findPlayerId(state, token) {
  return state.players.find((player) => player.token === token)?.id ?? null;
}
