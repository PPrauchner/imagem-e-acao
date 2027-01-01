/** @file A Room (Sala): keeps the game of one group and sends its views to who is connected. */
import { DurableObject } from 'cloudflare:workers';

import cards from '../../cartas.md';
import { createDeck } from '../deck.js';
import { applyAction } from '../game/game.js';
import { createInitialState, currentMoment } from '../game/state.js';
import { TURN_DURATIONS } from '../game/turn-actions.js';
import { STATUS_BY_REASON, TOKEN_ACTIONS } from './action-answers.js';
import { refuseAction, refuseConnection } from './missing-room.js';
import { buildView } from './view.js';

/** A Room never stops, so there is no saved game to ask about. */
const OPENING = { resumeChoice: false, notice: null };

/** Unreadable Cards stop the publication, and not a Match. */
const SETTINGS = { deck: createDeck(cards), turnDurations: TURN_DURATIONS };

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
  /** @type {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>} */
  #settings;

  /**
   * @param {DurableObjectState} ctx
   * @param {object} env
   * @param {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>} [settings] - The
   *   platform never sends it; made up in tests.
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
   * @returns {boolean} False when the code of this Room is already in use.
   */
  create(hostKey) {
    const { kv } = this.ctx.storage;
    if (kv.get('state')) return false;
    kv.put('hostKey', hostKey);
    kv.put('state', createInitialState());
    return true;
  }

  /**
   * Takes a connection that receives the complete view now and again after every change.
   *
   * @param {Request} request - With the `token` of the Player in the address, because browsers
   *   cannot send headers with a WebSocket. Without it, it is a phone that has not joined or
   *   the shared screen.
   * @returns {Response}
   */
  fetch(request) {
    const state = this.#state;
    if (!state) return refuseConnection();

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ token: new URL(request.url).searchParams.get('token') });
    this.#sendView(server, state);
    return new Response(null, { status: 101, webSocket: client });
  }

  /**
   * @param {Record<string, unknown>} action - As the phone sent it.
   * @param {string | null} token - The one the phone sent.
   * @returns {ActionAnswer} With a new `token` when the phone joins or says "Sou eu".
   */
  actAsPlayer(action, token) {
    const state = this.#state;
    if (!state) return refuseAction();

    const playerId = findPlayerId(state, token);
    const actor = playerId ? { kind: 'player', playerId } : { kind: 'guest' };
    if (!TOKEN_ACTIONS.has(action.type)) return this.#act({ ...action, actor });

    const issued = crypto.randomUUID();
    const answer = this.#act({ ...action, actor, token: issued });
    if (answer.body.accepted) answer.body.token = issued;
    return answer;
  }

  /**
   * @param {Record<string, unknown>} action - As the browser sent it.
   * @param {string | null} hostKey - The one the browser sent.
   * @returns {ActionAnswer}
   */
  actAsHost(action, hostKey) {
    if (!this.#state) return refuseAction();
    if (hostKey !== this.ctx.storage.kv.get('hostKey')) {
      const message = 'Só quem criou a Sala controla o jogo.';
      return { status: 403, body: { accepted: false, reason: 'forbidden', message } };
    }
    // "Continuar" is for a game that stopped: here it would only give the Turn its full time again.
    if (action.type === 'resume-match') {
      return { status: STATUS_BY_REASON.stale, body: { accepted: false, reason: 'stale' } };
    }
    return this.#act({ ...action, actor: { kind: 'host' } });
  }

  /** Called by the platform at the time scheduled, even with nobody connected. */
  alarm() {
    const state = this.#state;
    const { endsAt } = state.turn;
    if (endsAt === null) return;
    if (endsAt > Date.now()) this.#scheduleAlarm(state);
    else this.#act({ type: 'end-time', actor: { kind: 'clock' }, ...currentMoment(state) });
  }

  /** @returns {import('../game/state.js').GameState | undefined} Undefined until created. */
  get #state() {
    return this.ctx.storage.kv.get('state');
  }

  /** @param {import('../game/game.js').Action} action @returns {ActionAnswer} */
  #act(action) {
    const before = this.#state;
    const context = { ...this.#settings, random: Math.random, now: Date.now() };
    const { accepted, state, reason, message } = applyAction(before, action, context);
    if (!accepted) return { status: STATUS_BY_REASON[reason], body: { accepted, reason, message } };

    this.ctx.storage.kv.put('state', state);
    // Each scheduling spends the daily quota of writes.
    if (state.turn.endsAt !== before.turn.endsAt) this.#scheduleAlarm(state);
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState === WebSocket.OPEN) this.#sendView(socket, state);
    }
    return { status: 200, body: { accepted } };
  }

  /**
   * The state keeps when things are due, and the Room has a single alarm, for the nearest one.
   * So far only the end of the time is due.
   */
  #scheduleAlarm({ turn: { endsAt } }) {
    if (endsAt === null) this.ctx.storage.deleteAlarm();
    else this.ctx.storage.setAlarm(endsAt);
  }

  // The token is resolved at each send: a Player may leave while the phone is connected.
  #sendView(socket, state) {
    const { token } = socket.deserializeAttachment();
    socket.send(JSON.stringify(buildView(state, findPlayerId(state, token), Date.now(), OPENING)));
  }
}

/** @returns {string | null} Id of the Player who holds the token. */
function findPlayerId(state, token) {
  return state.players.find((player) => player.token === token)?.id ?? null;
}
