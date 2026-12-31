/** @file Receives actions over HTTP and says who is acting. */
import { randomUUID } from 'node:crypto';

import { isFromHost } from './host-guard.js';
import { readJsonObject, sendJson } from './http.js';

/** Header where a phone proves which Player it is. */
const TOKEN_HEADER = 'x-player-token';

/** Actions that make this phone the one of a Player, so it gets a new token. */
const TOKEN_ACTIONS = new Set(['join', 'claim']);

const STATUS_BY_REASON = { stale: 409, forbidden: 403, invalid: 422, 'name-in-use': 422 };

/**
 * `POST /api/actions`: actions sent by phones. Answers `{accepted, reason?, message?}`, plus
 * the `token` the phone must keep when it joins or says "Sou eu".
 *
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 * @param {import('./live-game.js').LiveGame} game
 */
export async function handlePlayerAction(request, response, game) {
  const body = await readJsonObject(request);
  if (!body) return sendJson(response, 400, { accepted: false, reason: 'invalid' });

  const playerId = game.findPlayerId(request.headers[TOKEN_HEADER] ?? null);
  const actor = playerId ? { kind: 'player', playerId } : { kind: 'guest' };
  if (!TOKEN_ACTIONS.has(body.type)) return answer(response, game.act({ ...body, actor }));

  const token = randomUUID();
  const outcome = game.act({ ...body, actor, token });
  return answer(response, outcome, outcome.accepted ? { token } : {});
}

/**
 * `POST /api/host/actions`: actions sent by the shared screen. Answers like the one above.
 *
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 * @param {import('./live-game.js').LiveGame} game
 */
export async function handleHostAction(request, response, game) {
  if (!isFromHost(request)) {
    return sendJson(response, 403, { accepted: false, reason: 'forbidden' });
  }
  const body = await readJsonObject(request);
  if (!body) return sendJson(response, 400, { accepted: false, reason: 'invalid' });
  return answer(response, game.act({ ...body, actor: { kind: 'host' } }));
}

function answer(response, { accepted, reason, message }, extra = {}) {
  const status = accepted ? 200 : STATUS_BY_REASON[reason];
  sendJson(response, status, { accepted, reason, message, ...extra });
}
