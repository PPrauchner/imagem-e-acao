/** @file Asks the server and, when it does not answer, finds out why, in words for the person. */
import { apiPath } from './room.js';

/** A tap never waits longer than this for an answer, except in browsers too old to give up. */
const ANSWER_LIMIT = 8_000;

const MESSAGES = {
  'daily-limit': 'O limite gratuito de hoje acabou. O jogo volta às 21h.',
  offline: 'Sem internet. Confira a conexão deste aparelho.',
  'no-answer': 'O jogo não respondeu. Tente de novo.',
};

/** The number the platform puts in its own error page when the free quota of the day is over. */
const DAILY_LIMIT_PAGE = /\b1027\b/;

/**
 * @typedef {Object} Failure
 * @property {false} accepted
 * @property {string} reason - From the game, or `daily-limit`, `offline` or `no-answer`.
 * @property {string} [message] - Text to show to the person.
 */

/**
 * @template T
 * @param {string} path
 * @param {RequestInit} [options]
 * @param {(response: Response) => Promise<T>} [read] - How to read a good answer.
 * @returns {Promise<{value: T, failure?: undefined} | {failure: Failure, value?: undefined}>}
 */
export async function askGame(path, options, read = (response) => response.json()) {
  let response;
  try {
    response = await fetch(path, { ...options, signal: AbortSignal.timeout?.(ANSWER_LIMIT) });
  } catch {
    // The browser does not tell a server that is down from a device without internet.
    return fail(navigator.onLine === false ? 'offline' : 'no-answer');
  }
  try {
    if (response.ok) return { value: await read(response) };
    const text = await response.text();
    const refusal = parseRefusal(text);
    if (refusal && refusal.reason !== 'daily-limit') return { failure: refusal };
    // Without the words of the game, 429 comes from the platform, which ran nothing of ours.
    const isOverLimit = refusal || response.status === 429 || DAILY_LIMIT_PAGE.test(text);
    return fail(isOverLimit ? 'daily-limit' : 'no-answer');
  } catch {
    return fail('no-answer');
  }
}

/**
 * Finds out why a connection failed, which the browser does not tell.
 *
 * @param {string} [path] - Something that reaches a Room and changes nothing.
 * @returns {Promise<Failure | undefined>} Undefined when the game answers.
 */
export async function findOutage(path = apiPath('/identity')) {
  return (await askGame(path, { cache: 'no-store' })).failure;
}

/** @returns {Failure | null} Null when it is not the game that answered. */
function parseRefusal(text) {
  try {
    const body = JSON.parse(text);
    return body.accepted === false ? body : null;
  } catch {
    return null;
  }
}

function fail(reason) {
  return { failure: { accepted: false, reason, message: MESSAGES[reason] } };
}
