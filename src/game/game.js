/**
 * @file The Game: takes a state and an action and returns the new state.
 *
 * It knows nothing about network, disk or clock: luck and time come in the context.
 *
 * Rules live in one file per subject, each exporting a map from action type to
 * ActionRule. To add an action, write its rule there and merge the map into ACTIONS.
 */
import { matchActions } from './match-actions.js';
import { playerActions } from './player-actions.js';
import { Refusal } from './refusal.js';
import { currentMoment } from './state.js';
import { teamActions } from './team-actions.js';

/**
 * Who is acting. Decided by the server from the connection, never by the client.
 *
 * @typedef {{kind: 'guest'} | {kind: 'player', playerId: string} | {kind: 'host'}} Actor
 */

/**
 * An action. `turn` and `phase` are the Moment the button was drawn at; each type adds its
 * own fields. Types so far:
 * - `join` (guest): `name`, plus the `token` issued by the server.
 * - `draw-teams` and `start-match` (host).
 *
 * @typedef {{type: string, actor: Actor, turn: number, phase: string}} Action
 */

/**
 * @typedef {Object} Context
 * @property {() => number} random - Like Math.random: from 0 up to, not including, 1.
 * @property {number} now - Current time in milliseconds.
 */

/** @typedef {import('./state.js').GameState} GameState */

/**
 * @typedef {Object} ActionRule
 * @property {Actor['kind']} by - The only kind of actor who may do it.
 * @property {(state: GameState, action: Action, context: Context) => GameState} apply -
 *   Returns the new state, or throws a Refusal.
 */

/**
 * @typedef {Object} Outcome
 * @property {boolean} accepted
 * @property {GameState} state - The new state; the same object when not accepted.
 * @property {'stale' | 'forbidden' | 'invalid'} [reason] - Why it was not accepted. Stale
 *   means the game had already moved on, so there is nothing to tell the person.
 * @property {string} [message] - Text for the person, when a rule refused the action.
 */

/** @type {Map<string, ActionRule>} */
const ACTIONS = new Map(Object.entries({ ...playerActions, ...teamActions, ...matchActions }));

/**
 * @param {GameState} state
 * @param {Action} action
 * @param {Context} context
 * @returns {Outcome}
 */
export function applyAction(state, action, context) {
  const rule = ACTIONS.get(action.type);
  if (!rule) return { accepted: false, reason: 'invalid', state };
  if (rule.by !== action.actor.kind) return { accepted: false, reason: 'forbidden', state };

  const moment = currentMoment(state);
  if (action.turn !== moment.turn || action.phase !== moment.phase) {
    return { accepted: false, reason: 'stale', state };
  }

  try {
    return { accepted: true, state: rule.apply(state, action, context) };
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return { accepted: false, reason: 'invalid', message: error.message, state };
  }
}
