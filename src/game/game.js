/**
 * @file The Game: takes a state and an action and returns the new state.
 *
 * It knows nothing about network, disk or clock: luck and time come in the context.
 *
 * Rules live in one file per subject, each exporting a map from action type to
 * ActionRule. To add an action, write its rule there and merge the map into ACTIONS.
 */
import { absenceActions } from './absence-actions.js';
import { correctionActions } from './correction-actions.js';
import { matchActions } from './match-actions.js';
import { physicalDiceActions } from './physical-dice.js';
import { placementActions } from './placement-actions.js';
import { playerActions } from './player-actions.js';
import { Refusal } from './refusal.js';
import { currentMoment } from './state.js';
import { teamActions } from './team-actions.js';
import { turnActions } from './turn-actions.js';
import { turnControlActions } from './turn-control-actions.js';

/**
 * Who is acting. Decided by the server from the connection, never by the client.
 * The clock is the server itself, when the time is up.
 *
 * @typedef {{kind: 'guest'} | {kind: 'player', playerId: string} | {kind: 'host'} |
 *   {kind: 'clock'}} Actor
 */

/**
 * An action. `turn`, `phase` and `allPlay` are the Moment the button was drawn at; each type
 * adds its own fields. Types so far:
 * - `join` (guest): `name`, plus the `token` issued by the server.
 * - `claim` (guest): "Sou eu", to take the place of the Player with that `name` on another
 *   phone. Also gets a `token` issued by the server.
 * - `rename` (player): their own `name`, before the Match starts.
 * - `remove-player` (host): the registration of `playerId`, before the Match starts or, while
 *   in no Team, during it.
 * - `choose-board-size` (host): `size`, 20, 30 or 40, before the Match starts.
 * - `set-physical-dice` (host): `enabled`, before the Match starts. While it is on,
 *   `roll-category` and `roll-movement` take the `side` that came out, from 1 to 6.
 * - `set-free-choice` (host): `enabled`, whether Players choose their Teams, before the Match
 *   starts.
 * - `choose-team` (player): their own `teamId`, with the free choice on, before the Match starts.
 * - `move-player` (host): `playerId` to the Team `teamId`, before the Match starts or between
 *   Turns.
 * - `draw-teams` and `start-match` (host).
 * - `start-rematch` (host): once the Match is over, back to the preparation.
 * - `end-match` (host): during the Match, which then has no winner.
 * - `resume-match` (host): "Continuar", when the server opened with a saved game.
 * - `start-over` (host): at any moment, back to a game nobody has joined.
 * - `swap-card` (player): only from the Performer, once, between `roll-category` and
 *   `start-time`.
 * - `roll-category`, `start-time`, `mark-correct` and `mark-wrong` (player): only from the
 *   Performer. In "Todos jogam", `mark-correct` takes the `teamId` that got it right first and
 *   `mark-wrong` says that nobody did.
 * - `host-mark-correct` and `host-mark-wrong` (host): the same marks, from the notebook, except
 *   that the wrong one is also accepted with the time running.
 * - `roll-movement` (player): from anyone in the Team that got it right.
 * - `correct-result` (host): marks the last result again, until the next `start-time`. Takes
 *   what should have been marked: `correct`; `teamId`, in "Todos jogam", when it is; and
 *   `movementRoll`, only to change a number already rolled.
 * - `mark-absent` and `mark-present` (host): `playerId`, whom the rotation no longer calls, or
 *   calls again.
 * - `swap-performer` (host): `playerId`, someone else present in the Team, who acts from now
 *   on. Until the time is up.
 * - `skip-turn` (host): in any phase of the Turn.
 * - `end-time` (clock): sent when `turn.endsAt` is reached.
 *
 * @typedef {{type: string, actor: Actor, turn: number, phase: string,
 *   allPlay: boolean}} Action
 */

/**
 * The Deck (Baralho). It keeps no state of its own: which Cards are used is part of the
 * GameState, so that it is saved with the rest.
 *
 * @typedef {Object} Deck
 * @property {(category: string, usedCards: UsedCards, random: () => number) => DrawnCard}
 *   drawCard - Draws a Card not used yet from a Category, given by its id in
 *   `categories.js`. Once all are used, all come back, except the last one drawn. Never
 *   changes the `usedCards` it receives.
 */

/**
 * @typedef {Object} DrawnCard
 * @property {string} card - The text of the Card.
 * @property {UsedCards} usedCards - What to keep from now on, already including `card`.
 */

/** @typedef {import('./state.js').UsedCards} UsedCards */

/**
 * @typedef {Object} Context
 * @property {() => number} random - Like Math.random: from 0 up to, not including, 1.
 * @property {number} now - Current time in milliseconds.
 * @property {Deck | null} deck - Where the Cards come from; null when the game has none.
 * @property {import('./turn-actions.js').TurnDurations} turnDurations
 */

/** @typedef {import('./state.js').GameState} GameState */

/**
 * @typedef {Object} ActionRule
 * @property {Actor['kind']} by - The only kind of actor who may do it.
 * @property {(state: GameState, action: Action, context: Context) => GameState} apply -
 *   Returns the new state, or throws a Refusal.
 * @property {(drawnPhase: string, currentPhase: string) => boolean} [acceptsLate] - Whether
 *   the action still counts after the phase its button was drawn at, within the same Turn.
 */

/**
 * @typedef {Object} Outcome
 * @property {boolean} accepted
 * @property {GameState} state - The new state; the same object when not accepted.
 * @property {'stale' | 'forbidden' | 'invalid' | 'name-in-use'} [reason] - Why it was not
 *   accepted. Stale means the game had already moved on, so there is nothing to tell the
 *   person. With a name in use, the phone can offer "Sou eu".
 * @property {string} [message] - Text for the person, when a rule refused the action.
 */

/** @type {Map<string, ActionRule>} */
const ACTIONS = new Map(Object.entries({
  ...playerActions,
  ...teamActions,
  ...placementActions,
  ...matchActions,
  ...physicalDiceActions,
  ...turnActions,
  ...correctionActions,
  ...absenceActions,
  ...turnControlActions,
}));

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
  const isInPhase =
    action.phase === moment.phase || rule.acceptsLate?.(action.phase, moment.phase);
  if (action.turn !== moment.turn || action.allPlay !== moment.allPlay || !isInPhase) {
    return { accepted: false, reason: 'stale', state };
  }

  try {
    return { accepted: true, state: rule.apply(state, action, context) };
  } catch (error) {
    if (!(error instanceof Refusal)) throw error;
    return { accepted: false, reason: error.reason, message: error.message, state };
  }
}
