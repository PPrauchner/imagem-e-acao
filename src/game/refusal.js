/** @file The way a rule refuses an action. */

/** Thrown by a rule; the message is in Portuguese because the person who acted reads it. */
export class Refusal extends Error {
  /**
   * @param {string} message
   * @param {'invalid' | 'name-in-use'} [reason] - Tells apart a refusal the page reacts to.
   */
  constructor(message, reason = 'invalid') {
    super(message);
    this.reason = reason;
  }
}
