/** @file Tells the shared screen where the phones reach the game. */
import { qrSvg } from '../qrcode.js';
import { sendJson } from './http.js';

/**
 * `GET /api/network`: `{links}`, the preferred one first.
 *
 * @param {import('node:http').IncomingMessage} _request
 * @param {import('node:http').ServerResponse} response
 * @param {import('./live-game.js').LiveGame} _game
 * @param {URL} _url
 * @param {() => import('../network.js').PlayerLink[]} links
 */
export function handleNetwork(_request, response, _game, _url, links) {
  sendJson(response, 200, { links: links() });
}

/**
 * `GET /api/qr.svg?url=...`: the QR code of one of the links above. Any other address is
 * refused, so that the shared screen never shows a code that leads elsewhere.
 *
 * @param {import('node:http').IncomingMessage} _request
 * @param {import('node:http').ServerResponse} response
 * @param {import('./live-game.js').LiveGame} _game
 * @param {URL} url
 * @param {() => import('../network.js').PlayerLink[]} links
 */
export function handleQrCode(_request, response, _game, url, links) {
  const link = links().find((candidate) => candidate.url === url.searchParams.get('url'));
  if (!link) return sendJson(response, 404, {});
  response.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' });
  response.end(qrSvg(link.url));
}
