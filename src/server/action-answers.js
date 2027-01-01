/** @file What the answers to actions have in common on both servers. */

/** Actions that make this phone the one of a Player, so it gets a new token. */
export const TOKEN_ACTIONS = new Set(['join', 'claim']);

/** HTTP status by the reason of the refusal. */
export const STATUS_BY_REASON = { stale: 409, forbidden: 403, invalid: 422, 'name-in-use': 422 };
