/** @file An origin: the network people come from, which may only try and create so much. */
import { DurableObject } from 'cloudflare:workers';

import { closeAtOnce } from './missing-room.js';

/** Repeated in `public/common/room-socket.js`. */
const BLOCKED_CLOSE_CODE = 4429;

const MAX_WRONG_CODES = 10;

const MAX_NEW_ROOMS = 10;

/** For how long each one counts, in milliseconds. */
const WINDOWS = { wrongCodes: 10 * 60 * 1000, newRooms: 60 * 60 * 1000 };

/**
 * What an origin did lately. Kept in the storage, and not in memory, which it leaves between
 * tries, and erased as soon as nothing counts anymore.
 */
export class Origin extends DurableObject {
  /** @type {typeof WINDOWS} */
  #windows;

  /**
   * @param {DurableObjectState} ctx
   * @param {object} env
   * @param {typeof WINDOWS} [windows] - The platform never sends it; made up in tests.
   */
  constructor(ctx, env, windows = WINDOWS) {
    super(ctx, env);
    this.#windows = windows;
  }

  /** @returns {number} For how long no code is taken from this origin, in milliseconds. */
  checkCodes() {
    return this.#waitFor('wrongCodes', MAX_WRONG_CODES);
  }

  /**
   * The same code again tells nothing new, so it counts once: everyone in a group may still have
   * the page of a Room that is over.
   *
   * @param {string} code
   * @returns {number} Like `checkCodes`. Who still has to wait does not count.
   */
  countWrongCode(code) {
    const wait = this.checkCodes();
    const isNew = this.#list('wrongCodes').every((wrong) => wrong.code !== code);
    if (wait === 0 && isNew) this.#add('wrongCodes', { code });
    return wait;
  }

  /** @returns {number} For how long this origin may not create Rooms; 0 counts a new one. */
  countNewRoom() {
    const wait = this.#waitFor('newRooms', MAX_NEW_ROOMS);
    if (wait === 0) this.#add('newRooms', {});
    return wait;
  }

  alarm() {
    this.ctx.storage.deleteAll();
  }

  #waitFor(kind, max) {
    const counted = this.#list(kind);
    return counted.length < max ? 0 : counted[0].at + this.#windows[kind] - Date.now();
  }

  /** @returns {{at: number, code?: string}[]} What still counts, the oldest first. */
  #list(kind) {
    const since = Date.now() - this.#windows[kind];
    return (this.ctx.storage.kv.get(kind) ?? []).filter(({ at }) => at > since);
  }

  #add(kind, entry) {
    this.ctx.storage.kv.put(kind, [...this.#list(kind), { ...entry, at: Date.now() }]);
    this.ctx.storage.setAlarm(Date.now() + Math.max(...Object.values(this.#windows)));
  }
}

/** @typedef {{ORIGINS: DurableObjectNamespace<Origin>}} OriginsEnv */

/**
 * For who is not in the Room yet. The answer must not tell a right code from a wrong one.
 *
 * @param {OriginsEnv} env
 * @param {string} address - From `addressOf`.
 * @param {string} code
 * @param {boolean} exists - Whether there is a Room with the code. If not, it counts as a try.
 * @returns {Promise<import('./room.js').ActionAnswer | null>} Null while the origin may try.
 */
export async function refuseCode({ ORIGINS }, address, code, exists) {
  const origin = ORIGINS.getByName(address);
  const wait = await (exists ? origin.checkCodes() : origin.countWrongCode(code));
  return wait === 0 ? null : refuse('Muitos códigos errados nesta rede.', wait);
}

/**
 * @param {OriginsEnv} env
 * @param {string} address - From `addressOf`.
 * @returns {Promise<import('./room.js').ActionAnswer | null>} Null when it may create a Room,
 *   which is then counted.
 */
export async function refuseNewRoom({ ORIGINS }, address) {
  const wait = await ORIGINS.getByName(address).countNewRoom();
  return wait === 0 ? null : refuse('Muitas Salas criadas nesta rede.', wait);
}

/**
 * @param {import('./room.js').ActionAnswer} refusal - What the reason of the closing says.
 * @returns {Response}
 */
export function refuseBlockedConnection({ body }) {
  return closeAtOnce(BLOCKED_CLOSE_CODE, body.message);
}

/**
 * @param {Request} request
 * @returns {string} The address of the network it came from. A home has a whole block of IPv6
 *   addresses, so only the part that identifies the network counts.
 */
export function addressOf({ headers }) {
  const address = headers.get('cf-connecting-ip') ?? '';
  if (!address.includes(':') || address.includes('.')) return address;
  const [start, end] = address.split('::').map((part) => part.split(':'));
  const groups = end ? [...start, ...Array(8 - start.length - end.length).fill('0'), ...end] : start;
  return groups.slice(0, 4).map((group) => group || '0').join(':');
}

/** @param {string} why @param {number} wait @returns {import('./room.js').ActionAnswer} */
function refuse(why, wait) {
  const minutes = Math.ceil(wait / 60_000);
  const message = `${why} Tente de novo em ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}.`;
  return { status: 429, body: { accepted: false, reason: 'limited', message } };
}
