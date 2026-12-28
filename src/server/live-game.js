/**
 * @file The game being played now: keeps the state and the time, and pushes views to who is
 * connected.
 */
import { applyAction } from '../game/game.js';
import { createInitialState, currentMoment } from '../game/state.js';
import { buildView } from './view.js';

/** @typedef {(view: import('./view.js').View) => void} SendView */

export class LiveGame {
  #state = createInitialState();

  /** @type {Set<{token: string | null, send: SendView}>} */
  #recipients = new Set();

  /** @type {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>} */
  #settings;

  /** @type {NodeJS.Timeout | undefined} */
  #turnTimer;

  /** @param {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>} settings */
  constructor(settings) {
    this.#settings = settings;
  }

  /**
   * Applies an action and, when accepted, sends everyone their new view.
   *
   * @param {import('../game/game.js').Action} action
   * @returns {import('../game/game.js').Outcome}
   */
  act(action) {
    const context = { ...this.#settings, random: Math.random, now: Date.now() };
    const outcome = applyAction(this.#state, action, context);
    if (outcome.accepted) {
      this.#state = outcome.state;
      this.#scheduleEndOfTime();
      for (const recipient of this.#recipients) this.#sendView(recipient);
    }
    return outcome;
  }

  /**
   * Sends the complete view now and again after every change.
   *
   * @param {string | null} token - Token of the Player, or null for the shared screen.
   * @param {SendView} send
   * @returns {() => void} Stops the sending.
   */
  subscribe(token, send) {
    const recipient = { token, send };
    this.#recipients.add(recipient);
    this.#sendView(recipient);
    return () => this.#recipients.delete(recipient);
  }

  /** @param {string | null} token @returns {string | null} Id of the Player who holds it. */
  findPlayerId(token) {
    return this.#state.players.find((player) => player.token === token)?.id ?? null;
  }

  /** Stops the time, so that nothing else happens by itself. */
  close() {
    clearTimeout(this.#turnTimer);
  }

  #scheduleEndOfTime() {
    clearTimeout(this.#turnTimer);
    const { endsAt } = this.#state.turn;
    if (endsAt === null) return;
    const action = { type: 'end-time', actor: { kind: 'clock' }, ...currentMoment(this.#state) };
    this.#turnTimer = setTimeout(() => this.act(action), endsAt - Date.now());
  }

  // The token is resolved at each send: a Player may leave while the phone is connected.
  #sendView({ token, send }) {
    send(buildView(this.#state, this.findPlayerId(token), Date.now()));
  }
}
