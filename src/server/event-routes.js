/** @file Pushes views to the pages through Server-Sent Events. */

/** Well under the silence a page tolerates (`SILENCE_LIMIT` in `public/common/connection.js`). */
const HEARTBEAT_INTERVAL = 5_000;

/**
 * `GET /api/events?token=...`: a stream of complete views, starting with the current one.
 * Without a token, or with an unknown one, it is the view of who is not a Player. The token
 * goes in the address because `EventSource` cannot send headers.
 *
 * Between views, a `heartbeat` event tells the page that the connection is still alive.
 *
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 * @param {import('./live-game.js').LiveGame} game
 * @param {URL} url
 */
export function handleEvents(request, response, game, url) {
  response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
  const unsubscribe = game.subscribe(url.searchParams.get('token'), (view) => {
    response.write(`data: ${JSON.stringify(view)}\n\n`);
  });
  const heartbeat = setInterval(() => {
    response.write('event: heartbeat\ndata:\n\n');
  }, HEARTBEAT_INTERVAL);
  response.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
}
