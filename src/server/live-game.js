/**
 * @file The game being played now: keeps the state, saved on disk, and the time, and pushes
 * views to who is connected.
 */
import { applyAction } from '../game/game.js';
import { MATCH_PHASES, createInitialState, currentMoment } from '../game/state.js';
import { loadSaved, saveState } from './storage.js';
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

  /** @type {string | null} */
  #saveFile;

  /** Whether the Host has yet to choose what to do with the saved game. The time waits too. */
  #resumeChoice = false;

  /** @type {string | null} */
  #notice = null;

  /**
   * @param {Pick<import('../game/game.js').Context, 'deck' | 'turnDurations'>} settings
   * @param {string | null} saveFile - Where the game is saved; null to only keep it in memory.
   */
  constructor(settings, saveFile) {
    this.#settings = settings;
    this.#saveFile = saveFile;
    if (saveFile === null) return;
    const { state, notice } = loadSaved(saveFile);
    this.#notice = notice;
    if (state === null) return;
    this.#state = state;
    // Without anyone in it, there is nothing to continue.
    this.#resumeChoice = state.players.length > 0;
  }

  /**
   * Applies an action and, when accepted, sends everyone their new view.
   *
   * @param {import('../game/game.js').Action} action
   * @returns {import('../game/game.js').Outcome}
   */
  act(action) {
    const refusal = this.#refuseByResumeChoice(action);
    if (refusal) return refusal;

    const context = { ...this.#settings, random: Math.random, now: Date.now() };
    const outcome = applyAction(this.#state, action, context);
    if (outcome.accepted) {
      this.#state = outcome.state;
      this.#resumeChoice = false;
      if (this.#state.match.phase !== MATCH_PHASES.PREPARATION) this.#notice = null;
      this.#save();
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

  /**
   * While the choice is open, only its two answers are taken; after it, "Continuar" is late.
   *
   * @param {import('../game/game.js').Action} action
   * @returns {import('../game/game.js').Outcome | null} Null when the action may go on.
   */
  #refuseByResumeChoice({ type }) {
    const refused = { accepted: false, state: this.#state };
    if (!this.#resumeChoice) {
      return type === 'resume-match' ? { ...refused, reason: 'stale' } : null;
    }
    if (type === 'resume-match' || type === 'start-over') return null;
    const message = 'Aguarde o Anfitrião escolher se continua a Partida salva.';
    return { ...refused, reason: 'invalid', message };
  }

  /** A disk that fails must not stop the Match: the next action tries again. */
  #save() {
    if (this.#saveFile === null) return;
    try {
      saveState(this.#saveFile, this.#state);
    } catch (error) {
      console.error('Não foi possível gravar a Partida:', error);
    }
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
    const server = { resumeChoice: this.#resumeChoice, notice: this.#notice, expiresIn: null };
    send(buildView(this.#state, this.findPlayerId(token), Date.now(), server));
  }
}
